"""Documented PhenoAge biological age calculation (Levine et al., 2018).

Reference:
    Levine ME, Lu AT, Quach A, et al. "An epigenetic biomarker of aging for
    lifespan and healthspan." Aging (Albany NY). 2018;10(4):573-591.
    doi:10.18632/aging.101414

Numerical stability note:
    Direct evaluation of ``ln(1 - (1 - exp(-H)))`` loses precision when the
    cumulative hazard ``H`` is large (mortality score close to 1.0). Because
    ``1 - mortality_score == exp(-H)``, we compute ``ln(1 - mortality_score)``
    analytically as ``-H`` while reporting ``mortality_score = -expm1(-H)``.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Mapping

from agewell_engine.validation.biomarkers import (
    BIOMARKER_SPECS,
    CHRONO_AGE_COEFFICIENT,
    CHRONO_AGE_MAX,
    CHRONO_AGE_MIN,
    ORDERED_BIOMARKER_KEYS,
    BiomarkerKey,
    BiomarkerValidationError,
    RangeStatus,
    ValidationIssue,
    classify_reference_range,
    convert_and_validate_biomarker,
    validate_finite_number,
)

# Published Levine et al. (2018) PhenoAge regression & Gompertz parameters
INTERCEPT = -19.9067
GOMPERTZ_GAMMA = 0.0076927
HORIZON_MONTHS = 120.0
PHENOAGE_OFFSET = 141.50225
PHENOAGE_SCALE = 0.00553
PHENOAGE_DENOMINATOR = 0.090165

# Precomputed cumulative baseline factor: (exp(120 * gamma) - 1) / gamma
_GOMPERTZ_CUM_FACTOR = math.expm1(HORIZON_MONTHS * GOMPERTZ_GAMMA) / GOMPERTZ_GAMMA


@dataclass(frozen=True)
class BiomarkerMeasurement:
    """Single biomarker reading supplied with its unit."""

    value: float
    unit: str


@dataclass(frozen=True)
class TermContribution:
    """Transparent breakdown of one term inside the PhenoAge linear predictor."""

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
    range_status: RangeStatus | "not_applicable"


@dataclass(frozen=True)
class PhenoAgeResult:
    """Complete, transparent output of a validated PhenoAge calculation."""

    phenoage_years: float
    chronological_age_years: float
    age_delta_years: float
    mortality_score_10yr: float
    linear_predictor_xb: float
    intercept: float
    contributions: tuple[TermContribution, ...]
    warnings: tuple[ValidationIssue, ...]
    model_name: str
    citation: str
    gompertz_gamma: float
    horizon_months: float
    limitations: tuple[str, ...]


MODEL_LIMITATIONS: tuple[str, ...] = (
    "PhenoAge is a population-derived statistical estimate, not a medical diagnosis.",
    "It reflects short-to-medium-term biomarker patterns at a single blood draw; acute illness, recent exercise, or non-fasting labs can temporarily elevate the estimate.",
    "The original cohort was trained on U.S. NHANES III adult data (1988–1994) and may generalize imperfectly across ancestries, age extremes, or clinical conditions.",
    "Individual blood markers outside typical reference ranges should be interpreted with a qualified healthcare professional.",
)


def calculate_phenoage(
    chronological_age_years: float | None,
    biomarkers: Mapping[BiomarkerKey | str, BiomarkerMeasurement | None],
) -> PhenoAgeResult:
    """Calculate Levine (2018) PhenoAge strictly from validated inputs.

    Raises:
        BiomarkerValidationError: If chronological age or any of the 9 required
            biomarkers is missing, non-finite, has an unsupported unit, or falls
            outside physiologically plausible bounds.
    """
    errors: list[ValidationIssue] = []
    warnings: list[ValidationIssue] = []

    # Validate chronological age strictly (no silent defaults).
    chrono_age = 0.0
    if chronological_age_years is None:
        errors.append(
            ValidationIssue(
                field="chronological_age_years",
                code="missing",
                message="Chronological age is required.",
            )
        )
    else:
        age_issues = validate_finite_number(chronological_age_years, "chronological_age_years")
        if age_issues:
            errors.extend(age_issues)
        else:
            chrono_age = float(chronological_age_years)
            if chrono_age < CHRONO_AGE_MIN or chrono_age > CHRONO_AGE_MAX:
                errors.append(
                    ValidationIssue(
                        field="chronological_age_years",
                        code="out_of_plausible_range",
                        message=(
                            f"Chronological age must be between {int(CHRONO_AGE_MIN)} and "
                            f"{int(CHRONO_AGE_MAX)} years for adult PhenoAge estimation."
                        ),
                    )
                )

    converted_values: dict[BiomarkerKey, tuple[BiomarkerMeasurement, float]] = {}

    # Validate every required biomarker; report ALL missing/invalid fields at once.
    for key in ORDERED_BIOMARKER_KEYS:
        spec = BIOMARKER_SPECS[key]
        measurement = biomarkers.get(key)
        if measurement is None:
            errors.append(
                ValidationIssue(
                    field=key,
                    code="missing",
                    message=f"{spec.name} is required.",
                )
            )
            continue

        model_val, field_errors, field_warnings = convert_and_validate_biomarker(
            spec=spec,
            value=measurement.value,
            unit=measurement.unit,
        )
        errors.extend(field_errors)
        warnings.extend(field_warnings)
        if not field_errors:
            converted_values[key] = (measurement, model_val)

    if errors:
        raise BiomarkerValidationError(errors)

    # Assemble linear predictor xb and per-term contributions.
    xb = INTERCEPT
    contributions: list[TermContribution] = []

    for key in ORDERED_BIOMARKER_KEYS:
        spec = BIOMARKER_SPECS[key]
        measurement, model_val = converted_values[key]

        if spec.log_transform:
            transformed = math.log(model_val)
            transform_label = f"ln({model_val:.4g})"
        else:
            transformed = model_val
            transform_label = "linear"

        contribution = spec.coefficient * transformed
        xb += contribution

        contributions.append(
            TermContribution(
                key=key,
                name=spec.name,
                short_name=spec.short_name,
                category=spec.category,
                input_value=float(measurement.value),
                input_unit=measurement.unit,
                model_value=model_val,
                model_unit=spec.model_unit,
                transformed_value=transformed,
                transform_label=transform_label,
                coefficient=spec.coefficient,
                contribution=contribution,
                ref_low=spec.ref_low,
                ref_high=spec.ref_high,
                range_status=classify_reference_range(model_val, spec),
            )
        )

    age_contribution = CHRONO_AGE_COEFFICIENT * chrono_age
    xb += age_contribution
    contributions.append(
        TermContribution(
            key="chronological_age_years",
            name="Chronological Age",
            short_name="Age",
            category="Demographic",
            input_value=chrono_age,
            input_unit="years",
            model_value=chrono_age,
            model_unit="years",
            transformed_value=chrono_age,
            transform_label="linear",
            coefficient=CHRONO_AGE_COEFFICIENT,
            contribution=age_contribution,
            ref_low=None,
            ref_high=None,
            range_status="not_applicable",
        )
    )

    # Numerically stable Gompertz 10-year mortality score & PhenoAge conversion.
    # Avoid overflow in exp(xb) when evaluating extreme synthetic inputs.
    log_cum_hazard = xb + math.log(_GOMPERTZ_CUM_FACTOR)
    if log_cum_hazard > 700.0:
        mortality_score = 1.0
    else:
        cum_hazard = math.exp(log_cum_hazard)
        mortality_score = -math.expm1(-cum_hazard)

    # Analytically: ln(-0.00553 * ln(1 - M)) == ln(0.00553) + log_cum_hazard
    # This avoids log(0) when mortality_score rounds to 1.0.
    phenoage = PHENOAGE_OFFSET + (math.log(PHENOAGE_SCALE) + log_cum_hazard) / PHENOAGE_DENOMINATOR

    return PhenoAgeResult(
        phenoage_years=round(phenoage, 2),
        chronological_age_years=round(chrono_age, 2),
        age_delta_years=round(phenoage - chrono_age, 2),
        mortality_score_10yr=round(mortality_score, 6),
        linear_predictor_xb=round(xb, 6),
        intercept=INTERCEPT,
        contributions=tuple(contributions),
        warnings=tuple(warnings),
        model_name="PhenoAge (Levine et al., 2018)",
        citation="Levine ME et al., Aging (Albany NY). 2018;10(4):573-591. doi:10.18632/aging.101414",
        gompertz_gamma=GOMPERTZ_GAMMA,
        horizon_months=HORIZON_MONTHS,
        limitations=MODEL_LIMITATIONS,
    )
