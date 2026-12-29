"""Service adapter connecting FastAPI routes to agewell_engine.phenoage."""

from __future__ import annotations

import json
from pathlib import Path

from agewell_engine.phenoage import (
    GOMPERTZ_GAMMA,
    HORIZON_MONTHS,
    INTERCEPT,
    MODEL_LIMITATIONS,
    PHENOAGE_DENOMINATOR,
    PHENOAGE_OFFSET,
    PHENOAGE_SCALE,
    BiomarkerMeasurement,
    calculate_phenoage,
)
from agewell_engine.validation import (
    BIOMARKER_SPECS,
    CHRONO_AGE_COEFFICIENT,
    CHRONO_AGE_MAX,
    CHRONO_AGE_MIN,
    ORDERED_BIOMARKER_KEYS,
)

from app.schemas.phenoage import (
    BiomarkerSpecSchema,
    BiomarkerUnitOption,
    PhenoAgeCalculateRequest,
    PhenoAgeCalculateResponse,
    PhenoAgeMetadataResponse,
    SyntheticDemoPanelResponse,
    TermContributionSchema,
    ValidationIssueSchema,
)

_SAMPLE_DATA_PATH = (
    Path(__file__).resolve().parents[3] / "sample-data" / "synthetic_phenoage_panel.json"
)


def get_phenoage_metadata() -> PhenoAgeMetadataResponse:
    """Return canonical biomarker specs, units, and published formula constants."""
    biomarkers: list[BiomarkerSpecSchema] = []
    for key in ORDERED_BIOMARKER_KEYS:
        spec = BIOMARKER_SPECS[key]
        biomarkers.append(
            BiomarkerSpecSchema(
                key=spec.key,
                name=spec.name,
                short_name=spec.short_name,
                category=spec.category,
                model_unit=spec.model_unit,
                supported_units=[
                    BiomarkerUnitOption(
                        unit=unit_key,
                        label=conv.label,
                        description=conv.description,
                    )
                    for unit_key, conv in spec.units.items()
                ],
                hard_min=spec.hard_min,
                hard_max=spec.hard_max,
                ref_low=spec.ref_low,
                ref_high=spec.ref_high,
                coefficient=spec.coefficient,
                log_transform=spec.log_transform,
                note=spec.note,
            )
        )

    return PhenoAgeMetadataResponse(
        model_name="PhenoAge (Levine et al., 2018)",
        citation="Levine ME et al., Aging (Albany NY). 2018;10(4):573-591. doi:10.18632/aging.101414",
        intercept=INTERCEPT,
        chronological_age_coefficient=CHRONO_AGE_COEFFICIENT,
        chronological_age_min=CHRONO_AGE_MIN,
        chronological_age_max=CHRONO_AGE_MAX,
        gompertz_gamma=GOMPERTZ_GAMMA,
        horizon_months=HORIZON_MONTHS,
        phenoage_offset=PHENOAGE_OFFSET,
        phenoage_scale=PHENOAGE_SCALE,
        phenoage_denominator=PHENOAGE_DENOMINATOR,
        limitations=list(MODEL_LIMITATIONS),
        biomarkers=biomarkers,
    )


def compute_phenoage(request: PhenoAgeCalculateRequest) -> PhenoAgeCalculateResponse:
    """Run strict validation + PhenoAge calculation in the decoupled engine."""
    measurements: dict[str, BiomarkerMeasurement | None] = {
        key: (
            BiomarkerMeasurement(value=item.value, unit=item.unit)
            if item is not None
            else None
        )
        for key, item in request.biomarkers.items()
    }

    result = calculate_phenoage(
        chronological_age_years=request.chronological_age_years,
        biomarkers=measurements,
    )

    return PhenoAgeCalculateResponse(
        phenoage_years=result.phenoage_years,
        chronological_age_years=result.chronological_age_years,
        age_delta_years=result.age_delta_years,
        mortality_score_10yr=result.mortality_score_10yr,
        linear_predictor_xb=result.linear_predictor_xb,
        intercept=result.intercept,
        contributions=[
            TermContributionSchema(
                key=term.key,
                name=term.name,
                short_name=term.short_name,
                category=term.category,
                input_value=term.input_value,
                input_unit=term.input_unit,
                model_value=term.model_value,
                model_unit=term.model_unit,
                transformed_value=term.transformed_value,
                transform_label=term.transform_label,
                coefficient=term.coefficient,
                contribution=term.contribution,
                ref_low=term.ref_low,
                ref_high=term.ref_high,
                range_status=term.range_status,
            )
            for term in result.contributions
        ],
        warnings=[
            ValidationIssueSchema(
                field=issue.field,
                code=issue.code,
                message=issue.message,
            )
            for issue in result.warnings
        ],
        model_name=result.model_name,
        citation=result.citation,
        gompertz_gamma=result.gompertz_gamma,
        horizon_months=result.horizon_months,
        limitations=list(result.limitations),
    )


def get_synthetic_demo_panel() -> SyntheticDemoPanelResponse:
    """Load the clearly labelled fictional synthetic demo panel from sample-data/."""
    raw = json.loads(_SAMPLE_DATA_PATH.read_text(encoding="utf-8"))
    return SyntheticDemoPanelResponse.model_validate(raw)
