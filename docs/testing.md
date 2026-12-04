# Testing

| Layer | Where | Runs | What it proves |
|---|---|---|---|
| Rules and API | `backend/tests/` (`cd backend && pytest`) | In-memory SQLite, clock pinned to `AS_OF` | Readiness, blocking, slip, endpoints, constraints |
| Frontend unit | `frontend/src/**/*.test.ts` (`npm test`) | Node's built-in runner (types stripped), no servers | Pure helpers, e.g. `todayIso` is the local day like the API's `date.today()` |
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

## What's covered

| Spec | Signed in as | Checks |
|---|---|---|
| `smoke.spec.ts` | both | Each demo account signs in and lands on its home page |
| `portfolio.spec.ts` | manager | Site rows and data note; a health filter shows as many rows as its count; a blocked site shows blocker, owner, go-live; trials page opens a trial's portfolio |
| `site-detail.spec.ts` | manager | Blocking a step updates the row, the site's health chip and the history count, and survives a reload (**changes data**, on an on-track site) |
| `what-if.spec.ts` | manager | A later finish for the top blocker moves green light later, starting from the page's go-live; Reset and reload leave the site unchanged |
| `tasks.spec.ts` | coordinator | Own open tasks are editable; every task links to one site; no task says "Due in -N days" (UTC-vs-local regression) |
| `assistant.spec.ts` | manager | Answer links are all `/sites/{id}`; no emails or phone numbers; a link opens the site and closes the panel |

## Writing tests

- Sign in with `signInAs(page, "manager" | "coordinator")` from `e2e/helpers.ts`. It clicks a demo-account button on `/login` and waits for the home page. Sign-in itself isn't under test.
- Open a site with `openSite(page, "Blocked" | "At risk" | "On track")`: it clicks the portfolio's health filter and the first row, so no test hard-codes a site id or a date.
- Pages stream in after the shell. Wait with a web-first assertion (`await expect(locator.first()).toBeVisible()`) before reading many elements with `evaluateAll`, which doesn't wait.
- A test that changes data should use a site no other spec opens (today: the first on-track site), so the suite passes in any order.
- Match buttons by role text, not people's names: names come from the seed, and the coordinator offered is whoever has the most open tasks.
- Prefer `getByRole` / `getByLabel`; add `data-testid` only where an element has no accessible name.
- Biome's Playwright lint rules apply only to `e2e/**` and `playwright.config.ts` (`biome.json` overrides), because the app has its own `describe()` helper. That override also turns off `useDomNodeTextContent`, which mistakes Playwright's `locator.innerText()` for the DOM property.

## Assistant

`scripts/e2e_api.sh` unsets `ANTHROPIC_API_KEY` unless `E2E_REAL_ASSISTANT` is set, so `/api/ask` falls back to rule-based `src/lib/ask.ts`: assistant tests are free and repeatable even if your shell exports the key. To run them against Claude, `E2E_REAL_ASSISTANT=1 npm run e2e` with the key exported (costs money; ask first). The key is read only by uvicorn; never put it in the config or a spec. Real-Claude tests should be opt-in (skip unless `E2E_REAL_ASSISTANT` is set) and assert structure (links point at returned trial sites, no emails or phone numbers, nothing changed), not wording.
