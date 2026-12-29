"""Repository functions for lab report persistence in local SQLite."""

from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from app.repositories.database import UPLOADS_DIR, get_connection, init_db


@dataclass(frozen=True)
class LabReportRecord:
    """Domain representation of a stored lab_reports row."""

    id: str
    filename: str
    stored_filename: str
    size_bytes: int
    page_count: int | None
    status: str
    extracted_text: str | None
    extracted_data: list[dict[str, Any]] | None
    confirmed_data: dict[str, Any] | None
    created_at: str
    updated_at: str

    @property
    def file_path(self) -> Path:
        return UPLOADS_DIR / self.stored_filename


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _row_to_record(row: Any) -> LabReportRecord:
    extracted = json.loads(row["extracted_json"]) if row["extracted_json"] else None
    confirmed = json.loads(row["confirmed_json"]) if row["confirmed_json"] else None
    return LabReportRecord(
        id=row["id"],
        filename=row["filename"],
        stored_filename=row["stored_filename"],
        size_bytes=row["size_bytes"],
        page_count=row["page_count"],
        status=row["status"],
        extracted_text=row["extracted_text"],
        extracted_data=extracted,
        confirmed_data=confirmed,
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


def create_report(
    *,
    report_id: str,
    filename: str,
    stored_filename: str,
    size_bytes: int,
) -> LabReportRecord:
    init_db()
    now = _utc_now_iso()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO lab_reports (
                id, filename, stored_filename, size_bytes, status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, 'uploaded', ?, ?)
            """,
            (report_id, filename, stored_filename, size_bytes, now, now),
        )
        conn.commit()
    record = get_report(report_id)
    assert record is not None
    return record


def get_report(report_id: str) -> LabReportRecord | None:
    init_db()
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM lab_reports WHERE id = ?",
            (report_id,),
        ).fetchone()
    return _row_to_record(row) if row is not None else None


def list_reports() -> list[LabReportRecord]:
    init_db()
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM lab_reports ORDER BY created_at DESC"
        ).fetchall()
    return [_row_to_record(row) for row in rows]


def save_extraction(
    *,
    report_id: str,
    page_count: int,
    extracted_text: str,
    extracted_data: list[dict[str, Any]],
) -> LabReportRecord | None:
    init_db()
    now = _utc_now_iso()
    with get_connection() as conn:
        conn.execute(
            """
            UPDATE lab_reports
            SET page_count = ?,
                status = 'extracted',
                extracted_text = ?,
                extracted_json = ?,
                updated_at = ?
            WHERE id = ?
            """,
            (page_count, extracted_text, json.dumps(extracted_data), now, report_id),
        )
        conn.commit()
    return get_report(report_id)


def save_confirmation(
    *,
    report_id: str,
    confirmed_data: dict[str, Any],
) -> LabReportRecord | None:
    init_db()
    now = _utc_now_iso()
    with get_connection() as conn:
        conn.execute(
            """
            UPDATE lab_reports
            SET status = 'confirmed',
                confirmed_json = ?,
                updated_at = ?
            WHERE id = ?
            """,
            (json.dumps(confirmed_data), now, report_id),
        )
        conn.commit()
    return get_report(report_id)


def delete_report(report_id: str) -> bool:
    init_db()
    record = get_report(report_id)
    if record is None:
        return False
    # Delete file safely if present under uploads directory.
    try:
        resolved = record.file_path.resolve()
        if resolved.parent == UPLOADS_DIR.resolve() and resolved.is_file():
            resolved.unlink()
    except OSError:
        pass
    with get_connection() as conn:
        conn.execute("DELETE FROM lab_reports WHERE id = ?", (report_id,))
        conn.commit()
    return True


def delete_all_reports() -> int:
    init_db()
    records = list_reports()
    uploads_root = UPLOADS_DIR.resolve()
    for record in records:
        try:
            resolved = record.file_path.resolve()
            if resolved.parent == uploads_root and resolved.is_file():
                resolved.unlink()
        except OSError:
            pass
    # Also sweep any orphaned files inside uploads/.
    if uploads_root.is_dir():
        for leftover in uploads_root.iterdir():
            if leftover.is_file():
                try:
                    leftover.unlink()
                except OSError:
                    pass
    with get_connection() as conn:
        cursor = conn.execute("DELETE FROM lab_reports")
        conn.commit()
        return cursor.rowcount
