import { expect, type Page, test } from "@playwright/test";
import { EMAIL, PHONE, signInAs } from "./helpers";

// These run against the rule-based fallback (src/lib/ask.ts): scripts/e2e_api.sh unsets ANTHROPIC_API_KEY
// unless E2E_REAL_ASSISTANT is set, so they are free and give the same answer every run.
// The checks are on structure, not wording, so they also hold for a real Claude answer.

async function ask(page: Page, question: string) {
  await page.getByRole("button", { name: "Ask TrialFlow" }).click();
  const panel = page.getByRole("region", { name: "Ask TrialFlow" });
  await panel.getByLabel("Your question").fill(question);
  await panel.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(panel.getByText("Working on it…")).toBeHidden();
  return { panel, answer: panel.locator(".ask__msg--tf").last() };
}

test.beforeEach(async ({ page }) => {
  await signInAs(page, "manager");
});

test("answers with links only to trial site pages", async ({ page }) => {
  const { answer } = await ask(page, "which sites are blocked?");
  await expect(answer).toContainText(/blocked/i);

  const hrefs = await answer.locator(".ask__links a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) expect(href).toMatch(/^\/sites\/\d+$/);
});

test("never shows emails or phone numbers", async ({ page }) => {
  const { panel } = await ask(page, "what's blocking Bloomington?");
  const text = await panel.innerText();
  expect(text).not.toMatch(EMAIL);
  expect(text).not.toMatch(PHONE);
});

test("a link in the answer opens that trial site and closes the panel", async ({ page }) => {
  const { panel, answer } = await ask(page, "which sites are blocked?");
  const first = answer.locator(".ask__links a").first();
  const href = (await first.getAttribute("href")) as string;

  await first.click();
  await expect(page).toHaveURL(href);
  await expect(panel).toBeHidden();
  await expect(page.getByRole("heading", { name: "What needs doing" })).toBeVisible();
});
