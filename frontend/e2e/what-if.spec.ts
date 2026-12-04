import { expect, test } from "@playwright/test";
import { openSite, signInAs } from "./helpers";

/** The "Expected go-live" card's date, e.g. "Dec 27, 2026". */
async function expectedGoLive(page: import("@playwright/test").Page) {
  const card = page.getByText("Expected go-live").locator("..");
  return (await card.innerText()).match(/[A-Z][a-z]{2} \d{1,2}, \d{4}/)?.[0];
}

test.beforeEach(async ({ page }) => {
  await signInAs(page, "manager");
  await openSite(page, "Blocked");
});

test("a later finish for the top blocker pushes the projected green light out", async ({ page }) => {
  const before = await expectedGoLive(page);
  expect(before).toBeTruthy();

  const whatIf = page.locator("section.whatif");
  // The step picker starts on the top blocker. It is late, and today's projection assumes it finishes today,
  // so two weeks from now can only push go-live out.
  await whatIf.getByRole("button", { name: "+2 weeks" }).click();
  await whatIf.getByRole("button", { name: "Try it" }).click();

  const result = whatIf.locator(".whatif__result");
  await expect(result).toBeVisible();
  // The simulation starts from the same go-live the page shows.
  await expect(result.locator(".whatif__dates")).toContainText(before as string);
  await expect(result.locator(".whatif__delta")).toHaveText(/\d+ days? later/);
});

test("what-if is simulation only: nothing changes on the site", async ({ page }) => {
  const before = await expectedGoLive(page);
  const whatIf = page.locator("section.whatif");
  await whatIf.getByRole("button", { name: "+2 weeks" }).click();
  await whatIf.getByRole("button", { name: "Try it" }).click();
  await expect(whatIf.locator(".whatif__result")).toBeVisible();

  await whatIf.getByRole("button", { name: "Reset" }).click();
  await expect(whatIf.locator(".whatif__result")).toBeHidden();

  await page.reload();
  expect(await expectedGoLive(page)).toBe(before);
  await expect(page.locator("section.whatif .whatif__result")).toBeHidden();
});
