"""Structured extraction of PhenoAge biomarkers from raw lab report text.

All extracted entries are strictly treated as *unconfirmed candidates* until
the user reviews and confirms them against the original PDF report.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Literal

from agewell_engine.validation import BIOMARKER_SPECS, ORDERED_BIOMARKER_KEYS, BiomarkerKey

ConfidenceLevel = Literal["high", "medium", "low"]


@dataclass(frozen=True)
class ExtractedCandidate:
    key: BiomarkerKey
    name: str
    value: float
    unit: str
    raw_unit: str
    reference_range: str | None
    raw_line: str
    confidence: ConfidenceLevel
    note: str | None = None


# Trailing boundary that works after both word chars and closing parens/percent signs.
_END = r"(?=$|\s|[:\-–=])"

# Ordered label regex patterns for each of the 9 PhenoAge biomarkers.
_LABEL_PATTERNS: dict[BiomarkerKey, list[re.Pattern[str]]] = {
    "albumin": [
        re.compile(rf"\b(?:serum\s+)?albumin\b(?!\s*/\s*globulin){_END}", re.IGNORECASE),
    ],
    "creatinine": [
        re.compile(rf"\b(?:serum\s+)?creatinine\b(?!\s*(?:clearance|kinase|ratio)){_END}", re.IGNORECASE),
    ],
    "glucose": [
        re.compile(rf"\b(?:fasting\s+(?:plasma\s+|serum\s+)?glucose|glucose(?:,\s*fasting)?){_END}", re.IGNORECASE),
    ],
    "crp": [
        re.compile(rf"\b(?:high[\s-]*sensitivity\s+)?(?:hs[\s-]*)?c[\s-]*reactive\s+protein(?:\s*\((?:hs[\s-]*)?crp\))?{_END}", re.IGNORECASE),
        re.compile(rf"\b(?:hs[\s-]*)?crp{_END}", re.IGNORECASE),
    ],
    "lymphocyte_percent": [
        re.compile(rf"\blymphocytes?\s*(?:percent|percentage|\(%?\)|%)?{_END}", re.IGNORECASE),
        re.compile(rf"\blymphs?\s*(?:%|\(%\)){_END}", re.IGNORECASE),
    ],
    "mcv": [
        re.compile(rf"\bmean\s+(?:cell|corpuscular)\s+volume(?:\s*\(mcv\))?{_END}", re.IGNORECASE),
        re.compile(rf"\bmcv{_END}", re.IGNORECASE),
    ],
    "rdw": [
        re.compile(rf"\bred\s+cell\s+distribution\s+width(?:\s*-\s*cv)?(?:\s*\(rdw(?:-cv)?\))?{_END}", re.IGNORECASE),
        re.compile(rf"\brdw(?:\s*-\s*cv)?{_END}", re.IGNORECASE),
    ],
    "alp": [
        re.compile(rf"\balkaline\s+phosphatase(?:\s*\(alp\))?{_END}", re.IGNORECASE),
        re.compile(rf"\balp{_END}", re.IGNORECASE),
    ],
    "wbc": [
        re.compile(rf"\bwhite\s+blood\s+cell(?:\s+count)?(?:\s*\(wbc\))?{_END}", re.IGNORECASE),
        re.compile(rf"\bwbc(?:\s+count)?{_END}", re.IGNORECASE),
        re.compile(rf"\bleukocytes?(?:\s+count)?{_END}", re.IGNORECASE),
    ],
}

# Match numeric value (optional comparator like <0.05) + unit token after label.
_VALUE_UNIT_RE = re.compile(
    r"^\s*[:\-–=]*\s*(?:[<>≤≥]\s*)?(\d+(?:\.\d+)?)\s*"
    r"(g/dL|g/L|µmol/L|umol/L|mmol/L|mg/dL|mg/L|U/L|IU/L|fL|"
    r"10\^9/L|10\*9/L|10\^3/uL|10\^3/µL|1000\s*cells/uL|K/uL|K/µL|×10⁹/L|%)?"
    r"(.*)$",
    re.IGNORECASE,
)

# Match common lab reference range formats, e.g. "35.0 - 50.0", "3.9–5.5", "< 0.3"
_REF_RANGE_RE = re.compile(
    r"(\d+(?:\.\d+)?\s*(?:-|–|to)\s*\d+(?:\.\d+)?|[<>≤≥]\s*\d+(?:\.\d+)?)",
    re.IGNORECASE,
)


def _normalize_unit(key: BiomarkerKey, raw_unit: str) -> tuple[str, ConfidenceLevel, str | None]:
    """Map raw PDF unit strings to canonical agewell_engine unit keys."""
    spec = BIOMARKER_SPECS[key]
    cleaned = raw_unit.strip()
    lower = cleaned.lower().replace("μ", "u").replace("µ", "u").replace(" ", "")

    if not lower:
        return (
            spec.model_unit,
            "low",
            f"Unit not detected on report line — defaulted to {spec.model_unit}. Please verify carefully.",
        )

    aliases: dict[BiomarkerKey, dict[str, str]] = {
        "albumin": {"g/l": "g/L", "g/dl": "g/dL"},
        "creatinine": {"umol/l": "umol/L", "mg/dl": "mg/dL"},
        "glucose": {"mmol/l": "mmol/L", "mg/dl": "mg/dL"},
        "crp": {"mg/dl": "mg/dL", "mg/l": "mg/L"},
        "lymphocyte_percent": {"%": "%"},
        "mcv": {"fl": "fL"},
        "rdw": {"%": "%"},
        "alp": {"u/l": "U/L", "iu/l": "U/L"},
        "wbc": {
            "1000cells/ul": "1000 cells/uL",
            "10^3/ul": "1000 cells/uL",
            "k/ul": "1000 cells/uL",
            "10^9/l": "10^9/L",
            "10*9/l": "10^9/L",
            "×10⁹/l": "10^9/L",
        },
    }

    mapped = aliases[key].get(lower)
    if mapped and mapped in spec.units:
        return mapped, "high", None

    return (
        spec.model_unit,
        "low",
        f"Unrecognized unit '{cleaned}' — defaulted to {spec.model_unit}. Please verify carefully.",
    )


def parse_biomarkers_from_text(raw_text: str) -> list[ExtractedCandidate]:
    """Parse potential PhenoAge biomarker entries from extracted PDF text."""
    lines = [re.sub(r"\s+", " ", line).strip() for line in raw_text.splitlines()]
    lines = [line for line in lines if line]

    found: dict[BiomarkerKey, ExtractedCandidate] = {}

    for line in lines:
        # Skip obvious header/disclaimer lines.
        if len(line) > 180:
            continue

        for key in ORDERED_BIOMARKER_KEYS:
            if key in found:
                continue

            for pattern in _LABEL_PATTERNS[key]:
                match = pattern.search(line)
                if not match:
                    continue

                tail = line[match.end() :]
                # Exclude lymphocyte absolute count lines (e.g., "Lymphocytes 1.8 10^9/L").
                val_match = _VALUE_UNIT_RE.match(tail)
                if not val_match:
                    continue

                raw_num = val_match.group(1)
                raw_unit = val_match.group(2) or ""
                remainder = val_match.group(3) or ""

                # If lymphocyte line explicitly carries a non-% unit (like 10^9/L), skip it.
                if key == "lymphocyte_percent" and raw_unit and raw_unit.strip() != "%":
                    continue

                try:
                    value = float(raw_num)
                except ValueError:
                    continue

                unit, confidence, note = _normalize_unit(key, raw_unit)

                ref_match = _REF_RANGE_RE.search(remainder)
                ref_range = ref_match.group(1).strip() if ref_match else None

                # If CRP matched only via the short token without a unit, mark medium confidence.
                if key == "crp" and confidence == "high" and "crp" in match.group(0).lower() and not ref_range:
                    confidence = "medium"

                spec = BIOMARKER_SPECS[key]
                found[key] = ExtractedCandidate(
                    key=key,
                    name=spec.name,
                    value=value,
                    unit=unit,
                    raw_unit=raw_unit.strip(),
                    reference_range=ref_range,
                    raw_line=line,
                    confidence=confidence,
                    note=note,
                )
                break

    return [found[key] for key in ORDERED_BIOMARKER_KEYS if key in found]
