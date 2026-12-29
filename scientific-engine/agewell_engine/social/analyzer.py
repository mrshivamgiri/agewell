"""Privacy-conscious social metadata pattern analyzer.

Operates strictly on numeric interaction metadata (counts & response times).
Never reads private message contents and never claims to diagnose loneliness,
mental health, or relationship quality.
"""

from __future__ import annotations

from dataclasses import dataclass
from statistics import mean, stdev


@dataclass(frozen=True)
class SocialMetadataDay:
    date: str
    outgoing_count: int
    incoming_count: int
    avg_response_minutes: float | None = None


def analyze_social_metadata(days: list[SocialMetadataDay]) -> dict[str, object]:
    """Compute descriptive statistics over voluntarily supplied interaction counts."""
    if not days:
        raise ValueError("Provide at least one metadata entry to analyze.")

    total_out = 0
    total_in = 0
    response_samples: list[float] = []
    daily_totals: list[int] = []
    timeline: list[dict[str, object]] = []

    for entry in days:
        if entry.outgoing_count < 0 or entry.incoming_count < 0:
            raise ValueError("Interaction counts cannot be negative.")
        if entry.avg_response_minutes is not None and entry.avg_response_minutes < 0:
            raise ValueError("avg_response_minutes cannot be negative.")

        total_out += entry.outgoing_count
        total_in += entry.incoming_count
        day_sum = entry.outgoing_count + entry.incoming_count
        daily_totals.append(day_sum)
        if entry.avg_response_minutes is not None:
            response_samples.append(entry.avg_response_minutes)

        timeline.append(
            {
                "date": entry.date,
                "outgoing_count": entry.outgoing_count,
                "incoming_count": entry.incoming_count,
                "total_interactions": day_sum,
                "avg_response_minutes": entry.avg_response_minutes,
            }
        )

    avg_daily = mean(daily_totals)
    variability = stdev(daily_totals) if len(daily_totals) > 1 else 0.0
    total_all = total_out + total_in
    reciprocity_ratio = round(total_in / total_out, 2) if total_out > 0 else None

    return {
        "days_analyzed": len(days),
        "total_interactions": total_all,
        "total_outgoing": total_out,
        "total_incoming": total_in,
        "avg_daily_interactions": round(avg_daily, 2),
        "daily_variability_sd": round(variability, 2),
        "incoming_to_outgoing_ratio": reciprocity_ratio,
        "avg_response_minutes": (
            round(mean(response_samples), 1) if response_samples else None
        ),
        "timeline": timeline,
        "limitations": [
            "Only numeric interaction counts and response-time metadata are analyzed — never message text or contacts.",
            "Descriptive communication frequency cannot reliably measure loneliness, mental health, or relationship quality.",
        ],
    }
