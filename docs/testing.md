# Testing

| Layer | Where | Runs | What it proves |
|---|---|---|---|
| Rules and API | `backend/tests/` (`cd backend && pytest`) | In-memory SQLite, clock pinned to `AS_OF` | Readiness, blocking, slip, endpoints, constraints |
| Frontend static | `npm run typecheck`, `npm run lint`, `npm run build` | No servers | The app compiles and follows lint rules |
| End-to-end | `frontend/e2e/` (`npm run e2e`) | Real browser → Next.js → FastAPI → SQLite | The pieces work together the way a user uses them |

Keep business rules in pytest. E2E tests check flows (a page loads, a change shows up), not every rule again.

## Running E2E

```bash
cd frontend
npx playwright install chromium   # once
npm run e2e                       # ~20s plus the build
npm run e2e:report                # open the HTML report (traces for failed tests)
```

`playwright.config.ts` starts two servers and stops them afterwards:

- **API** on port 8010 via `scripts/e2e_api.sh`: deletes and recreates `e2e.db` at the repo root, imports the registry, seeds with `--as-of` today, starts uvicorn. Reseeding as of today matters: the live API measures overdue and slip against the real clock (`deps.get_today`), unlike pytest.
- **Frontend** on port 3010: `next build && next start`, built into `.next-e2e` (via `NEXT_DIST_DIR`) with `API_URL`/`NEXT_PUBLIC_API_URL` pointing at 8010. The API's `CORS_ORIGINS` is set to the test origin.

Tests run one at a time (`workers: 1`) because they share one database.

## Writing tests

- Sign in with `signInAs(page, "manager" | "coordinator")` from `e2e/helpers.ts`. It clicks a demo-account button on `/login` and waits for the home page. Sign-in itself isn't under test.
- Match buttons by role text, not people's names: names come from the seed, and the coordinator offered is whoever has the most open tasks.
- Prefer `getByRole` / `getByLabel`; add `data-testid` only where an element has no accessible name.
- Biome's Playwright lint rules apply only to `e2e/**` and `playwright.config.ts` (`biome.json` overrides), because the app has its own `describe()` helper.

## Assistant

Without `ANTHROPIC_API_KEY`, `/api/ask` falls back to rule-based `src/lib/ask.ts`, so assistant tests are free and repeatable. The key, if set, is read only by uvicorn (Playwright passes the shell's environment to the servers it starts); never put it in the config or a spec. Real-Claude tests should be opt-in (skip unless `E2E_REAL_ASSISTANT` is set) and assert structure (links point at returned trial sites, no emails or phone numbers, nothing changed), not wording.
