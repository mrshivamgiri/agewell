"""AGEWELL FastAPI application entry point."""

import sys
from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncIterator

# Ensure the sibling scientific-engine package is discoverable before route imports.
_ENGINE_DIR = Path(__file__).resolve().parents[2] / "scientific-engine"
if _ENGINE_DIR.is_dir() and str(_ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(_ENGINE_DIR))

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import api_router
from app.core.config import get_settings
from app.repositories.database import init_db


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Application startup/shutdown lifecycle hook."""
    init_db()
    yield


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    settings = get_settings()

    application = FastAPI(
        title=settings.app_name,
        description=(
            "AGEWELL — AI-Powered Health Intelligence Platform API. "
            "Phase 1 provides core service health and modular architecture scaffolding."
        ),
        version=settings.app_version,
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
        # Never leak internal stack traces to clients in responses.
        detail = str(exc) if settings.agewell_env == "development" else "Internal server error."
        return JSONResponse(status_code=500, content={"error": "internal_error", "detail": detail})

    @application.get("/", include_in_schema=False)
    def root() -> dict[str, str]:
        return {
            "service": settings.app_name,
            "version": settings.app_version,
            "health": "/api/health",
            "docs": "/docs",
        }

    application.include_router(api_router)
    return application


app = create_app()
