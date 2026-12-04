import { expect, type Page } from "@playwright/test";

/**
 * Sign in by clicking a demo-account button on /login. Sign-in itself isn't under test.
 * Buttons are matched by their role line, not the person's name: names come from the seed,
 * and the coordinator offered is whoever has the most open tasks, so it can change.
 */
const DEMO = {
  manager: { button: /Start-up manager · sees everything/, home: "/" },
  coordinator: { button: /Site coordinator · own site only/, home: "/tasks" },
} as const;

export type DemoUser = keyof typeof DEMO;

export async function signInAs(page: Page, who: DemoUser) {
  const { button, home } = DEMO[who];
  await page.goto("/login");
  await page.getByRole("button", { name: button }).click();
  // The click submits a form that sets the cookie and redirects; wait until we've landed.
  await expect(page).toHaveURL(home);
}

/** The portfolio's trial site rows (each one links to /sites/{id}). */
export const siteRows = (page: Page) => page.getByRole("list").first().getByRole("listitem");

/** Health filter links on the portfolio ("All 12", "Blocked 7", …). */
export const healthFilter = (page: Page, label: "Blocked" | "At risk" | "On track") =>
  page.getByRole("navigation", { name: "Filter by health" }).getByRole("link", { name: new RegExp(label) });

/**
 * From the portfolio, open the first trial site with that health and return its id.
 * Picked through the UI, not a hard-coded id, so the tests survive a reseed with new dates.
 */
export async function openSite(page: Page, health: "Blocked" | "At risk" | "On track" = "Blocked"): Promise<string> {
  await healthFilter(page, health).click();
  await expect(page).toHaveURL(/health=/);
  await siteRows(page).first().click();
  await expect(page).toHaveURL(/\/sites\/\d+$/);
  return page.url().split("/").pop() as string;
}

/** Emails and phone numbers must never reach the screen from the assistant (redact() guardrail). */
export const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/;
export const PHONE = /\+?\d[\d\s().-]{8,}\d/;
