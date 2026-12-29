"""Pydantic schemas for PhenoAge metadata, requests, and transparent responses."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class BiomarkerUnitOption(BaseModel):
    unit: str
    label: str
    description: str


class BiomarkerSpecSchema(BaseModel):
    key: str
    name: str
    short_name: str
    category: str
    model_unit: str
    supported_units: list[BiomarkerUnitOption]
    hard_min: float
    hard_max: float
    ref_low: float
    ref_high: float
    coefficient: float
    log_transform: bool
    note: str


class PhenoAgeMetadataResponse(BaseModel):
    model_name: str
    citation: str
    intercept: float
    chronological_age_coefficient: float
    chronological_age_min: float
    chronological_age_max: float
    gompertz_gamma: float
    horizon_months: float
    phenoage_offset: float
    phenoage_scale: float
    phenoage_denominator: float
    limitations: list[str]
    biomarkers: list[BiomarkerSpecSchema]


class BiomarkerInputSchema(BaseModel):
    value: float = Field(..., description="Measured numeric value.")
    unit: str = Field(..., min_length=1, description="Unit matching supported options.")


class PhenoAgeCalculateRequest(BaseModel):
    chronological_age_years: float | None = Field(
        default=None,
        description="Adult chronological age in years (18–120).",
    )
    biomarkers: dict[str, BiomarkerInputSchema | None] = Field(
        default_factory=dict,
        description="Dictionary mapping all 9 required PhenoAge biomarker keys.",
    )


class ValidationIssueSchema(BaseModel):
    field: str
    code: str
    message: str


class TermContributionSchema(BaseModel):
    key: str
    name: str
    short_name: str
    category: str
    input_value: float
    input_unit: str
    model_value: float
    model_unit: str
    transformed_value: float
    transform_label: str
    coefficient: float
    contribution: float
    ref_low: float | None
    ref_high: float | None
    range_status: Literal["low", "within_reference", "high", "not_applicable"]


class PhenoAgeCalculateResponse(BaseModel):
    phenoage_years: float
    chronological_age_years: float
    age_delta_years: float
    mortality_score_10yr: float
    linear_predictor_xb: float
    intercept: float
    contributions: list[TermContributionSchema]
    warnings: list[ValidationIssueSchema]
    model_name: str
    citation: str
    gompertz_gamma: float
    horizon_months: float
    limitations: list[str]


class SyntheticDemoPanelResponse(BaseModel):
    label: str
    is_synthetic: bool = True
    disclaimer: str
    chronological_age_years: float
    biomarkers: dict[str, BiomarkerInputSchema]
