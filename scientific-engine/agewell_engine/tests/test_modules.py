"""Unit tests for lifestyle, fitness, and social metadata modules."""

from __future__ import annotations

import pytest

from agewell_engine.fitness import estimate_fitness_session
from agewell_engine.lifestyle import (
    LifestyleScenarioParams,
    run_lifestyle_simulation,
    simulate_caffeine_curve,
    simulate_glucose_insulin_curve,
)
from agewell_engine.social import SocialMetadataDay, analyze_social_metadata


def test_caffeine_decay_matches_half_life() -> None:
    points, at_bed = simulate_caffeine_curve(
        dose_mg=200.0,
        intake_hour=10.0,
        bedtime_hour=15.5,
        half_life_hours=5.5,
    )
    assert points[0]["remaining_mg"] == 200.0
    assert at_bed == pytest.approx(100.0, abs=0.2)


def test_post_meal_walk_lowers_peak_glucose() -> None:
    _, no_walk = simulate_glucose_insulin_curve(meal_carbs_g=70, glycemic_factor=1.1, post_meal_walk_minutes=0)
    _, with_walk = simulate_glucose_insulin_curve(meal_carbs_g=70, glycemic_factor=1.1, post_meal_walk_minutes=30)
    assert with_walk["peak_glucose_mmol_l"] < no_walk["peak_glucose_mmol_l"]


def test_run_lifestyle_simulation_structure() -> None:
    out = run_lifestyle_simulation(LifestyleScenarioParams())
    assert "caffeine" in out and "sleep" in out and "glucose_insulin" in out and "activity" in out
    assert len(out["assumptions"]) >= 4


def test_fitness_estimator_respects_missing_optional_inputs() -> None:
    minimal = estimate_fitness_session(activity_type="jogging", duration_minutes=30)
    assert minimal.estimated_kcal is None
    assert minimal.heart_rate_zone is None
    assert minimal.effective_met == 7.0

    full = estimate_fitness_session(
        activity_type="jogging",
        duration_minutes=30,
        body_weight_kg=70,
        avg_heart_rate_bpm=148,
        chronological_age_years=35,
    )
    assert full.estimated_kcal is not None and full.estimated_kcal > 200
    assert full.heart_rate_zone is not None and "Zone" in full.heart_rate_zone


def test_social_metadata_analyzer_stats_and_limitations() -> None:
    res = analyze_social_metadata(
        [
            SocialMetadataDay("2026-01-01", outgoing_count=5, incoming_count=6, avg_response_minutes=20),
            SocialMetadataDay("2026-01-02", outgoing_count=3, incoming_count=4, avg_response_minutes=40),
        ]
    )
    assert res["days_analyzed"] == 2
    assert res["total_interactions"] == 18
    assert res["avg_response_minutes"] == 30.0
    assert len(res["limitations"]) >= 2
