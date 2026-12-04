import { expect, test } from "@playwright/test";
import { healthFilter, openSite, signInAs, siteRows } from "./helpers";

test.beforeEach(async ({ page }) => {
  await signInAs(page, "manager");
});

test("portfolio lists trial sites with a data-source note", async ({ page }) => {
  await expect(siteRows(page).first()).toBeVisible();
  await expect(page.getByText(/Sites are real ClinicalTrials\.gov records/)).toBeVisible();
});

test("health filter shows as many sites as its count says", async ({ page }) => {
  const blocked = healthFilter(page, "Blocked");
  const count = Number((await blocked.locator("span").innerText()).trim());
  expect(count).toBeGreaterThan(0);

  await blocked.click();
  await expect(page).toHaveURL(/health=blocked/);
  await expect(siteRows(page)).toHaveCount(count);
});

test("a blocked trial site shows its blocker, owner and go-live", async ({ page }) => {
  await openSite(page, "Blocked");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("What is holding it up")).toBeVisible();
  await expect(page.getByText("Who is up next")).toBeVisible();
  await expect(page.getByText("Expected go-live")).toBeVisible();
  await expect(page.getByRole("heading", { name: "What needs doing" })).toBeVisible();
});

test("trials page lists tracked trials, including the synthetic device trial", async ({ page }) => {
  await page.goto("/trials");
  await expect(page.getByText(/trials we are tracking/)).toBeVisible();
  const device = page.getByRole("link", { name: /Synthetic demo: wearable ECG patch/ });
  await expect(device).toContainText(/device trial/i);

  // A trial card opens the portfolio filtered to that trial.
  await device.click();
  await expect(page).toHaveURL(/\/\?trial=\d+/);
  await expect(siteRows(page).first()).toBeVisible();
});
