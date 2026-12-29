"""Canonical biomarker specifications, unit conversions, and validation rules.

References:
    Levine et al. (2018). "An epigenetic biomarker of aging for lifespan and
    healthspan." Aging (Albany NY), 10(4), 573-591.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Callable, Literal

RangeStatus = Literal["low", "within_reference", "high"]
BiomarkerKey = Literal[
    "albumin",
    "creatinine",
    "glucose",
    "crp",
    "lymphocyte_percent",
    "mcv",
    "rdw",
    "alp",
    "wbc",
]


@dataclass(frozen=True)
class UnitConversion:
    """Conversion definition from a supported input unit to the model unit."""

    label: str
    to_model: Callable[[float], float]
    description: str


@dataclass(frozen=True)
class BiomarkerSpec:
    """Complete scientific specification for one PhenoAge biomarker."""

    key: BiomarkerKey
    name: str
    short_name: str
    category: str
    model_unit: str
    units: dict[str, UnitConversion]
    hard_min: float
    hard_max: float
    allow_zero: bool
    ref_low: float
    ref_high: float
    coefficient: float
    log_transform: bool = False
    note: str = ""


# Exact conversion factors used in clinical chemistry:
# - Albumin:    1 g/dL = 10 g/L
# - Creatinine: 1 mg/dL = 88.42 umol/L
# - Glucose:    1 mmol/L = 18.0182 mg/dL  ->  mg/dL / 18.0182
# - CRP:        1 mg/dL = 10 mg/L         ->  mg/L / 10
BIOMARKER_SPECS: dict[BiomarkerKey, BiomarkerSpec] = {
    "albumin": BiomarkerSpec(
        key="albumin",
        name="Albumin",
        short_name="Albumin",
        category="Protein",
        model_unit="g/L",
        units={
            "g/L": UnitConversion("g/L", lambda v: v, "Standard model unit"),
            "g/dL": UnitConversion("g/dL", lambda v: v * 10.0, "Multiply by 10"),
        },
        hard_min=10.0,
        hard_max=70.0,
        allow_zero=False,
        ref_low=35.0,
        ref_high=50.0,
        coefficient=-0.0336,
        note="Serum albumin; lower levels are associated with higher risk in the model.",
    ),
    "creatinine": BiomarkerSpec(
        key="creatinine",
        name="Creatinine",
        short_name="Creatinine",
        category="Renal",
        model_unit="umol/L",
        units={
            "umol/L": UnitConversion("µmol/L", lambda v: v, "Standard model unit"),
            "mg/dL": UnitConversion("mg/dL", lambda v: v * 88.42, "Multiply by 88.42"),
        },
        hard_min=10.0,
        hard_max=1800.0,
        allow_zero=False,
        ref_low=53.0,
        ref_high=115.0,
        coefficient=0.0095,
        note="Serum creatinine reflecting renal clearance and muscle mass.",
    ),
    "glucose": BiomarkerSpec(
        key="glucose",
        name="Glucose (Fasting)",
        short_name="Glucose",
        category="Metabolic",
        model_unit="mmol/L",
        units={
            "mmol/L": UnitConversion("mmol/L", lambda v: v, "Standard model unit"),
            "mg/dL": UnitConversion("mg/dL", lambda v: v / 18.0182, "Divide by 18.0182"),
        },
        hard_min=1.0,
        hard_max=55.0,
        allow_zero=False,
        ref_low=3.9,
        ref_high=5.5,
        coefficient=0.1953,
        note="Fasting serum glucose; non-fasting samples can shift PhenoAge upward.",
    ),
    "crp": BiomarkerSpec(
        key="crp",
        name="C-Reactive Protein (CRP)",
        short_name="CRP",
        category="Inflammation",
        model_unit="mg/dL",
        units={
            "mg/dL": UnitConversion("mg/dL", lambda v: v, "Standard model unit"),
            "mg/L": UnitConversion("mg/L", lambda v: v / 10.0, "Divide by 10"),
        },
        hard_min=0.001,
        hard_max=50.0,
        allow_zero=False,
        ref_low=0.0,
        ref_high=0.3,
        coefficient=0.0954,
        log_transform=True,
        note="Transformed via natural logarithm ln(CRP in mg/dL); must be strictly > 0.",
    ),
    "lymphocyte_percent": BiomarkerSpec(
        key="lymphocyte_percent",
        name="Lymphocyte Percent",
        short_name="Lymphocytes",
        category="Immune",
        model_unit="%",
        units={
            "%": UnitConversion("%", lambda v: v, "Standard model unit"),
        },
        hard_min=0.5,
        hard_max=95.0,
        allow_zero=False,
        ref_low=20.0,
        ref_high=40.0,
        coefficient=-0.0120,
        note="Relative percentage of lymphocytes from a CBC differential.",
    ),
    "mcv": BiomarkerSpec(
        key="mcv",
        name="Mean Cell Volume (MCV)",
        short_name="MCV",
        category="Hematology",
        model_unit="fL",
        units={
            "fL": UnitConversion("fL", lambda v: v, "Standard model unit"),
        },
        hard_min=50.0,
        hard_max=150.0,
        allow_zero=False,
        ref_low=80.0,
        ref_high=100.0,
        coefficient=0.0268,
        note="Average volume of red blood cells.",
    ),
    "rdw": BiomarkerSpec(
        key="rdw",
        name="Red Cell Distribution Width (RDW)",
        short_name="RDW",
        category="Hematology",
        model_unit="%",
        units={
            "%": UnitConversion("%", lambda v: v, "Standard model unit"),
        },
        hard_min=8.0,
        hard_max=35.0,
        allow_zero=False,
        ref_low=11.5,
        ref_high=14.5,
        coefficient=0.3306,
        note="RDW-CV percentage reflecting red blood cell size variation.",
    ),
    "alp": BiomarkerSpec(
        key="alp",
        name="Alkaline Phosphatase (ALP)",
        short_name="ALP",
        category="Hepatic",
        model_unit="U/L",
        units={
            "U/L": UnitConversion("U/L", lambda v: v, "Standard model unit"),
        },
        hard_min=10.0,
        hard_max=1500.0,
        allow_zero=False,
        ref_low=44.0,
        ref_high=147.0,
        coefficient=0.00188,
        note="Serum alkaline phosphatase enzyme activity.",
    ),
    "wbc": BiomarkerSpec(
        key="wbc",
        name="White Blood Cell Count (WBC)",
        short_name="WBC",
        category="Immune",
        model_unit="1000 cells/uL",
        units={
            "1000 cells/uL": UnitConversion(
                "10³ cells/µL", lambda v: v, "Standard model unit (same as 10⁹/L)"
            ),
            "10^9/L": UnitConversion(
                "10⁹/L", lambda v: v, "SI equivalent (1:1 with 10³ cells/µL)"
            ),
        },
        hard_min=0.5,
        hard_max=100.0,
        allow_zero=False,
        ref_low=4.5,
        ref_high=11.0,
        coefficient=0.0554,
        note="Total leukocyte count.",
    ),
}

ORDERED_BIOMARKER_KEYS: tuple[BiomarkerKey, ...] = (
    "albumin",
    "creatinine",
    "glucose",
    "crp",
    "lymphocyte_percent",
    "mcv",
    "rdw",
    "alp",
    "wbc",
)

CHRONO_AGE_MIN = 18.0
CHRONO_AGE_MAX = 120.0
CHRONO_AGE_COEFFICIENT = 0.0804


@dataclass(frozen=True)
class ValidationIssue:
    """Structured error or warning generated during input validation."""

    field: str
    code: str
    message: str


class BiomarkerValidationError(ValueError):
    """Raised when one or more required inputs are missing or invalid."""

    def __init__(self, issues: list[ValidationIssue]) -> None:
        self.issues = issues
        summary = "; ".join(f"{issue.field}: {issue.message}" for issue in issues)
        super().__init__(f"PhenoAge input validation failed: {summary}")


def validate_finite_number(value: float, field: str) -> list[ValidationIssue]:
    """Ensure a numeric input is finite and not boolean."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return [ValidationIssue(field=field, code="invalid_type", message="Must be a valid number.")]
    if not math.isfinite(float(value)):
        return [ValidationIssue(field=field, code="non_finite", message="Must be a finite number.")]
    return []


def classify_reference_range(value_model_unit: float, spec: BiomarkerSpec) -> RangeStatus:
    """Classify a converted biomarker value against adult typical reference ranges."""
    if value_model_unit < spec.ref_low:
        return "low"
    if value_model_unit > spec.ref_high:
        return "high"
    return "within_reference"


def convert_and_validate_biomarker(
    spec: BiomarkerSpec,
    value: float,
    unit: str,
) -> tuple[float, list[ValidationIssue], list[ValidationIssue]]:
    """Convert a biomarker value to its model unit and return (value, errors, warnings)."""
    errors: list[ValidationIssue] = []
    warnings: list[ValidationIssue] = []

    type_issues = validate_finite_number(value, spec.key)
    if type_issues:
        return 0.0, type_issues, warnings

    if unit not in spec.units:
        allowed = ", ".join(spec.units.keys())
        errors.append(
            ValidationIssue(
                field=spec.key,
                code="unsupported_unit",
                message=f"Unsupported unit '{unit}'. Supported units: {allowed}.",
            )
        )
        return 0.0, errors, warnings

    numeric = float(value)
    if spec.log_transform and numeric <= 0:
        errors.append(
            ValidationIssue(
                field=spec.key,
                code="must_be_positive",
                message=f"{spec.name} must be strictly greater than 0 because PhenoAge uses ln({spec.short_name}).",
            )
        )
        return 0.0, errors, warnings

    model_value = spec.units[unit].to_model(numeric)
    if model_value < spec.hard_min or model_value > spec.hard_max:
        errors.append(
            ValidationIssue(
                field=spec.key,
                code="out_of_plausible_range",
                message=(
                    f"{spec.name} ({model_value:.4g} {spec.model_unit}) is outside the "
                    f"plausible input range ({spec.hard_min}–{spec.hard_max} {spec.model_unit}). "
                    "Please verify both the value and unit."
                ),
            )
        )
        return model_value, errors, warnings

    status = classify_reference_range(model_value, spec)
    if status == "low":
        warnings.append(
            ValidationIssue(
                field=spec.key,
                code="below_reference_range",
                message=(
                    f"{spec.name} ({model_value:.3g} {spec.model_unit}) is below the typical "
                    f"adult reference range ({spec.ref_low}–{spec.ref_high} {spec.model_unit})."
                ),
            )
        )
    elif status == "high":
        warnings.append(
            ValidationIssue(
                field=spec.key,
                code="above_reference_range",
                message=(
                    f"{spec.name} ({model_value:.3g} {spec.model_unit}) is above the typical "
                    f"adult reference range ({spec.ref_low}–{spec.ref_high} {spec.model_unit})."
                ),
            )
        )

    return model_value, errors, warnings
