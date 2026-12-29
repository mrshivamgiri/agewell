"""SQLite persistence for fitness activity logs."""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

from app.repositories.database import get_connection, init_db


@dataclass(frozen=True)
class FitnessLogRecord:
    id: str
    activity_date: str
    activity_type: str
    duration_minutes: float
    intensity: str
    body_weight_kg: float | None
    avg_heart_rate_bpm: float | None
    effective_met: float
    estimated_kcal: float | None
    heart_rate_zone: str | None
    notes: str | None
    is_synthetic: bool
    created_at: str


def _row_to_record(row: Any) -> FitnessLogRecord:
    return FitnessLogRecord(
        id=row["id"],
        activity_date=row["activity_date"],
        activity_type=row["activity_type"],
        duration_minutes=row["duration_minutes"],
        intensity=row["intensity"],
        body_weight_kg=row["body_weight_kg"],
        avg_heart_rate_bpm=row["avg_heart_rate_bpm"],
        effective_met=row["effective_met"],
        estimated_kcal=row["estimated_kcal"],
        heart_rate_zone=row["heart_rate_zone"],
        notes=row["notes"],
        is_synthetic=bool(row["is_synthetic"]),
        created_at=row["created_at"],
    )


def create_fitness_log(
    *,
    activity_date: str,
    activity_type: str,
    duration_minutes: float,
    intensity: str,
    body_weight_kg: float | None,
    avg_heart_rate_bpm: float | None,
    effective_met: float,
    estimated_kcal: float | None,
    heart_rate_zone: str | None,
    notes: str | None = None,
    is_synthetic: bool = False,
) -> FitnessLogRecord:
    init_db()
    log_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO fitness_logs (
                id, activity_date, activity_type, duration_minutes, intensity,
                body_weight_kg, avg_heart_rate_bpm, effective_met, estimated_kcal,
                heart_rate_zone, notes, is_synthetic, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                log_id,
                activity_date,
                activity_type,
                duration_minutes,
                intensity,
                body_weight_kg,
                avg_heart_rate_bpm,
                effective_met,
                estimated_kcal,
                heart_rate_zone,
                notes,
                1 if is_synthetic else 0,
                now,
            ),
        )
        conn.commit()
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM fitness_logs WHERE id = ?", (log_id,)).fetchone()
    assert row is not None
    return _row_to_record(row)


def list_fitness_logs() -> list[FitnessLogRecord]:
    init_db()
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM fitness_logs ORDER BY activity_date DESC, created_at DESC"
        ).fetchall()
    return [_row_to_record(row) for row in rows]


def delete_fitness_log(log_id: str) -> bool:
    init_db()
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM fitness_logs WHERE id = ?", (log_id,))
        conn.commit()
        return cur.rowcount > 0


def delete_all_fitness_logs() -> int:
    init_db()
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM fitness_logs")
        conn.commit()
        return cur.rowcount
