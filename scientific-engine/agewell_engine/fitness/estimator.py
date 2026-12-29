"""Fitness activity estimation helpers (MET energy & optional HR zone)."""

from __future__ import annotations

from dataclasses import dataclass

from agewell_engine.lifestyle.models import ACTIVITY_METS

INTENSITY_MULTIPLIERS: dict[str, float] = {
    "light": 0.85,
    "moderate": 1.0,
    "vigorous": 1.25,
}


@dataclass(frozen=True)
class FitnessEstimate:
    activity_type: str
    duration_minutes: float
    intensity: str
    effective_met: float
    estimated_kcal: float | None
    heart_rate_zone: str | None
    assumptions: tuple[str, ...]


def estimate_fitness_session(
    *,
    activity_type: str,
    duration_minutes: float,
    intensity: str = "moderate",
    body_weight_kg: float | None = None,
    avg_heart_rate_bpm: float | None = None,
    chronological_age_years: float | None = None,
) -> FitnessEstimate:
    """Estimate MET-based session load without fabricating missing weight/HR data."""
    if duration_minutes <= 0 or duration_minutes > 720:
        raise ValueError("duration_minutes must be between 1 and 720.")

    base_met = ACTIVITY_METS.get(activity_type.lower())
    if base_met is None:
        allowed = ", ".join(sorted(ACTIVITY_METS.keys()))
        raise ValueError(f"Unsupported activity_type '{activity_type}'. Allowed: {allowed}.")

    mult = INTENSITY_MULTIPLIERS.get(intensity.lower())
    if mult is None:
        raise ValueError("intensity must be 'light', 'moderate', or 'vigorous'.")

    effective_met = round(base_met * mult, 2)

    estimated_kcal: float | None = None
    if body_weight_kg is not None:
        if body_weight_kg < 25 or body_weight_kg > 300:
            raise ValueError("body_weight_kg must be between 25 and 300 kg.")
        # Standard ACSM formula: kcal = MET * 3.5 * weight_kg / 200 * minutes
        estimated_kcal = round(effective_met * 3.5 * body_weight_kg / 200.0 * duration_minutes, 1)

    hr_zone: str | None = None
    if avg_heart_rate_bpm is not None and chronological_age_years is not None:
        if avg_heart_rate_bpm < 35 or avg_heart_rate_bpm > 230:
            raise ValueError("avg_heart_rate_bpm must be between 35 and 230 bpm.")
        if chronological_age_years < 18 or chronological_age_years > 120:
            raise ValueError("chronological_age_years must be between 18 and 120.")
        # Tanaka (2001) estimated HRmax = 208 - 0.7 * age
        hr_max_est = 208.0 - 0.7 * chronological_age_years
        pct = (avg_heart_rate_bpm / hr_max_est) * 100.0
        if pct < 60:
            hr_zone = "Zone 1 · Very Light (<60% est. HRmax)"
        elif pct < 70:
            hr_zone = "Zone 2 · Light / Aerobic (60–70%)"
        elif pct < 80:
            hr_zone = "Zone 3 · Moderate (70–80%)"
        elif pct < 90:
            hr_zone = "Zone 4 · Hard (80–90%)"
        else:
            hr_zone = "Zone 5 · Peak (90%+ est. HRmax)"

    return FitnessEstimate(
        activity_type=activity_type.lower(),
        duration_minutes=round(duration_minutes, 1),
        intensity=intensity.lower(),
        effective_met=effective_met,
        estimated_kcal=estimated_kcal,
        heart_rate_zone=hr_zone,
        assumptions=(
            "Energy expenditure uses ACSM standard formula (MET × 3.5 × kg / 200 × min) only when body weight is supplied.",
            "Heart-rate zone uses Tanaka (2001) HRmax = 208 − 0.7 × age only when both measured HR and age are supplied.",
        ),
    )
