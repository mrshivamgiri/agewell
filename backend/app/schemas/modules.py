"""Pydantic schemas for Lifestyle, Fitness, Social Insights, and AI Coach."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


# --- Lifestyle Simulator ---
class LifestyleParamsSchema(BaseModel):
    sleep_hours: float = Field(default=7.5, ge=3.0, le=12.0)
    caffeine_mg: float = Field(default=160.0, ge=0.0, le=1000.0)
    caffeine_hour: float = Field(default=9.5, ge=0.0, le=24.0)
    bedtime_hour: float = Field(default=23.0, ge=0.0, le=30.0)
    caffeine_half_life_hours: float = Field(default=5.5, ge=2.0, le=12.0)
    weekly_moderate_minutes: float = Field(default=150.0, ge=0.0, le=1500.0)
    weekly_vigorous_minutes: float = Field(default=0.0, ge=0.0, le=1000.0)
    meal_carbs_g: float = Field(default=55.0, ge=0.0, le=200.0)
    glycemic_factor: float = Field(default=1.0, ge=0.5, le=1.5)
    post_meal_walk_minutes: float = Field(default=15.0, ge=0.0, le=90.0)


class LifestyleSimulateRequest(BaseModel):
    baseline: LifestyleParamsSchema = Field(default_factory=LifestyleParamsSchema)
    comparison: LifestyleParamsSchema | None = None


class LifestyleSimulateResponse(BaseModel):
    baseline: dict[str, Any]
    comparison: dict[str, Any] | None = None
    notice: str = (
        "Educational mathematical models for scenario exploration only — not "
        "predictions of an individual's actual health outcomes."
    )


# --- Fitness Insights ---
class FitnessEstimateRequest(BaseModel):
    activity_date: str | None = None
    activity_type: str = Field(..., min_length=1)
    duration_minutes: float = Field(..., gt=0, le=720)
    intensity: Literal["light", "moderate", "vigorous"] = "moderate"
    body_weight_kg: float | None = Field(default=None, ge=25, le=300)
    avg_heart_rate_bpm: float | None = Field(default=None, ge=35, le=230)
    chronological_age_years: float | None = Field(default=None, ge=18, le=120)
    notes: str | None = Field(default=None, max_length=240)
    save_log: bool = True
    is_synthetic: bool = False


class FitnessLogSchema(BaseModel):
    id: str
    activity_date: str
    activity_type: str
    duration_minutes: float
    intensity: str
    body_weight_kg: float | None
    avg_heart_rate_bpm: float | None
    effective_met: float
    estimated_kcal: float | None
    heart_rate_zone: str | None
    notes: str | None
    is_synthetic: bool
    created_at: str


class FitnessEstimateResponse(BaseModel):
    activity_type: str
    duration_minutes: float
    intensity: str
    effective_met: float
    estimated_kcal: float | None
    heart_rate_zone: str | None
    assumptions: list[str]
    saved_log: FitnessLogSchema | None = None


# --- Social Insights (Metadata only) ---
class SocialMetadataDaySchema(BaseModel):
    date: str = Field(..., min_length=4, max_length=32)
    outgoing_count: int = Field(..., ge=0, le=10000)
    incoming_count: int = Field(..., ge=0, le=10000)
    avg_response_minutes: float | None = Field(default=None, ge=0, le=10080)


class SocialAnalyzeRequest(BaseModel):
    days: list[SocialMetadataDaySchema] = Field(..., min_length=1, max_length=90)
    is_synthetic: bool = False


class SocialAnalyzeResponse(BaseModel):
    days_analyzed: int
    total_interactions: int
    total_outgoing: int
    total_incoming: int
    avg_daily_interactions: float
    daily_variability_sd: float
    incoming_to_outgoing_ratio: float | None
    avg_response_minutes: float | None
    timeline: list[dict[str, Any]]
    limitations: list[str]
    is_synthetic: bool = False


# --- AI Coach ---
class CoachMessageSchema(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=4000)


class VerifiedContextSchema(BaseModel):
    phenoage_years: float | None = None
    chronological_age_years: float | None = None
    age_delta_years: float | None = None
    is_synthetic: bool | None = None


class CoachChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    provider: Literal["auto", "gemini", "groq"] = "auto"
    user_consented: bool = False
    history: list[CoachMessageSchema] = Field(default_factory=list, max_length=16)
    verified_context: VerifiedContextSchema | None = None


class CoachProviderStatus(BaseModel):
    id: Literal["gemini", "groq"]
    name: str
    configured: bool
    model: str


class CoachStatusResponse(BaseModel):
    default_provider: str
    any_configured: bool
    providers: list[CoachProviderStatus]
    privacy_note: str


class CoachChatResponse(BaseModel):
    reply: str
    provider_used: str
    model: str
    validation_status: Literal["passed", "flagged"]
    validation_notes: list[str]
    grounded_with_verified_data: bool
