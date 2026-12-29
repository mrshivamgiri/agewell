"""Transparent educational mathematical models for the Lifestyle Simulator.

IMPORTANT: These are simplified educational what-if models for exploring
relative trends and physiological concepts. They are NOT predictions of an
individual's actual health outcomes or medical advice.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

# Reference MET values (Compendium of Physical Activities, rounded typical values).
ACTIVITY_METS: dict[str, float] = {
    "walking": 3.5,
    "brisk_walking": 4.3,
    "jogging": 7.0,
    "cycling": 6.8,
    "swimming": 6.0,
    "strength_training": 5.0,
    "yoga": 2.8,
    "hiit": 8.5,
}


@dataclass(frozen=True)
class LifestyleScenarioParams:
    sleep_hours: float = 7.5
    caffeine_mg: float = 160.0
    caffeine_hour: float = 9.5
    bedtime_hour: float = 23.0
    caffeine_half_life_hours: float = 5.5
    weekly_moderate_minutes: float = 150.0
    weekly_vigorous_minutes: float = 0.0
    meal_carbs_g: float = 55.0
    glycemic_factor: float = 1.0  # 0.6 low-GI .. 1.4 high-GI
    post_meal_walk_minutes: float = 15.0


def _validate_bounds(value: float, low: float, high: float, name: str) -> float:
    if not math.isfinite(value):
        raise ValueError(f"{name} must be a finite number.")
    if value < low or value > high:
        raise ValueError(f"{name} must be between {low} and {high}.")
    return float(value)


def simulate_caffeine_curve(
    dose_mg: float,
    intake_hour: float,
    bedtime_hour: float,
    half_life_hours: float = 5.5,
) -> tuple[list[dict[str, float]], float]:
    """First-order exponential decay model for caffeine plasma proxy (mg)."""
    dose = _validate_bounds(dose_mg, 0.0, 1000.0, "caffeine_mg")
    intake = _validate_bounds(intake_hour, 0.0, 24.0, "caffeine_hour")
    bed = _validate_bounds(bedtime_hour, 0.0, 30.0, "bedtime_hour")
    half_life = _validate_bounds(half_life_hours, 2.0, 12.0, "caffeine_half_life_hours")

    # Handle bedtime after midnight relative to intake.
    effective_bed = bed if bed >= intake else bed + 24.0
    k = math.log(2.0) / half_life

    points: list[dict[str, float]] = []
    # Plot 18 hours from intake in 1-hour increments.
    for offset in range(0, 19):
        clock_hour = (intake + offset) % 24.0
        remaining_mg = dose * math.exp(-k * offset) if dose > 0 else 0.0
        points.append(
            {
                "hour_offset": float(offset),
                "clock_hour": round(clock_hour, 1),
                "remaining_mg": round(remaining_mg, 2),
            }
        )

    hours_until_bed = max(0.0, effective_bed - intake)
    at_bedtime_mg = dose * math.exp(-k * hours_until_bed) if dose > 0 else 0.0
    return points, round(at_bedtime_mg, 2)


def simulate_sleep_recovery(
    sleep_hours: float,
    caffeine_at_bedtime_mg: float,
) -> dict[str, float | list[dict[str, float]]]:
    """Simplified 7-day cumulative sleep-debt and alertness index (0–100)."""
    hours = _validate_bounds(sleep_hours, 3.0, 12.0, "sleep_hours")
    target = 8.0
    # Simplified educational penalty for residual caffeine at bedtime.
    caffeine_penalty_hours = min(1.2, (caffeine_at_bedtime_mg / 100.0) * 0.45)
    effective_hours = max(2.5, hours - caffeine_penalty_hours)

    daily_delta = effective_hours - target
    series: list[dict[str, float]] = []
    cumulative_debt = 0.0

    for day in range(1, 8):
        if daily_delta < 0:
            cumulative_debt = min(28.0, cumulative_debt + abs(daily_delta))
        else:
            cumulative_debt = max(0.0, cumulative_debt - daily_delta * 0.7)
        alertness_index = max(25.0, min(100.0, 92.0 - cumulative_debt * 3.8 + min(8.0, max(-6.0, daily_delta * 4.0))))
        series.append(
            {
                "day": float(day),
                "effective_sleep_h": round(effective_hours, 2),
                "sleep_debt_h": round(cumulative_debt, 2),
                "alertness_index": round(alertness_index, 1),
            }
        )

    return {
        "effective_sleep_hours": round(effective_hours, 2),
        "caffeine_penalty_hours": round(caffeine_penalty_hours, 2),
        "day7_sleep_debt_hours": round(cumulative_debt, 2),
        "day7_alertness_index": series[-1]["alertness_index"],
        "series": series,
    }


def simulate_glucose_insulin_curve(
    meal_carbs_g: float,
    glycemic_factor: float = 1.0,
    post_meal_walk_minutes: float = 15.0,
) -> tuple[list[dict[str, float]], dict[str, float]]:
    """Simplified educational postprandial glucose & insulin response curve (0–180 min).

    Uses gamma-like pulse response envelopes centered on a fasting baseline of
    5.0 mmol/L (90 mg/dL) and normalized insulin index (1.0 = fasting baseline).
    """
    carbs = _validate_bounds(meal_carbs_g, 0.0, 200.0, "meal_carbs_g")
    gi = _validate_bounds(glycemic_factor, 0.5, 1.5, "glycemic_factor")
    walk = _validate_bounds(post_meal_walk_minutes, 0.0, 90.0, "post_meal_walk_minutes")

    baseline_mmol = 5.0
    # Educational walking attenuation factor (capped at 32% peak damping).
    walk_damping = 1.0 - min(0.32, (walk / 30.0) * 0.22)
    tau_g = max(22.0, 42.0 / gi)  # Higher GI peaks sooner.
    tau_i = tau_g * 1.25          # Insulin trails glucose slightly.
    amplitude_mmol = (carbs / 60.0) * 2.2 * gi * walk_damping

    points: list[dict[str, float]] = []
    peak_mmol = baseline_mmol
    auc_excess = 0.0

    step = 10
    for minute in range(0, 181, step):
        t = float(minute)
        g_pulse = (t / tau_g) * math.exp(1.0 - (t / tau_g)) if t > 0 else 0.0
        i_pulse = (t / tau_i) * math.exp(1.0 - (t / tau_i)) if t > 0 else 0.0

        glucose_mmol = baseline_mmol + amplitude_mmol * g_pulse
        insulin_index = 1.0 + (amplitude_mmol * 1.45) * i_pulse

        if glucose_mmol > peak_mmol:
            peak_mmol = glucose_mmol
        if minute > 0:
            auc_excess += max(0.0, glucose_mmol - baseline_mmol) * step

        points.append(
            {
                "minute": t,
                "glucose_mmol_l": round(glucose_mmol, 2),
                "glucose_mg_dl": round(glucose_mmol * 18.0182, 1),
                "insulin_index": round(insulin_index, 2),
            }
        )

    return points, {
        "baseline_mmol_l": baseline_mmol,
        "peak_glucose_mmol_l": round(peak_mmol, 2),
        "peak_glucose_mg_dl": round(peak_mmol * 18.0182, 1),
        "incremental_auc_mmol_min": round(auc_excess, 1),
        "walk_damping_pct": round((1.0 - walk_damping) * 100.0, 1),
    }


def simulate_activity_summary(
    weekly_moderate_minutes: float,
    weekly_vigorous_minutes: float,
) -> dict[str, float]:
    """WHO guideline equivalent minutes (1 min vigorous ≈ 2 min moderate)."""
    mod = _validate_bounds(weekly_moderate_minutes, 0.0, 1500.0, "weekly_moderate_minutes")
    vig = _validate_bounds(weekly_vigorous_minutes, 0.0, 1000.0, "weekly_vigorous_minutes")

    equivalent_min = mod + 2.0 * vig
    met_minutes = mod * 4.0 + vig * 8.0
    who_ratio = equivalent_min / 150.0
    return {
        "weekly_moderate_equivalent_min": round(equivalent_min, 1),
        "weekly_met_minutes": round(met_minutes, 1),
        "who_target_ratio": round(who_ratio, 2),
        "who_min_met": 1.0 if equivalent_min >= 150.0 else 0.0,
    }


def run_lifestyle_simulation(params: LifestyleScenarioParams) -> dict[str, object]:
    """Run all 4 coupled educational lifestyle simulation models."""
    caffeine_curve, at_bedtime_mg = simulate_caffeine_curve(
        dose_mg=params.caffeine_mg,
        intake_hour=params.caffeine_hour,
        bedtime_hour=params.bedtime_hour,
        half_life_hours=params.caffeine_half_life_hours,
    )
    sleep = simulate_sleep_recovery(
        sleep_hours=params.sleep_hours,
        caffeine_at_bedtime_mg=at_bedtime_mg,
    )
    glucose_curve, glucose_summary = simulate_glucose_insulin_curve(
        meal_carbs_g=params.meal_carbs_g,
        glycemic_factor=params.glycemic_factor,
        post_meal_walk_minutes=params.post_meal_walk_minutes,
    )
    activity = simulate_activity_summary(
        weekly_moderate_minutes=params.weekly_moderate_minutes,
        weekly_vigorous_minutes=params.weekly_vigorous_minutes,
    )

    return {
        "caffeine": {
            "at_bedtime_mg": at_bedtime_mg,
            "half_life_hours": params.caffeine_half_life_hours,
            "series": caffeine_curve,
        },
        "sleep": sleep,
        "glucose_insulin": {
            **glucose_summary,
            "series": glucose_curve,
        },
        "activity": activity,
        "assumptions": [
            "Caffeine decay uses a first-order single-compartment exponential model (default half-life 5.5 h; real human half-life varies widely ~3–9 h).",
            "Sleep recovery uses an educational 8.0 h reference target and simplified caffeine bedtime penalty; individual sleep need varies.",
            "Glucose-insulin curves use normalized gamma-pulse envelopes around a 5.0 mmol/L fasting baseline — not a validated clinical OGTT predictor.",
            "Physical activity compares weekly moderate-equivalent minutes against the WHO 150 min/week general adult benchmark (1 vigorous min ≈ 2 moderate min).",
        ],
    }
