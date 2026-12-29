"""Service orchestration for PDF upload, PyMuPDF extraction, and validation."""

from __future__ import annotations

import re
import uuid
from pathlib import Path

from agewell_engine.validation import (
    BIOMARKER_SPECS,
    ORDERED_BIOMARKER_KEYS,
    convert_and_validate_biomarker,
)

from app.repositories import lab_repository
from app.repositories.database import UPLOADS_DIR, init_db
from app.repositories.lab_repository import LabReportRecord
from app.schemas.labs import (
    ExtractedBiomarkerCandidate,
    LabBiomarkerConfirmationItem,
    LabExtractResponse,
    LabReportSummary,
    LabValidateRequest,
    LabValidateResponse,
    LabValidationIssue,
    UserDataSummaryResponse,
)
from app.services.lab_parser import parse_biomarkers_from_text

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
_PDF_MAGIC = b"%PDF-"
_SAMPLE_PDF_PATH = (
    Path(__file__).resolve().parents[3] / "sample-data" / "synthetic_lab_report.pdf"
)


class LabServiceError(Exception):
    """Domain error mapped cleanly to HTTP status codes in routes."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.status_code = status_code


def _sanitize_display_filename(raw_name: str | None) -> str:
    base = Path(raw_name or "lab_report.pdf").name
    cleaned = re.sub(r"[^A-Za-z0-9._ \-()]", "_", base).strip()
    if not cleaned.lower().endswith(".pdf"):
        cleaned = f"{cleaned}.pdf"
    return cleaned[:120] or "lab_report.pdf"


def record_to_summary(record: LabReportRecord) -> LabReportSummary:
    return LabReportSummary(
        id=record.id,
        filename=record.filename,
        size_bytes=record.size_bytes,
        page_count=record.page_count,
        status=record.status,  # type: ignore[arg-type]
        extracted_count=len(record.extracted_data) if record.extracted_data else 0,
        created_at=record.created_at,
        updated_at=record.updated_at,
    )


def save_uploaded_pdf(filename: str | None, content: bytes) -> LabReportSummary:
    """Validate and persist an uploaded PDF safely with a randomized filename."""
    init_db()

    if not content:
        raise LabServiceError("Uploaded file is empty.", status_code=400)
    if len(content) > MAX_UPLOAD_BYTES:
        raise LabServiceError("PDF exceeds the 10 MB local upload limit.", status_code=413)
    if not content.startswith(_PDF_MAGIC):
        raise LabServiceError(
            "Invalid file format. Please upload a genuine PDF document.",
            status_code=400,
        )

    display_name = _sanitize_display_filename(filename)
    report_id = str(uuid.uuid4())
    stored_filename = f"{report_id}.pdf"
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    destination = UPLOADS_DIR / stored_filename
    destination.write_bytes(content)

    record = lab_repository.create_report(
        report_id=report_id,
        filename=display_name,
        stored_filename=stored_filename,
        size_bytes=len(content),
    )
    return record_to_summary(record)


def extract_report(report_id: str) -> LabExtractResponse:
    """Extract text via PyMuPDF and parse unconfirmed biomarker candidates."""
    record = lab_repository.get_report(report_id)
    if record is None:
        raise LabServiceError(f"Lab report '{report_id}' was not found.", status_code=404)

    file_path = record.file_path
    if not file_path.is_file():
        raise LabServiceError(
            "Stored PDF file is missing on disk. Please re-upload the report.",
            status_code=404,
        )

    try:
        import pymupdf
    except ImportError as exc:
        raise LabServiceError(
            "PyMuPDF is not installed on the backend server.",
            status_code=500,
        ) from exc

    try:
        doc = pymupdf.open(str(file_path))
    except Exception as exc:
        raise LabServiceError(
            "Could not open PDF file. It may be corrupted or password-protected.",
            status_code=422,
        ) from exc

    try:
        page_count = doc.page_count
        pages_text = [page.get_text("text") for page in doc]
    finally:
        doc.close()

    full_text = "\n".join(pages_text).strip()
    warnings: list[str] = []

    if not full_text:
        warnings.append(
            "No selectable text was found in this PDF. Scanned/image-only reports require OCR (not yet enabled) or manual entry."
        )

    candidates = parse_biomarkers_from_text(full_text)
    found_keys = {c.key for c in candidates}
    missing = [key for key in ORDERED_BIOMARKER_KEYS if key not in found_keys]

    if full_text and not candidates:
        warnings.append(
            "Text was extracted, but no PhenoAge biomarkers matched automatically. Please enter values manually."
        )
    elif missing:
        warnings.append(
            f"{len(missing)} of 9 PhenoAge biomarkers were not detected automatically and must be entered manually if available."
        )

    serialized_candidates = [
        {
            "key": c.key,
            "name": c.name,
            "value": c.value,
            "unit": c.unit,
            "raw_unit": c.raw_unit,
            "reference_range": c.reference_range,
            "raw_line": c.raw_line,
            "confidence": c.confidence,
            "note": c.note,
        }
        for c in candidates
    ]

    updated = lab_repository.save_extraction(
        report_id=report_id,
        page_count=page_count,
        extracted_text=full_text,
        extracted_data=serialized_candidates,
    )
    assert updated is not None

    return LabExtractResponse(
        report=record_to_summary(updated),
        page_count=page_count,
        text_length=len(full_text),
        raw_text_preview=full_text[:8000],
        candidates=[ExtractedBiomarkerCandidate(**item) for item in serialized_candidates],
        missing_biomarkers=missing,
        warnings=warnings,
        needs_confirmation=True,
    )


def validate_biomarkers(payload: LabValidateRequest) -> LabValidateResponse:
    """Validate user-reviewed biomarker values via agewell_engine."""
    errors: list[LabValidationIssue] = []
    warnings: list[LabValidationIssue] = []
    missing: list[str] = []
    confirmed: dict[str, LabBiomarkerConfirmationItem] = {}

    if not payload.user_confirmed:
        errors.append(
            LabValidationIssue(
                field="user_confirmed",
                code="confirmation_required",
                message="Please confirm that you reviewed the values against the original lab report before continuing.",
            )
        )

    for key in ORDERED_BIOMARKER_KEYS:
        spec = BIOMARKER_SPECS[key]
        item = payload.biomarkers.get(key)
        if item is None:
            missing.append(key)
            errors.append(
                LabValidationIssue(
                    field=key,
                    code="missing",
                    message=f"{spec.name} is missing.",
                )
            )
            continue

        _model_val, field_errors, field_warnings = convert_and_validate_biomarker(
            spec=spec,
            value=item.value,
            unit=item.unit,
        )
        for err in field_errors:
            errors.append(LabValidationIssue(field=err.field, code=err.code, message=err.message))
        for warn in field_warnings:
            warnings.append(LabValidationIssue(field=warn.field, code=warn.code, message=warn.message))
        if not field_errors:
            confirmed[key] = LabBiomarkerConfirmationItem(value=item.value, unit=item.unit)

    valid = len(errors) == 0
    report_summary: LabReportSummary | None = None

    if payload.report_id:
        existing = lab_repository.get_report(payload.report_id)
        if existing is None:
            raise LabServiceError(
                f"Lab report '{payload.report_id}' was not found.", status_code=404
            )
        if valid:
            updated = lab_repository.save_confirmation(
                report_id=payload.report_id,
                confirmed_data={k: v.model_dump() for k, v in confirmed.items()},
            )
            assert updated is not None
            report_summary = record_to_summary(updated)
        else:
            report_summary = record_to_summary(existing)

    return LabValidateResponse(
        valid_for_phenoage=valid,
        user_confirmed=payload.user_confirmed,
        confirmed_biomarkers=confirmed,
        errors=errors,
        warnings=warnings,
        missing_biomarkers=missing,
        report=report_summary,
    )


def get_sample_pdf_path() -> Path:
    if not _SAMPLE_PDF_PATH.is_file():
        raise LabServiceError(
            "Synthetic sample PDF is not available in sample-data/.",
            status_code=404,
        )
    return _SAMPLE_PDF_PATH


def get_user_data_summary() -> UserDataSummaryResponse:
    records = lab_repository.list_reports()
    summaries = [record_to_summary(r) for r in records]
    total_bytes = sum(r.size_bytes for r in records)
    return UserDataSummaryResponse(
        storage_backend="sqlite_local",
        database_description=(
            "Stored locally on your machine in SQLite (backend/agewell.db) "
            "with uploaded PDFs kept inside gitignored backend/uploads/."
        ),
        report_count=len(summaries),
        total_upload_bytes=total_bytes,
        reports=summaries,
    )
