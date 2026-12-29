"""API route registration."""

from fastapi import APIRouter

from app.api.routes.coach import router as coach_router
from app.api.routes.fitness import router as fitness_router
from app.api.routes.health import router as health_router
from app.api.routes.labs import router as labs_router
from app.api.routes.lifestyle import router as lifestyle_router
from app.api.routes.phenoage import router as phenoage_router
from app.api.routes.social import router as social_router
from app.api.routes.user_data import router as user_data_router

api_router = APIRouter(prefix="/api")
api_router.include_router(health_router)
api_router.include_router(phenoage_router)
api_router.include_router(labs_router)
api_router.include_router(lifestyle_router)
api_router.include_router(fitness_router)
api_router.include_router(social_router)
api_router.include_router(coach_router)
api_router.include_router(user_data_router)
