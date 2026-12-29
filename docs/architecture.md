# AGEWELL Phase 1 Architecture

## Overview

AGEWELL separates presentation, HTTP orchestration, and scientific computing into three clean layers:

1. **`frontend/`** — React 18, Vite, TypeScript (strict), Tailwind CSS, React Router, Lucide icons, Recharts. Communicates strictly over documented REST endpoints. Holds zero secrets.
2. **`backend/`** — FastAPI + Pydantic v2. Owns request validation, CORS, environment config, persistence (SQLite locally), document parsing (Phase 3), and modular AI proxying (Phase 5).
3. **`scientific-engine/`** — Installable Python package `agewell_engine`. Pure numerical/scientific code independent of FastAPI and independent of any AI provider.

## Phase 1 Endpoint

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | Service status, version, environment, timestamp, scientific engine availability, and module readiness map. |

## Design System

| Token | Light | Dark |
|-------|-------|------|
| Background | `#F5F5F7` | `#101114` |
| Card Surface | `#FFFFFF` | `#1C1C1E` |
| Primary Text | `#1D1D1F` | `#F5F5F7` |
| Secondary Text | `#86868B` | `#98989D` |
| Accent | `#007AFF` | `#0A84FF` |

Status colors (`green`, `orange`, `red`) are always paired with explicit text labels and icons — never color alone.
