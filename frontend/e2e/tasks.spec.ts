import { expect, test } from "@playwright/test";
import { signInAs } from "./helpers";

test.beforeEach(async ({ page }) => {
  await signInAs(page, "coordinator");
});

test("coordinator sees their own open tasks", async ({ page }) => {
  await expect(page.getByText(/here is your list/)).toBeVisible();
  // The demo coordinator is chosen for having the most open work, so the list is never empty.
  await expect(page.getByRole("button", { name: "Update" }).first()).toBeEnabled();
});

test("every task links to the coordinator's one site", async ({ page }) => {
  // The list streams in after the page shell; wait for it before reading all the links.
  await expect(page.locator("main a[href^='/sites/']").first()).toBeVisible();
  const hrefs = await page
    .locator("main a[href^='/sites/']")
    .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs.length).toBeGreaterThan(0);
  expect(new Set(hrefs).size).toBe(1);

  await page.locator("main a[href^='/sites/']").first().click();
  await expect(page).toHaveURL(hrefs[0] as string);
  await expect(page.getByRole("heading", { name: "What needs doing" })).toBeVisible();
});

test("no task counts down to a negative day", async ({ page }) => {
  // Late tasks say "N days late"; a negative "Due in" meant the UI's today was a day ahead (UTC vs local).
  await expect(page.locator("main a[href^='/sites/']").first()).toBeVisible();
  await expect(page.getByText(/Due in -\d+ day/)).toHaveCount(0);
});
