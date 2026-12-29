"""User data transparency and deletion endpoints (Privacy Center)."""

from __future__ import annotations

from fastapi import APIRouter

from app.repositories import fitness_repository, lab_repository
from app.schemas.labs import DeleteAllDataResponse, UserDataSummaryResponse
from app.services.lab_service import get_user_data_summary

router = APIRouter(prefix="/user", tags=["Privacy & User Data"])


@router.get(
    "/data",
    response_model=UserDataSummaryResponse,
    summary="Inspect locally stored user records",
)
def get_user_data() -> UserDataSummaryResponse:
    """Return a transparent summary of locally stored reports and sizes."""
    return get_user_data_summary()


@router.delete(
    "/data",
    response_model=DeleteAllDataResponse,
    summary="Delete all stored user reports, fitness logs, and uploaded files",
)
def delete_user_data() -> DeleteAllDataResponse:
    """Permanently delete all locally persisted reports, logs, and uploaded PDF files."""
    count = lab_repository.delete_all_reports()
    fitness_count = fitness_repository.delete_all_fitness_logs()
    return DeleteAllDataResponse(
        deleted_reports=count,
        message=f"Deleted {count} stored lab report(s) and {fitness_count} fitness log(s).",
    )
