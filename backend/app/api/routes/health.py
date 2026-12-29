"""Health and system readiness endpoints."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.schemas.health import HealthResponse, ModuleAvailability

router = APIRouter(tags=["System"])


def _probe_scientific_engine() -> tuple[bool, str | None]:
    """Check whether the decoupled agewell_engine package is importable."""
    try:
        import agewell_engine  # type: ignore[import-not-found]

        return True, getattr(agewell_engine, "__version__", "0.1.0")
    except ImportError:
        return False, None


@router.get("/health", response_model=HealthResponse, summary="Service Health Check")
def get_health(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Return service status, environment metadata, and module readiness."""
    engine_ok, engine_version = _probe_scientific_engine()
    ai_configured = bool(settings.gemini_api_key.strip() or settings.groq_api_key.strip())

    modules = [
        ModuleAvailability(
            id="system",
            name="Core API & Health",
            phase=1,
            status="ready",
            endpoint_prefix="/api/health",
        ),
        ModuleAvailability(
            id="biological_age",
            name="Biological Age (PhenoAge)",
            phase=2,
            status="ready",
            endpoint_prefix="/api/phenoage",
        ),
        ModuleAvailability(
            id="lab_reports",
            name="Lab Report Analyzer",
            phase=3,
            status="ready",
            endpoint_prefix="/api/labs",
        ),
        ModuleAvailability(
            id="fitness",
            name="Fitness Insights",
            phase=4,
            status="ready",
            endpoint_prefix="/api/fitness",
        ),
        ModuleAvailability(
            id="lifestyle",
            name="Lifestyle Simulator",
            phase=4,
            status="ready",
            endpoint_prefix="/api/lifestyle",
        ),
        ModuleAvailability(
            id="social",
            name="Social Insights",
            phase=5,
            status="ready",
            endpoint_prefix="/api/social",
        ),
        ModuleAvailability(
            id="ai_coach",
            name="AI Health Coach",
            phase=5,
            status="ready",
            endpoint_prefix="/api/coach",
        ),
        ModuleAvailability(
            id="privacy",
            name="Privacy & Data Control",
            phase=3,
            status="ready",
            endpoint_prefix="/api/user/data",
        ),
    ]

    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.agewell_env,
        phase=5,
        timestamp=datetime.now(timezone.utc),
        scientific_engine_available=engine_ok,
        scientific_engine_version=engine_version,
        ai_provider_configured=ai_configured,
        modules=modules,
    )
