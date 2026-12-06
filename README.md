# TrialFlow

**Clinical trial site activation tracker.** TrialFlow shows a study start-up manager how ready each site in a trial is: which unfinished milestone is blocking activation, and who owns the next action.

Before a site can enroll patients it must complete about ten milestones: IRB approval, contract, budget, regulatory documents, staff training, pharmacy setup, lab and systems access, drug shipment, site initiation visit (SIV), and the sponsor's green light. These steps are spread across several teams, and they stall at the handoffs. TrialFlow makes the blockers and their owners visible.

> CS 146S (Stanford, Autumn 2026) class project.

## Features

| Area | Where |
|---|---|
| Real trial and site data (ClinicalTrials.gov API v2): 25 trials, 1,715 trial sites | `data/raw_25_studies.json`, `scripts/import_registry.py`, `docs/data-mapping.md` |
| Labeled synthetic activation data: milestones, owners, dependencies, history | `scripts/seed.py`, `backend/app/services/seeding.py` |
| Readiness, top blocker, next-action owner, slip, health, dependency-cycle check | `backend/app/services/readiness.py`, `docs/domain-rules.md` |
| Checklists by trial type (drug, device, no product) | `backend/app/services/trial_types.py`, `templates.py` |
| Database-backed REST API (14 endpoints) | `docs/api-design.md`, browsable at `/docs` |
| Frontend: portfolio, daily brief, trials, insights, my tasks, trial site detail with dependency graph and timeline | `frontend/src/app/` |
| Milestone updates (status, owner, due date), each recorded in the history | `PATCH /milestones/{id}` |
| What-if simulator: projected go-live if milestones finish on assumed dates (read-only) | `backend/app/services/what_if.py` |
| Ask TrialFlow chat (Claude with read-only tools, rule-based fallback) | `backend/app/services/assistant.py`, `docs/assistant-eval.md` |
| Document upload in the chat: summary and key facts from an IRB letter, contract, etc. (suggestion only, nothing stored) | `backend/app/services/documents.py`, `data/sample_documents/` |
| Demo sign-in with two roles: start-up manager and site staff | `frontend/src/app/login/` |
| Tests: pytest (backend), Node unit tests, Playwright end-to-end | `docs/testing.md` |

## Real vs. synthetic data

- **Real:** trials and sites come from the public [ClinicalTrials.gov API v2](https://clinicaltrials.gov/data-api/api).
- **Synthetic:** activation milestones, owners, dependencies, and change history are not public, so they are generated and clearly labeled. The registry pull has no device trial, so the seed adds one synthetic device trial with 6 fictional sites.
- Every record and API object carries `source_type` (`public_registry` or `synthetic`).
- A site's registry recruitment status is shown as-is and **never** used to infer that it is activated.
- Registry location contacts (real people) are never imported or shown.

## Repository layout

```
.
├── backend/                     FastAPI + SQLAlchemy backend
│   ├── app/
│   │   ├── main.py              FastAPI app
│   │   ├── models.py            Database tables and constraints
│   │   ├── schemas.py           API request/response shapes (Pydantic)
│   │   ├── enums.py             Shared status/role enums
│   │   ├── db.py                Engine, sessions, schema upgrades
│   │   ├── routers/             Endpoint definitions (thin)
│   │   └── services/            Readiness rules, views, what-if, assistant, documents, import, seed
│   ├── tests/                   pytest suite
│   └── requirements.txt
├── frontend/                    Next.js (App Router) + TypeScript
│   ├── src/app/                 Pages, plus the /api/ask route for the chat
│   ├── src/lib/                 Typed API client and derived insights
│   └── e2e/                     Playwright end-to-end tests
├── data/
│   ├── raw_25_studies.json      Original ClinicalTrials.gov API responses (source of truth)
│   ├── trials.csv, sites.csv    Flattened copies for reading only (not imported)
│   ├── sample_metadata.json     Query, timestamp, and counts
│   └── sample_documents/        Synthetic files to try the document upload
├── docs/
│   ├── SYSTEM_OVERVIEW.md       End-to-end diagrams
│   ├── architecture.md          Architecture and technical stack
│   ├── domain-rules.md          Readiness, blocking, slip, and health rules
│   ├── schema.md                Database schema and constraints
│   ├── api-design.md            All endpoints with examples
│   ├── data-mapping.md          API v2 fields → database columns, data-quality notes
│   ├── site-activation-research.md  Milestones, dependencies, delay benchmarks
│   ├── assistant-eval.md        How the chat assistant was evaluated
│   └── testing.md               Test layers and how to run them
├── scripts/
│   ├── import_registry.py       Load the 25 registry trials into the database
│   ├── seed.py                  Add labeled synthetic activation data
│   └── e2e_api.sh               API server used by the E2E tests
└── CLAUDE.md                    Context for AI-assisted development
```

## Getting started

Requires Python 3.11+ and Node.js 22+. Run every command from the repository root unless it says otherwise.

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r backend/requirements.txt
```

### Run the app

```bash
export DATABASE_URL=sqlite:///trialflow.db
python scripts/import_registry.py     # 25 trials, 1,662 sites, 1,715 trial sites
python scripts/seed.py --reset        # labeled synthetic activation data for 34 trial sites
uvicorn app.main:app --app-dir backend --reload   # API on http://localhost:8000 (docs at /docs)
```

Start the API from the repository root, as above. The SQLite path is relative, so starting it from `backend/` would create an empty `backend/trialflow.db` and every request would fail with `no such table`.

In a second terminal:

```bash
cd frontend && npm install && npm run dev   # http://localhost:3000
```

Sign in with one of the demo-account buttons on the sign-in page.

- **Dates:** "today" is the server date, and the seed dates are relative to it. Use `python scripts/seed.py --reset --as-of YYYY-MM-DD` to pin the scenario to a fixed date.
- **API address:** the frontend calls `http://localhost:8000` by default. Set `API_URL` (server side) and `NEXT_PUBLIC_API_URL` (browser) to change it.
- **Database:** without `DATABASE_URL`, the backend targets PostgreSQL at `postgresql+psycopg://localhost/trialflow`. SQLite is enough for the demo.

**Ask TrialFlow with Claude (optional).** Export `ANTHROPIC_API_KEY` in the terminal that runs the API, and the chat and document upload use Claude (`claude-opus-5-5`; set `TRIALFLOW_ASSISTANT_MODEL` to use another model). Without a key, or if a model call fails, they use the built-in rule-based answers. Keep the key in your environment or a gitignored `.env` file, never in the repo. Each question costs a few model calls.

### Run the tests

```bash
(cd backend && pytest)                                  # rules and API, in-memory SQLite, no setup
(cd frontend && npm run typecheck && npm run lint && npm test)
(cd frontend && npx playwright install chromium && npm run e2e)   # starts its own API and app
```

The end-to-end suite starts its own API (port 8010, fresh database) and production build (port 3010), so a running dev server is not affected. See `docs/testing.md`.

### Contributing

```bash
pre-commit install                                        # ruff, Biome, and file checks on every commit
git config blame.ignoreRevsFile .git-blame-ignore-revs   # skip the bulk-format commit in blame
```

## Architecture

```
ClinicalTrials.gov API v2 → raw_25_studies.json → import_registry.py → database ← seed.py (synthetic)
                                                                           ↕
                                FastAPI backend (readiness, blockers, what-if, assistant)  ↔  Claude
                                                                           ↕
                                                     Next.js / React frontend
```

The Ask TrialFlow chat calls Claude from the backend with read-only tools, and the frontend falls back to rule-based answers on any error. See `docs/SYSTEM_OVERVIEW.md` and `docs/architecture.md` for the full design.

## Key API endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/trials/{id}/sites` | Trial dashboard: readiness %, top blocker, and next-action owner per site |
| GET | `/trial-sites/{id}/graph` | Milestones, dependencies, and blocking flags |
| PATCH | `/milestones/{id}` | Update status, owner, or due date (recorded in history) |
| POST | `/trial-sites/{id}/what-if` | Projected go-live from assumed finish dates (nothing saved) |
| POST | `/assistant/ask` | Ask TrialFlow: Claude answers from live status (read-only) |
| POST | `/assistant/document` | Summarize an uploaded document (suggestion only, nothing stored) |

See `docs/api-design.md` for all 14 endpoints with examples.

## Sign-in (demo)

The frontend has a working sign-in with two roles. It is demo-grade: the accounts are the synthetic users in the seed data, they all share one password, and the **backend does not enforce roles yet**.

- **Start-up manager** (sponsor/CRO staff): every site, the daily brief, trials, and can update any milestone.
- **Site staff**: only their own site's tasks and pages, and can update only milestones they own. Updates are recorded as the signed-in user.
- Demo accounts: one-click buttons on the sign-in page, or any seeded user's email (e.g. `priya.nair@example.org`) with the password `trialflow`.
- Config (environment variables, never committed): `TRIALFLOW_DEMO_PASSWORD` (default `trialflow`) and `AUTH_SECRET` (signs the session cookie; set a long random value outside local use).
