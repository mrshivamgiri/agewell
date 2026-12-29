"""Privacy-conscious social metadata analysis route."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from agewell_engine.social import SocialMetadataDay, analyze_social_metadata

from app.schemas.modules import SocialAnalyzeRequest, SocialAnalyzeResponse

router = APIRouter(prefix="/social", tags=["Social Insights"])


@router.post(
    "/analyze",
    response_model=SocialAnalyzeResponse,
    summary="Analyze numeric interaction metadata (never message content)",
)
def analyze_social(payload: SocialAnalyzeRequest) -> SocialAnalyzeResponse:
    try:
        result = analyze_social_metadata(
            [
                SocialMetadataDay(
                    date=d.date,
                    outgoing_count=d.outgoing_count,
                    incoming_count=d.incoming_count,
                    avg_response_minutes=d.avg_response_minutes,
                )
                for d in payload.days
            ]
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    return SocialAnalyzeResponse(**result, is_synthetic=payload.is_synthetic)
