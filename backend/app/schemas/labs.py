"""Pydantic schemas for Lab Reports and User Data Privacy endpoints."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

ReportStatus = Literal["uploaded", "extracted", "confirmed"]
ConfidenceLevel = Literal["high", "medium", "low"]


class LabReportSummary(BaseModel):
    id: str
    filename: str
    size_bytes: int
    page_count: int | None = None
    status: ReportStatus
    extracted_count: int = 0
    created_at: str
    updated_at: str


class ExtractedBiomarkerCandidate(BaseModel):
    key: str
    name: str
    value: float
    unit: str
    raw_unit: str
    reference_range: str | None = None
    raw_line: str
    confidence: ConfidenceLevel
    note: str | None = None


class LabUploadResponse(BaseModel):
    report: LabReportSummary
    message: str


class LabExtractRequest(BaseModel):
    report_id: str = Field(..., min_length=1)


class LabExtractResponse(BaseModel):
    report: LabReportSummary
    page_count: int
    text_length: int
    raw_text_preview: str
    candidates: list[ExtractedBiomarkerCandidate]
    missing_biomarkers: list[str]
    warnings: list[str]
    needs_confirmation: bool = True


class LabBiomarkerConfirmationItem(BaseModel):
    value: float
    unit: str = Field(..., min_length=1)


class LabValidateRequest(BaseModel):
    report_id: str | None = None
    user_confirmed: bool = False
    biomarkers: dict[str, LabBiomarkerConfirmationItem | None] = Field(default_factory=dict)


class LabValidationIssue(BaseModel):
    field: str
    code: str
    message: str


class LabValidateResponse(BaseModel):
    valid_for_phenoage: bool
    user_confirmed: bool
    confirmed_biomarkers: dict[str, LabBiomarkerConfirmationItem]
    errors: list[LabValidationIssue]
    warnings: list[LabValidationIssue]
    missing_biomarkers: list[str]
    report: LabReportSummary | None = None


class UserDataSummaryResponse(BaseModel):
    storage_backend: str = "sqlite_local"
    database_description: str
    report_count: int
    total_upload_bytes: int
    reports: list[LabReportSummary]


class DeleteAllDataResponse(BaseModel):
    deleted_reports: int
    message: str
