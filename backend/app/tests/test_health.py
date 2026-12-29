"""Tests for Phase 1 health endpoint."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_root_returns_service_metadata() -> None:
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["service"] == "AGEWELL API"
    assert data["health"] == "/api/health"
    assert data["docs"] == "/docs"


def test_health_endpoint_returns_expected_contract() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()

    assert data["status"] == "ok"
    assert data["service"] == "AGEWELL API"
    assert data["phase"] == 5
    assert data["scientific_engine_available"] is True
    assert data["scientific_engine_version"] == "0.1.0"
    assert isinstance(data["timestamp"], str)
    assert isinstance(data["modules"], list)
    assert all(mod["status"] == "ready" for mod in data["modules"])
    assert any(mod["id"] == "system" and mod["status"] == "ready" for mod in data["modules"])


def test_health_does_not_expose_secret_keys() -> None:
    response = client.get("/api/health")
    raw_text = response.text.lower()
    assert "gemini_api_key" not in raw_text
    assert "groq_api_key" not in raw_text
