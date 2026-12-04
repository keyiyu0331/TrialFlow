// Unit tests for date helpers. Run with `npm test` (Node's built-in runner; Node strips the types).
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { todayIso } from "./format.ts";

const originalTz = process.env.TZ;
afterEach(() => {
  process.env.TZ = originalTz;
});

// "Today" must be the local calendar day, like the API's date.today(), not the UTC one.
// Regression: at 21:46 PST on Dec 3 it returned Dec 4, so a task due Dec 3 showed "Due in -1 days".
test("todayIso is the local day in the evening west of UTC", () => {
  process.env.TZ = "America/Los_Angeles";
  assert.equal(todayIso(new Date("2026-12-04T05:46:00Z")), "2026-12-03");
});

test("todayIso is the local day in the morning east of UTC", () => {
  process.env.TZ = "Asia/Tokyo";
  assert.equal(todayIso(new Date("2026-12-03T20:00:00Z")), "2026-12-04");
});

test("todayIso pads month and day", () => {
  process.env.TZ = "UTC";
  assert.equal(todayIso(new Date("2026-03-05T12:00:00Z")), "2026-03-05");
});
