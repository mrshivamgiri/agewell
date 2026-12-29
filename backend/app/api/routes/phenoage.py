"""PhenoAge REST API routes."""

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from agewell_engine.validation import BiomarkerValidationError

from app.schemas.phenoage import (
    PhenoAgeCalculateRequest,
    PhenoAgeCalculateResponse,
    PhenoAgeMetadataResponse,
    SyntheticDemoPanelResponse,
)
from app.services.phenoage_service import (
    compute_phenoage,
    get_phenoage_metadata,
    get_synthetic_demo_panel,
)

router = APIRouter(prefix="/phenoage", tags=["Biological Age (PhenoAge)"])


@router.get(
    "/metadata",
    response_model=PhenoAgeMetadataResponse,
    summary="Get PhenoAge model metadata and biomarker specs",
)
def phenoage_metadata() -> PhenoAgeMetadataResponse:
    """Return canonical units, bounds, reference ranges, and formula coefficients."""
    return get_phenoage_metadata()


@router.get(
    "/demo",
    response_model=SyntheticDemoPanelResponse,
    summary="Get clearly labelled synthetic demo biomarker panel",
)
def phenoage_demo() -> SyntheticDemoPanelResponse:
    """Return fictional synthetic biomarker values for UI demonstration."""
    return get_synthetic_demo_panel()


@router.post(
    "/calculate",
    response_model=PhenoAgeCalculateResponse,
    summary="Calculate Levine (2018) PhenoAge from validated biomarkers",
)
def phenoage_calculate(payload: PhenoAgeCalculateRequest):
    """Validate all 9 biomarkers + chronological age and return transparent results."""
    try:
        return compute_phenoage(payload)
    except BiomarkerValidationError as exc:
        return JSONResponse(
            status_code=422,
            content={
                "error": "validation_failed",
                "detail": str(exc),
                "issues": [
                    {"field": i.field, "code": i.code, "message": i.message}
                    for i in exc.issues
                ],
            },
        )
