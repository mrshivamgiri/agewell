"""Modular AI Health Coach service supporting Gemini and Groq free tiers.

API keys stay strictly server-side (loaded from .env via pydantic-settings).
Every generated reply passes through a deterministic validation layer before
returning to the user.
"""

from __future__ import annotations

import re
from typing import Literal

import httpx

from app.core.config import Settings, get_settings
from app.schemas.modules import (
    CoachChatRequest,
    CoachChatResponse,
    CoachProviderStatus,
    CoachStatusResponse,
    VerifiedContextSchema,
)

GEMINI_MODEL = "gemini-2.5-flash"
GROQ_MODEL = "llama-3.3-70b-versatile"

_SYSTEM_PROMPT = """You are the AGEWELL Educational Health Coach.
Strict rules:
1. Explain scientific terminology, PhenoAge outputs, lab biomarkers, and lifestyle simulation assumptions in calm, clear, plain language.
2. NEVER invent biomarker values, lab results, or calculation outputs that were not provided in Verified Application Context.
3. If verified application data is unavailable, explicitly say so.
4. NEVER claim to diagnose diseases, predict an individual's lifespan, or prescribe/stop medications.
5. Clearly distinguish established scientific evidence from uncertainty and model limitations.
6. Encourage discussing concerning lab results or health decisions with a qualified healthcare professional.
7. Keep answers concise, well-structured, and easy to read (under ~250 words unless asked for more detail).
"""

_DISALLOWED_CLAIM_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (
        re.compile(r"\b(?:i\s+diagnose|you\s+definitely\s+have|confirmed\s+diagnosis\s+of)\b", re.IGNORECASE),
        "Contains language resembling a medical diagnosis; treat as educational information only.",
    ),
    (
        re.compile(r"\b(?:stop\s+taking|discontinue|double\s+your\s+dose)\b", re.IGNORECASE),
        "References changing medication dosing; always consult a licensed clinician.",
    ),
    (
        re.compile(r"\b(?:guarantees?\s+you\s+will\s+live|will\s+live\s+to\s+\d+)\b", re.IGNORECASE),
        "Contains deterministic lifespan phrasing; biological age models cannot predict individual lifespan.",
    ),
]


class CoachServiceError(Exception):
    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.status_code = status_code


def get_coach_status(settings: Settings | None = None) -> CoachStatusResponse:
    cfg = settings or get_settings()
    gemini_ok = bool(cfg.gemini_api_key.strip())
    groq_ok = bool(cfg.groq_api_key.strip())
    return CoachStatusResponse(
        default_provider=cfg.agewell_ai_provider.lower() or "gemini",
        any_configured=gemini_ok or groq_ok,
        providers=[
            CoachProviderStatus(
                id="gemini",
                name="Google Gemini",
                configured=gemini_ok,
                model=GEMINI_MODEL,
            ),
            CoachProviderStatus(
                id="groq",
                name="Groq (Llama 3.3)",
                configured=groq_ok,
                model=GROQ_MODEL,
            ),
        ],
        privacy_note=(
            "API keys remain strictly on the backend. Messages and optional summary "
            "context are sent only after you check the explicit consent box."
        ),
    )


def _build_context_block(ctx: VerifiedContextSchema | None) -> tuple[str, bool]:
    if ctx is None or ctx.phenoage_years is None:
        return (
            "Verified Application Context: No validated PhenoAge calculation is attached. "
            "If the user asks about their personal numbers, state clearly that none are attached.",
            False,
        )
    source_tag = "SYNTHETIC DEMO PANEL (fictional)" if ctx.is_synthetic else "user-entered validated panel"
    return (
        f"Verified Application Context ({source_tag}): "
        f"PhenoAge = {ctx.phenoage_years:.1f} years, "
        f"Chronological Age = {ctx.chronological_age_years} years, "
        f"Age Difference = {ctx.age_delta_years} years.",
        True,
    )


def validate_coach_reply(reply: str) -> tuple[Literal["passed", "flagged"], list[str]]:
    notes: list[str] = []
    for pattern, reason in _DISALLOWED_CLAIM_PATTERNS:
        if pattern.search(reply):
            notes.append(reason)
    if notes:
        return "flagged", notes
    return "passed", []


def _choose_provider_order(requested: str, cfg: Settings) -> list[str]:
    gemini_ok = bool(cfg.gemini_api_key.strip())
    groq_ok = bool(cfg.groq_api_key.strip())

    if requested == "gemini":
        return ["gemini"] if gemini_ok else []
    if requested == "groq":
        return ["groq"] if groq_ok else []

    preferred = cfg.agewell_ai_provider.lower()
    order = ["gemini", "groq"] if preferred != "groq" else ["groq", "gemini"]
    return [p for p in order if (p == "gemini" and gemini_ok) or (p == "groq" and groq_ok)]


async def _call_gemini(
    api_key: str,
    context_block: str,
    request: CoachChatRequest,
) -> str:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
    contents: list[dict[str, object]] = []
    for msg in request.history[-10:]:
        role = "model" if msg.role == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": msg.content}]})
    contents.append({"role": "user", "parts": [{"text": request.message}]})

    payload = {
        "system_instruction": {"parts": [{"text": f"{_SYSTEM_PROMPT}\n\n{context_block}"}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.4, "maxOutputTokens": 700},
    }

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(url, params={"key": api_key}, json=payload)

    if response.status_code != 200:
        raise CoachServiceError(
            f"Gemini API returned status {response.status_code}. Please verify GEMINI_API_KEY and quota limits.",
            status_code=502,
        )
    data = response.json()
    try:
        text = data["candidates"][0]["content"]["parts"][0]["text"]
    except (KeyError, IndexError, TypeError) as exc:
        raise CoachServiceError("Unexpected response format from Gemini API.", status_code=502) from exc
    return str(text).strip()


async def _call_groq(
    api_key: str,
    context_block: str,
    request: CoachChatRequest,
) -> str:
    url = "https://api.groq.com/openai/v1/chat/completions"
    messages: list[dict[str, str]] = [
        {"role": "system", "content": f"{_SYSTEM_PROMPT}\n\n{context_block}"}
    ]
    for msg in request.history[-10:]:
        messages.append({"role": msg.role, "content": msg.content})
    messages.append({"role": "user", "content": request.message})

    payload = {
        "model": GROQ_MODEL,
        "messages": messages,
        "temperature": 0.4,
        "max_tokens": 700,
    }

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(
            url,
            headers={"Authorization": f"Bearer {api_key}"},
            json=payload,
        )

    if response.status_code != 200:
        raise CoachServiceError(
            f"Groq API returned status {response.status_code}. Please verify GROQ_API_KEY and rate limits.",
            status_code=502,
        )
    data = response.json()
    try:
        text = data["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError) as exc:
        raise CoachServiceError("Unexpected response format from Groq API.", status_code=502) from exc
    return str(text).strip()


async def chat_with_coach(
    request: CoachChatRequest,
    settings: Settings | None = None,
) -> CoachChatResponse:
    if not request.user_consented:
        raise CoachServiceError(
            "Explicit consent is required before sending your prompt to an external AI provider.",
            status_code=400,
        )

    cfg = settings or get_settings()
    candidates = _choose_provider_order(request.provider, cfg)
    if not candidates:
        raise CoachServiceError(
            "No AI provider key is configured on the backend. Add GEMINI_API_KEY and/or GROQ_API_KEY to d:\\Projects\\AGEWELL\\.env and restart the backend server.",
            status_code=503,
        )

    context_block, grounded = _build_context_block(request.verified_context)
    last_error: CoachServiceError | None = None

    for provider in candidates:
        try:
            if provider == "gemini":
                reply = await _call_gemini(cfg.gemini_api_key.strip(), context_block, request)
                model = GEMINI_MODEL
            else:
                reply = await _call_groq(cfg.groq_api_key.strip(), context_block, request)
                model = GROQ_MODEL

            status, notes = validate_coach_reply(reply)
            return CoachChatResponse(
                reply=reply,
                provider_used=provider,
                model=model,
                validation_status=status,
                validation_notes=notes,
                grounded_with_verified_data=grounded,
            )
        except CoachServiceError as exc:
            last_error = exc
            continue

    assert last_error is not None
    raise last_error
