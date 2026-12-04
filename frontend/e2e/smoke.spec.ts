import { expect, test } from "@playwright/test";
import { signInAs } from "./helpers";

test("sign-in page offers both demo accounts", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("button", { name: /Start-up manager/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Site coordinator/ })).toBeVisible();
});

test("manager lands on the portfolio", async ({ page }) => {
  await signInAs(page, "manager");
  await expect(page.locator("main")).toBeVisible();
});

test("coordinator lands on their tasks", async ({ page }) => {
  await signInAs(page, "coordinator");
  await expect(page.locator("main")).toBeVisible();
});
