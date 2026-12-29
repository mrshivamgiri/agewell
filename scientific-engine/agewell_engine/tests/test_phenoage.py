"""Unit tests for the pure-Python Levine (2018) PhenoAge engine."""

from __future__ import annotations

import math

import pytest

from agewell_engine.phenoage import (
    GOMPERTZ_GAMMA,
    HORIZON_MONTHS,
    INTERCEPT,
    PHENOAGE_DENOMINATOR,
    PHENOAGE_OFFSET,
    PHENOAGE_SCALE,
    BiomarkerMeasurement,
    calculate_phenoage,
)
from agewell_engine.validation import BiomarkerValidationError


def _baseline_model_units() -> dict[str, BiomarkerMeasurement]:
    return {
        "albumin": BiomarkerMeasurement(45.0, "g/L"),
        "creatinine": BiomarkerMeasurement(76.0, "umol/L"),
        "glucose": BiomarkerMeasurement(4.9, "mmol/L"),
        "crp": BiomarkerMeasurement(0.08, "mg/dL"),
        "lymphocyte_percent": BiomarkerMeasurement(32.0, "%"),
        "mcv": BiomarkerMeasurement(88.0, "fL"),
        "rdw": BiomarkerMeasurement(12.6, "%"),
        "alp": BiomarkerMeasurement(64.0, "U/L"),
        "wbc": BiomarkerMeasurement(5.8, "1000 cells/uL"),
    }


def _manual_phenoage(age: float, m: dict[str, BiomarkerMeasurement]) -> tuple[float, float, float]:
    """Independent naive reference formula matching Levine et al. (2018)."""
    xb = (
        INTERCEPT
        + (-0.0336) * m["albumin"].value
        + 0.0095 * m["creatinine"].value
        + 0.1953 * m["glucose"].value
        + 0.0954 * math.log(m["crp"].value)
        + (-0.0120) * m["lymphocyte_percent"].value
        + 0.0268 * m["mcv"].value
        + 0.3306 * m["rdw"].value
        + 0.00188 * m["alp"].value
        + 0.0554 * m["wbc"].value
        + 0.0804 * age
    )
    mort = 1.0 - math.exp(-math.exp(xb) * (math.exp(HORIZON_MONTHS * GOMPERTZ_GAMMA) - 1.0) / GOMPERTZ_GAMMA)
    pheno = PHENOAGE_OFFSET + math.log(-PHENOAGE_SCALE * math.log(1.0 - mort)) / PHENOAGE_DENOMINATOR
    return xb, mort, pheno


def test_matches_independent_levine_2018_formula() -> None:
    panel = _baseline_model_units()
    age = 40.0
    expected_xb, expected_mort, expected_pheno = _manual_phenoage(age, panel)

    result = calculate_phenoage(chronological_age_years=age, biomarkers=panel)

    assert result.linear_predictor_xb == pytest.approx(expected_xb, abs=1e-5)
    assert result.mortality_score_10yr == pytest.approx(expected_mort, abs=1e-5)
    assert result.phenoage_years == pytest.approx(expected_pheno, abs=0.02)
    assert result.age_delta_years == pytest.approx(result.phenoage_years - age, abs=0.01)
    assert len(result.contributions) == 10  # 9 biomarkers + chronological age
    assert result.warnings == ()


def test_term_contributions_sum_to_linear_predictor() -> None:
    result = calculate_phenoage(chronological_age_years=52.5, biomarkers=_baseline_model_units())
    reconstructed = result.intercept + sum(term.contribution for term in result.contributions)
    assert reconstructed == pytest.approx(result.linear_predictor_xb, abs=1e-5)


def test_unit_conversion_invariance() -> None:
    si_panel = _baseline_model_units()
    us_panel = {
        "albumin": BiomarkerMeasurement(4.5, "g/dL"),
        "creatinine": BiomarkerMeasurement(76.0 / 88.42, "mg/dL"),
        "glucose": BiomarkerMeasurement(4.9 * 18.0182, "mg/dL"),
        "crp": BiomarkerMeasurement(0.8, "mg/L"),
        "lymphocyte_percent": BiomarkerMeasurement(32.0, "%"),
        "mcv": BiomarkerMeasurement(88.0, "fL"),
        "rdw": BiomarkerMeasurement(12.6, "%"),
        "alp": BiomarkerMeasurement(64.0, "U/L"),
        "wbc": BiomarkerMeasurement(5.8, "10^9/L"),
    }

    si_result = calculate_phenoage(40.0, si_panel)
    us_result = calculate_phenoage(40.0, us_panel)

    assert us_result.phenoage_years == pytest.approx(si_result.phenoage_years, abs=0.01)
    assert us_result.linear_predictor_xb == pytest.approx(si_result.linear_predictor_xb, abs=1e-4)
    assert us_result.mortality_score_10yr == pytest.approx(si_result.mortality_score_10yr, abs=1e-5)


def test_directional_sensitivity() -> None:
    base = calculate_phenoage(45.0, _baseline_model_units())

    high_crp = _baseline_model_units()
    high_crp["crp"] = BiomarkerMeasurement(1.2, "mg/dL")
    assert calculate_phenoage(45.0, high_crp).phenoage_years > base.phenoage_years

    high_glucose = _baseline_model_units()
    high_glucose["glucose"] = BiomarkerMeasurement(8.0, "mmol/L")
    assert calculate_phenoage(45.0, high_glucose).phenoage_years > base.phenoage_years

    low_albumin = _baseline_model_units()
    low_albumin["albumin"] = BiomarkerMeasurement(32.0, "g/L")
    assert calculate_phenoage(45.0, low_albumin).phenoage_years > base.phenoage_years

    higher_lymph = _baseline_model_units()
    higher_lymph["lymphocyte_percent"] = BiomarkerMeasurement(42.0, "%")
    assert calculate_phenoage(45.0, higher_lymph).phenoage_years < base.phenoage_years


def test_missing_biomarkers_raise_all_missing_issues() -> None:
    incomplete = _baseline_model_units()
    del incomplete["crp"]
    del incomplete["rdw"]

    with pytest.raises(BiomarkerValidationError) as exc_info:
        calculate_phenoage(chronological_age_years=40.0, biomarkers=incomplete)

    fields = {issue.field for issue in exc_info.value.issues}
    assert fields == {"crp", "rdw"}


def test_zero_or_negative_crp_rejected() -> None:
    panel = _baseline_model_units()
    panel["crp"] = BiomarkerMeasurement(0.0, "mg/dL")

    with pytest.raises(BiomarkerValidationError) as exc_info:
        calculate_phenoage(40.0, panel)
    assert exc_info.value.issues[0].code == "must_be_positive"


def test_non_finite_and_unsupported_units_rejected() -> None:
    panel = _baseline_model_units()
    panel["glucose"] = BiomarkerMeasurement(float("nan"), "mmol/L")
    panel["albumin"] = BiomarkerMeasurement(4.5, "kg/L")

    with pytest.raises(BiomarkerValidationError) as exc_info:
        calculate_phenoage(40.0, panel)

    codes = {issue.field: issue.code for issue in exc_info.value.issues}
    assert codes["glucose"] == "non_finite"
    assert codes["albumin"] == "unsupported_unit"


def test_extreme_high_risk_remains_numerically_stable() -> None:
    extreme = {
        "albumin": BiomarkerMeasurement(15.0, "g/L"),
        "creatinine": BiomarkerMeasurement(1200.0, "umol/L"),
        "glucose": BiomarkerMeasurement(35.0, "mmol/L"),
        "crp": BiomarkerMeasurement(40.0, "mg/dL"),
        "lymphocyte_percent": BiomarkerMeasurement(3.0, "%"),
        "mcv": BiomarkerMeasurement(130.0, "fL"),
        "rdw": BiomarkerMeasurement(30.0, "%"),
        "alp": BiomarkerMeasurement(1200.0, "U/L"),
        "wbc": BiomarkerMeasurement(60.0, "1000 cells/uL"),
    }
    result = calculate_phenoage(105.0, extreme)
    assert math.isfinite(result.phenoage_years)
    assert 0.0 <= result.mortality_score_10yr <= 1.0
    assert result.warnings  # Flags out-of-reference values transparently
