#!/usr/bin/env bash
# Start the API for Playwright end-to-end tests on a fresh, throwaway database.
# Playwright's webServer runs this (frontend/playwright.config.ts); you rarely run it by hand.
#
# - Uses its own SQLite file (e2e.db, gitignored), never your dev trialflow.db.
# - Reseeds with --as-of today, because the live API measures overdue/slip
#   against the real clock (deps.get_today) and cannot be pinned like pytest.
# - Runs from the repo root so the relative SQLite URL resolves there.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

PORT="${E2E_API_PORT:-8010}"
PYTHON="${PYTHON:-$ROOT/.venv/bin/python}"
export DATABASE_URL="sqlite:///e2e.db"

# Real Claude calls cost money and answer differently each run: use the rule-based fallback
# unless the run opts in with E2E_REAL_ASSISTANT=1 (and ANTHROPIC_API_KEY is set).
if [ -z "${E2E_REAL_ASSISTANT:-}" ]; then
  unset ANTHROPIC_API_KEY
fi

rm -f e2e.db
"$PYTHON" scripts/import_registry.py
"$PYTHON" scripts/seed.py --reset --as-of "$(date +%F)"

exec "$PYTHON" -m uvicorn app.main:app --app-dir backend --port "$PORT"
