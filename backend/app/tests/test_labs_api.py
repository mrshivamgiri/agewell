"""Integration tests for Lab Report upload, PyMuPDF extraction, validation, and deletion."""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.repositories import database, lab_repository
from app.services import lab_service

client = TestClient(app)
SAMPLE_PDF = Path(__file__).resolve().parents[3] / "sample-data" / "synthetic_lab_report.pdf"


@pytest.fixture(autouse=True)
def isolated_storage(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    """Isolate SQLite DB and uploads folder per test so real user data stays clean."""
    test_db = tmp_path / "test_agewell.db"
    test_uploads = tmp_path / "uploads"
    test_uploads.mkdir(parents=True, exist_ok=True)

    monkeypatch.setattr(database, "UPLOADS_DIR", test_uploads)
    monkeypatch.setattr(lab_repository, "UPLOADS_DIR", test_uploads)
    monkeypatch.setattr(lab_service, "UPLOADS_DIR", test_uploads)
    monkeypatch.setattr(database, "resolve_sqlite_path", lambda _url=None: test_db)
    database.init_db(test_db)


def test_upload_rejects_non_pdf_bytes() -> None:
    response = client.post(
        "/api/labs/upload",
        files={"file": ("not_a_pdf.pdf", b"plain text pretending to be pdf", "application/pdf")},
    )
    assert response.status_code == 400
    assert "genuine pdf" in response.json()["detail"].lower()


def test_sample_pdf_endpoint_serves_synthetic_pdf() -> None:
    response = client.get("/api/labs/sample-pdf")
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/pdf")
    assert response.content.startswith(b"%PDF-")


def test_full_upload_extract_validate_delete_workflow() -> None:
    # 1. Upload synthetic sample PDF
    pdf_bytes = SAMPLE_PDF.read_bytes()
    upload_resp = client.post(
        "/api/labs/upload",
        files={"file": ("synthetic_lab_report.pdf", pdf_bytes, "application/pdf")},
    )
    assert upload_resp.status_code == 200
    report_id = upload_resp.json()["report"]["id"]
    assert upload_resp.json()["report"]["status"] == "uploaded"

    # 2. Extract text & biomarker candidates with PyMuPDF
    extract_resp = client.post("/api/labs/extract", json={"report_id": report_id})
    assert extract_resp.status_code == 200
    extracted = extract_resp.json()
    assert extracted["needs_confirmation"] is True
    assert extracted["page_count"] == 1
    assert len(extracted["candidates"]) == 9
    assert extracted["missing_biomarkers"] == []

    by_key = {item["key"]: item for item in extracted["candidates"]}
    assert by_key["albumin"]["value"] == 4.5
    assert by_key["albumin"]["unit"] == "g/dL"
    assert by_key["crp"]["value"] == 0.8
    assert by_key["crp"]["unit"] == "mg/L"
    assert by_key["glucose"]["unit"] == "mg/dL"
    assert by_key["wbc"]["unit"] == "10^9/L"

    biomarkers_payload = {
        key: {"value": item["value"], "unit": item["unit"]}
        for key, item in by_key.items()
    }

    # 3. Validate WITHOUT explicit user confirmation must fail closed
    unconfirmed_resp = client.post(
        "/api/labs/validate",
        json={
            "report_id": report_id,
            "user_confirmed": False,
            "biomarkers": biomarkers_payload,
        },
    )
    assert unconfirmed_resp.status_code == 200
    unconfirmed = unconfirmed_resp.json()
    assert unconfirmed["valid_for_phenoage"] is False
    assert any(err["code"] == "confirmation_required" for err in unconfirmed["errors"])

    # 4. Validate WITH user confirmation succeeds and updates status to 'confirmed'
    confirmed_resp = client.post(
        "/api/labs/validate",
        json={
            "report_id": report_id,
            "user_confirmed": True,
            "biomarkers": biomarkers_payload,
        },
    )
    assert confirmed_resp.status_code == 200
    confirmed = confirmed_resp.json()
    assert confirmed["valid_for_phenoage"] is True
    assert confirmed["report"]["status"] == "confirmed"
    assert len(confirmed["confirmed_biomarkers"]) == 9

    # 5. Privacy data summary reflects the report accurately
    summary_resp = client.get("/api/user/data")
    assert summary_resp.status_code == 200
    summary = summary_resp.json()
    assert summary["report_count"] == 1
    assert summary["total_upload_bytes"] == len(pdf_bytes)

    # 6. Hand off confirmed biomarkers directly to PhenoAge engine
    pheno_resp = client.post(
        "/api/phenoage/calculate",
        json={
            "chronological_age_years": 40,
            "biomarkers": confirmed["confirmed_biomarkers"],
        },
    )
    assert pheno_resp.status_code == 200
    assert isinstance(pheno_resp.json()["phenoage_years"], float)

    # 7. Delete single report
    del_resp = client.delete(f"/api/labs/reports/{report_id}")
    assert del_resp.status_code == 200
    assert client.get("/api/user/data").json()["report_count"] == 0


def test_delete_all_user_data_removes_multiple_reports() -> None:
    pdf_bytes = SAMPLE_PDF.read_bytes()
    r1 = client.post("/api/labs/upload", files={"file": ("a.pdf", pdf_bytes, "application/pdf")})
    r2 = client.post("/api/labs/upload", files={"file": ("b.pdf", pdf_bytes, "application/pdf")})
    assert r1.status_code == 200 and r2.status_code == 200
    assert client.get("/api/user/data").json()["report_count"] == 2

    delete_all = client.delete("/api/user/data")
    assert delete_all.status_code == 200
    assert delete_all.json()["deleted_reports"] == 2
    assert client.get("/api/user/data").json()["report_count"] == 0
