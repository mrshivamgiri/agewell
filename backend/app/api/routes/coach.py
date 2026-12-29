"""AI Health Coach routes (Gemini / Groq modular backend)."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.schemas.modules import CoachChatRequest, CoachChatResponse, CoachStatusResponse
from app.services.coach_service import CoachServiceError, chat_with_coach, get_coach_status

router = APIRouter(prefix="/coach", tags=["AI Coach"])


@router.get("/status", response_model=CoachStatusResponse, summary="Check AI provider readiness")
def coach_status() -> CoachStatusResponse:
    """Return which backend AI providers are configured without exposing API keys."""
    return get_coach_status()


@router.post("/chat", response_model=CoachChatResponse, summary="Send a consent-gated educational question")
async def coach_chat(payload: CoachChatRequest) -> CoachChatResponse:
    try:
        return await chat_with_coach(payload)
    except CoachServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
