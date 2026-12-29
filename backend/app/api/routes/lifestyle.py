"""Lifestyle Simulator REST API routes."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from agewell_engine.lifestyle import LifestyleScenarioParams, run_lifestyle_simulation

from app.schemas.modules import LifestyleSimulateRequest, LifestyleSimulateResponse

router = APIRouter(prefix="/lifestyle", tags=["Lifestyle Simulator"])


@router.post(
    "/simulate",
    response_model=LifestyleSimulateResponse,
    summary="Run educational lifestyle scenario simulations",
)
def simulate_lifestyle(payload: LifestyleSimulateRequest) -> LifestyleSimulateResponse:
    try:
        base_out = run_lifestyle_simulation(
            LifestyleScenarioParams(**payload.baseline.model_dump())
        )
        comp_out = (
            run_lifestyle_simulation(
                LifestyleScenarioParams(**payload.comparison.model_dump())
            )
            if payload.comparison is not None
            else None
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    return LifestyleSimulateResponse(baseline=base_out, comparison=comp_out)
