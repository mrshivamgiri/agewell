"""API integration tests for PhenoAge endpoints."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def _valid_payload() -> dict:
    return {
        "chronological_age_years": 40,
        "biomarkers": {
            "albumin": {"value": 45.0, "unit": "g/L"},
            "creatinine": {"value": 76.0, "unit": "umol/L"},
            "glucose": {"value": 4.9, "unit": "mmol/L"},
            "crp": {"value": 0.08, "unit": "mg/dL"},
            "lymphocyte_percent": {"value": 32.0, "unit": "%"},
            "mcv": {"value": 88.0, "unit": "fL"},
            "rdw": {"value": 12.6, "unit": "%"},
            "alp": {"value": 64.0, "unit": "U/L"},
            "wbc": {"value": 5.8, "unit": "1000 cells/uL"},
        },
    }


def test_metadata_returns_all_nine_biomarkers() -> None:
    response = client.get("/api/phenoage/metadata")
    assert response.status_code == 200
    data = response.json()
    assert len(data["biomarkers"]) == 9
    assert data["model_name"] == "PhenoAge (Levine et al., 2018)"
    assert data["intercept"] == -19.9067


def test_demo_panel_is_explicitly_marked_synthetic_and_calculates() -> None:
    demo_resp = client.get("/api/phenoage/demo")
    assert demo_resp.status_code == 200
    demo = demo_resp.json()
    assert demo["is_synthetic"] is True
    assert "synthetic" in demo["label"].lower()

    calc_resp = client.post(
        "/api/phenoage/calculate",
        json={
            "chronological_age_years": demo["chronological_age_years"],
            "biomarkers": demo["biomarkers"],
        },
    )
    assert calc_resp.status_code == 200
    result = calc_resp.json()
    assert result["chronological_age_years"] == 40
    assert isinstance(result["phenoage_years"], float)
    assert len(result["contributions"]) == 10


def test_calculate_unit_conversion_parity() -> None:
    si_resp = client.post("/api/phenoage/calculate", json=_valid_payload())
    assert si_resp.status_code == 200
    si_data = si_resp.json()

    us_payload = {
        "chronological_age_years": 40,
        "biomarkers": {
            "albumin": {"value": 4.5, "unit": "g/dL"},
            "creatinine": {"value": 0.8595, "unit": "mg/dL"},
            "glucose": {"value": 88.29, "unit": "mg/dL"},
            "crp": {"value": 0.8, "unit": "mg/L"},
            "lymphocyte_percent": {"value": 32.0, "unit": "%"},
            "mcv": {"value": 88.0, "unit": "fL"},
            "rdw": {"value": 12.6, "unit": "%"},
            "alp": {"value": 64.0, "unit": "U/L"},
            "wbc": {"value": 5.8, "unit": "10^9/L"},
        },
    }
    us_resp = client.post("/api/phenoage/calculate", json=us_payload)
    assert us_resp.status_code == 200
    us_data = us_resp.json()
    assert abs(us_data["phenoage_years"] - si_data["phenoage_years"]) <= 0.02


def test_calculate_rejects_missing_biomarkers_with_422() -> None:
    payload = _valid_payload()
    del payload["biomarkers"]["glucose"]
    del payload["biomarkers"]["alp"]

    response = client.post("/api/phenoage/calculate", json=payload)
    assert response.status_code == 422
    data = response.json()
    assert data["error"] == "validation_failed"
    missing_fields = {issue["field"] for issue in data["issues"]}
    assert missing_fields == {"glucose", "alp"}


def test_calculate_rejects_non_positive_crp_with_422() -> None:
    payload = _valid_payload()
    payload["biomarkers"]["crp"] = {"value": 0.0, "unit": "mg/dL"}

    response = client.post("/api/phenoage/calculate", json=payload)
    assert response.status_code == 422
    data = response.json()
    assert data["issues"][0]["field"] == "crp"
    assert data["issues"][0]["code"] == "must_be_positive"
