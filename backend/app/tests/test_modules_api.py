"""Integration tests for Lifestyle, Fitness, Social, and AI Coach endpoints."""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.repositories import database
from app.services.coach_service import validate_coach_reply

client = TestClient(app)


@pytest.fixture(autouse=True)
def isolated_db(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    test_db = tmp_path / "test_modules.db"
    monkeypatch.setattr(database, "resolve_sqlite_path", lambda _url=None: test_db)
    database.init_db(test_db)


def test_lifestyle_simulate_with_comparison() -> None:
    resp = client.post(
        "/api/lifestyle/simulate",
        json={
            "baseline": {"sleep_hours": 6.5, "caffeine_mg": 240, "caffeine_hour": 15, "post_meal_walk_minutes": 0},
            "comparison": {"sleep_hours": 8.0, "caffeine_mg": 120, "caffeine_hour": 9, "post_meal_walk_minutes": 25},
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["comparison"]["caffeine"]["at_bedtime_mg"] < data["baseline"]["caffeine"]["at_bedtime_mg"]
    assert data["comparison"]["sleep"]["day7_alertness_index"] > data["baseline"]["sleep"]["day7_alertness_index"]
    assert data["comparison"]["glucose_insulin"]["peak_glucose_mmol_l"] < data["baseline"]["glucose_insulin"]["peak_glucose_mmol_l"]


def test_fitness_log_lifecycle() -> None:
    activities = client.get("/api/fitness/activities")
    assert activities.status_code == 200
    assert len(activities.json()["activities"]) >= 5

    create_resp = client.post(
        "/api/fitness/estimate",
        json={
            "activity_date": "2026-01-10",
            "activity_type": "cycling",
            "duration_minutes": 45,
            "intensity": "moderate",
            "body_weight_kg": 72,
            "avg_heart_rate_bpm": 135,
            "chronological_age_years": 38,
            "save_log": True,
        },
    )
    assert create_resp.status_code == 200
    created = create_resp.json()
    assert created["saved_log"] is not None
    log_id = created["saved_log"]["id"]

    logs = client.get("/api/fitness/logs").json()
    assert len(logs) == 1
    assert logs[0]["id"] == log_id

    assert client.delete(f"/api/fitness/logs/{log_id}").status_code == 200
    assert client.get("/api/fitness/logs").json() == []


def test_social_analyze_endpoint() -> None:
    resp = client.post(
        "/api/social/analyze",
        json={
            "is_synthetic": True,
            "days": [
                {"date": "2026-01-01", "outgoing_count": 4, "incoming_count": 5, "avg_response_minutes": 25},
                {"date": "2026-01-02", "outgoing_count": 6, "incoming_count": 7, "avg_response_minutes": 15},
            ],
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_interactions"] == 22
    assert data["is_synthetic"] is True


def test_coach_status_and_guards() -> None:
    status_resp = client.get("/api/coach/status")
    assert status_resp.status_code == 200
    body = status_resp.json()
    assert "gemini" in {p["id"] for p in body["providers"]}
    assert "groq" in {p["id"] for p in body["providers"]}

    # Must reject unconsented prompt cleanly
    no_consent = client.post(
        "/api/coach/chat",
        json={"message": "Explain PhenoAge", "user_consented": False},
    )
    assert no_consent.status_code == 400

    # Validation layer flags disallowed diagnostic language
    status, notes = validate_coach_reply("Based on your numbers, I diagnose you with diabetes.")
    assert status == "flagged"
    assert len(notes) == 1

    ok_status, ok_notes = validate_coach_reply("PhenoAge is a statistical estimate based on nine blood markers.")
    assert ok_status == "passed"
    assert ok_notes == []
