"""Lab Report Analyzer REST API routes."""

from __future__ import annotations

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import FileResponse

from app.repositories import lab_repository
from app.schemas.labs import (
    LabExtractRequest,
    LabExtractResponse,
    LabReportSummary,
    LabUploadResponse,
    LabValidateRequest,
    LabValidateResponse,
)
from app.services.lab_service import (
    LabServiceError,
    extract_report,
    get_sample_pdf_path,
    record_to_summary,
    save_uploaded_pdf,
    validate_biomarkers,
)

router = APIRouter(prefix="/labs", tags=["Lab Reports"])


@router.post("/upload", response_model=LabUploadResponse, summary="Upload a PDF lab report")
async def upload_lab_report(file: UploadFile = File(...)) -> LabUploadResponse:
    """Validate and store a PDF lab report locally for text extraction."""
    try:
        content = await file.read()
        summary = save_uploaded_pdf(file.filename, content)
        return LabUploadResponse(
            report=summary,
            message="PDF uploaded locally. Proceed to extraction and manual review.",
        )
    except LabServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc


@router.post(
    "/extract",
    response_model=LabExtractResponse,
    summary="Extract text and unconfirmed biomarker candidates from an uploaded PDF",
)
def extract_lab_report(payload: LabExtractRequest) -> LabExtractResponse:
    """Run PyMuPDF text extraction and regex candidate parsing."""
    try:
        return extract_report(payload.report_id)
    except LabServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc


@router.post(
    "/validate",
    response_model=LabValidateResponse,
    summary="Validate user-confirmed biomarkers for PhenoAge calculation",
)
def validate_lab_report(payload: LabValidateRequest) -> LabValidateResponse:
    """Validate reviewed biomarker values strictly using agewell_engine."""
    try:
        return validate_biomarkers(payload)
    except LabServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc


@router.get("/reports", response_model=list[LabReportSummary], summary="List stored lab reports")
def list_lab_reports() -> list[LabReportSummary]:
    """Return metadata for all locally stored PDF reports."""
    return [record_to_summary(r) for r in lab_repository.list_reports()]


@router.delete(
    "/reports/{report_id}",
    summary="Delete a single uploaded lab report and its file",
)
def delete_lab_report(report_id: str) -> dict[str, str]:
    deleted = lab_repository.delete_report(report_id)
    if not deleted:
        raise HTTPException(status_code=404, detail=f"Lab report '{report_id}' was not found.")
    return {"status": "deleted", "id": report_id}


@router.get(
    "/sample-pdf",
    summary="Download the clearly labelled synthetic sample lab report PDF",
)
def download_sample_pdf() -> FileResponse:
    try:
        path = get_sample_pdf_path()
    except LabServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    return FileResponse(
        path=str(path),
        media_type="application/pdf",
        filename="synthetic_lab_report_demo.pdf",
    )
