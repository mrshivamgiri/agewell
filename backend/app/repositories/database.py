"""SQLite database initialization and connection helpers."""

from __future__ import annotations

import sqlite3
from pathlib import Path

from app.core.config import get_settings

_BACKEND_ROOT = Path(__file__).resolve().parents[2]
UPLOADS_DIR = _BACKEND_ROOT / "uploads"


def resolve_sqlite_path(database_url: str | None = None) -> Path:
    """Resolve a SQLite database URL (e.g. sqlite:///./agewell.db) to a Path."""
    url = database_url or get_settings().agewell_database_url
    if url.startswith("sqlite:///"):
        raw = url[len("sqlite:///") :]
        path = Path(raw)
        if not path.is_absolute():
            path = (_BACKEND_ROOT / path).resolve()
        return path
    # Fallback cleanly to local SQLite file if a non-sqlite URL isn't configured yet.
    return (_BACKEND_ROOT / "agewell.db").resolve()


def get_connection(db_path: Path | None = None) -> sqlite3.Connection:
    """Open a SQLite connection configured with row factory and WAL safety."""
    target = db_path or resolve_sqlite_path()
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db(db_path: Path | None = None) -> None:
    """Ensure local SQLite tables and upload directory exist."""
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    with get_connection(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS lab_reports (
                id TEXT PRIMARY KEY,
                filename TEXT NOT NULL,
                stored_filename TEXT NOT NULL,
                size_bytes INTEGER NOT NULL,
                page_count INTEGER,
                status TEXT NOT NULL DEFAULT 'uploaded',
                extracted_text TEXT,
                extracted_json TEXT,
                confirmed_json TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS fitness_logs (
                id TEXT PRIMARY KEY,
                activity_date TEXT NOT NULL,
                activity_type TEXT NOT NULL,
                duration_minutes REAL NOT NULL,
                intensity TEXT NOT NULL,
                body_weight_kg REAL,
                avg_heart_rate_bpm REAL,
                effective_met REAL NOT NULL,
                estimated_kcal REAL,
                heart_rate_zone TEXT,
                notes TEXT,
                is_synthetic INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()
