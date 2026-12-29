# AGEWELL

**Understand Your Biology. Live Better.**

AGEWELL is an AI-powered health intelligence platform built with an Apple-inspired design language, transparent scientific modeling, and privacy-by-design architecture.

> **Status:** All 8 core modules live (Phases 1–5 complete) — Pine-and-mint editorial design system, Levine (2018) PhenoAge engine, PyMuPDF Lab Report Analyzer with SQLite persistence, interactive Lifestyle Simulator, Fitness Insights, Social Metadata Insights, modular Gemini/Groq AI Health Coach, and Privacy Center.

## Core Principles

- **Science before speculation** — Transparent calculations with documented units, ranges, and limitations.
- **Privacy by design** — Local-first SQLite storage; no silent uploads; explicit consent before any external AI API call.
- **Honest AI boundaries** — AI explains verified outputs and never invents biomarkers, diagnoses, or predictions.
- **Zero-budget-first stack** — Free and open-source technologies throughout.

## Architecture

```text
AGEWELL/
├── frontend/            # React + Vite + TypeScript + Tailwind CSS + shadcn/ui patterns + Recharts
├── backend/             # FastAPI + Pydantic REST API + SQLite (local)
├── scientific-engine/   # Pure Python scientific calculation package (agewell_engine)
├── shared/              # Shared schemas, constants, and API contracts
├── docs/                # Architecture and scientific methodology docs
└── sample-data/         # Clearly labelled synthetic demo datasets (Phase 2+)
```

## Quick Start (Phase 1)

### 1. Backend (FastAPI)

```powershell
cd backend
C:\Users\shiva\AppData\Local\Programs\Python\Python311\python.exe -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API docs will be available at `http://127.0.0.1:8000/docs`.

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

App will be available at `http://localhost:5173`.

## Roadmap

- **Phase 1 — Foundation** (Current): Monorepo, design system (light/dark), routing, responsive layout, FastAPI health API, frontend-backend integration.
- **Phase 2 — Scientific Engine**: Documented PhenoAge implementation, unit/range validation, Biological Age UI & calculation transparency.
- **Phase 3 — Lab Reports**: PyMuPDF upload & extraction, editable review & confirmation workflow, validated handoff to scientific engine.
- **Phase 4 — Lifestyle & Fitness**: Activity logging, interactive educational lifestyle simulator, scenario comparison, optional experimental camera prototype.
- **Phase 5 — AI Coach & Social Insights**: Modular Gemini/Groq integration with response validation, privacy consent gates, optional metadata-only social insights.
- **Phase 6 — Finalization**: End-to-end tests, mobile polish, synthetic demo datasets, deployment guides, portfolio assets.

## Medical Disclaimer

AGEWELL is an educational and informational software project. It is **not** a medical device, does not diagnose or treat any condition, and does not replace professional medical advice.
