import { expect, test } from "@playwright/test";
import { openSite, signInAs } from "./helpers";

// This spec changes data. It uses an on-track site so the blocked sites other specs open stay as seeded,
// and every `npm run e2e` reseeds, so runs never see each other's changes.
test("manager blocks a step: the row, the site's health and the history all update, and it persists", async ({
  page,
}) => {
  await signInAs(page, "manager");
  await openSite(page, "On track");

  const changes = page.getByRole("heading", { name: /Recent changes \(\d+\)/ });
  const countBefore = Number((await changes.innerText()).match(/\d+/)?.[0]);

  const row = page.locator(".mrow").filter({ hasText: "In progress" }).first();
  const step = (await row.locator(".mrow__name").innerText()).trim();
  const reason = "E2E: waiting on legal redlines";

  await row.getByRole("button", { name: "Update" }).click();
  await row.getByLabel("Status").selectOption({ label: "Blocked" });
  await row.getByLabel("Why is it blocked?").fill(reason);
  await row.getByRole("button", { name: "Save" }).click();

  const updated = page.locator(".mrow").filter({ hasText: step });
  await expect(updated.locator(".status")).toHaveText("Blocked");
  await expect(updated.getByText(reason)).toBeVisible();
  await expect(page.locator(".chip--blocked").first()).toBeVisible();
  // History is a collapsed panel; one status change adds one event at the top.
  await expect(changes).toHaveText(`Recent changes (${countBefore + 1})`);
  await changes.click();
  await expect(page.locator(".history li").first()).toContainText(step);
  await expect(page.locator(".history li").first()).toContainText("Blocked");

  // Saved to the API, not just local state.
  await page.reload();
  await expect(page.locator(".mrow").filter({ hasText: step }).locator(".status")).toHaveText("Blocked");
});
