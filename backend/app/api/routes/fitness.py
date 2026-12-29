"""Fitness activity logging and estimation routes."""

from __future__ import annotations

from datetime import date

from fastapi import APIRouter, HTTPException

from agewell_engine.fitness import estimate_fitness_session
from agewell_engine.lifestyle import ACTIVITY_METS

from app.repositories import fitness_repository
from app.schemas.modules import (
    FitnessEstimateRequest,
    FitnessEstimateResponse,
    FitnessLogSchema,
)

router = APIRouter(prefix="/fitness", tags=["Fitness Insights"])


@router.get("/activities", summary="List supported activity types and base MET values")
def list_supported_activities() -> dict[str, list[dict[str, object]]]:
    return {
        "activities": [
            {"id": k, "label": "HIIT" if k == "hiit" else k.replace("_", " ").title(), "base_met": v}
            for k, v in ACTIVITY_METS.items()
        ]
    }


@router.get("/logs", response_model=list[FitnessLogSchema], summary="List saved fitness logs")
def get_fitness_logs() -> list[FitnessLogSchema]:
    records = fitness_repository.list_fitness_logs()
    return [FitnessLogSchema(**r.__dict__) for r in records]


@router.post(
    "/estimate",
    response_model=FitnessEstimateResponse,
    summary="Estimate session load and optionally save to local SQLite",
)
def estimate_and_log_fitness(payload: FitnessEstimateRequest) -> FitnessEstimateResponse:
    try:
        estimate = estimate_fitness_session(
            activity_type=payload.activity_type,
            duration_minutes=payload.duration_minutes,
            intensity=payload.intensity,
            body_weight_kg=payload.body_weight_kg,
            avg_heart_rate_bpm=payload.avg_heart_rate_bpm,
            chronological_age_years=payload.chronological_age_years,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    saved_schema: FitnessLogSchema | None = None
    if payload.save_log:
        record = fitness_repository.create_fitness_log(
            activity_date=payload.activity_date or date.today().isoformat(),
            activity_type=estimate.activity_type,
            duration_minutes=estimate.duration_minutes,
            intensity=estimate.intensity,
            body_weight_kg=payload.body_weight_kg,
            avg_heart_rate_bpm=payload.avg_heart_rate_bpm,
            effective_met=estimate.effective_met,
            estimated_kcal=estimate.estimated_kcal,
            heart_rate_zone=estimate.heart_rate_zone,
            notes=payload.notes,
            is_synthetic=payload.is_synthetic,
        )
        saved_schema = FitnessLogSchema(**record.__dict__)

    return FitnessEstimateResponse(
        activity_type=estimate.activity_type,
        duration_minutes=estimate.duration_minutes,
        intensity=estimate.intensity,
        effective_met=estimate.effective_met,
        estimated_kcal=estimate.estimated_kcal,
        heart_rate_zone=estimate.heart_rate_zone,
        assumptions=list(estimate.assumptions),
        saved_log=saved_schema,
    )


@router.delete("/logs/{log_id}", summary="Delete a saved fitness log")
def remove_fitness_log(log_id: str) -> dict[str, str]:
    if not fitness_repository.delete_fitness_log(log_id):
        raise HTTPException(status_code=404, detail=f"Fitness log '{log_id}' not found.")
    return {"status": "deleted", "id": log_id}
