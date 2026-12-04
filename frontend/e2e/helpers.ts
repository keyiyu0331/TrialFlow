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
