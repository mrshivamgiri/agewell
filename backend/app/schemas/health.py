"""Health and readiness response schemas."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


ModuleStatus = Literal["ready", "planned"]


class ModuleAvailability(BaseModel):
    """Readiness state for a single AGEWELL application module."""

    id: str
    name: str
    phase: int
    status: ModuleStatus
    endpoint_prefix: str | None = None


class HealthResponse(BaseModel):
    """Response payload for GET /api/health."""

    status: Literal["ok", "degraded"] = "ok"
    service: str = "AGEWELL API"
    version: str
    environment: str
    phase: int = Field(default=5, description="Current implementation phase.")
    timestamp: datetime
    scientific_engine_available: bool
    scientific_engine_version: str | None = None
    ai_provider_configured: bool = False
    modules: list[ModuleAvailability]
