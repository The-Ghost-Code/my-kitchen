const { test, expect } = require("@playwright/test");
const button = (page, name) => page.getByRole("button", { name, exact: true });
const shop = (page) => button(page, "Shopping list").click();
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (err) => {
    throw err;
  });
  await page.clock.setFixedTime(new Date(2026, 0, 5, 12));
  await page.goto("/");
  await shop(page);
});
test("optional suggestions, saved store and immediate typed entry", async ({
  page,
}, info) => {
  const field = page.getByLabel("Add an item");
  await field.fill("Cranberries");
  await button(page, "Add").click();
  await page.getByLabel("Store for Cranberries").selectOption("Costco");
  await page.getByLabel("Remove Cranberries", { exact: true }).click();
  await field.fill("cran");
  const suggestion = page.getByRole("option", { name: /Cranberries.*Costco/ });
  await expect(suggestion).toBeVisible();
  await page.screenshot({ path: "qa-suggest-" + info.project.name + ".png" });
  await suggestion.click();
  await expect(page.getByLabel("Store for Cranberries")).toHaveValue("Costco");
  await field.fill("chickpea");
  await expect(page.locator("#suggestions button").first()).toBeVisible();
  await button(page, "Add").click();
  await expect(
    page.getByLabel("Store for chickpea", { exact: true }),
  ).toBeVisible();
  await field.fill("rice");
  await field.press("ArrowDown");
  const name = await page
    .locator("#suggestions [aria-selected=true] span")
    .innerText();
  await field.press("Enter");
  await expect(page.locator(".grocery").filter({ hasText: name })).toHaveCount(
    1,
  );
});
test("weekly reset preserves stores, checked state survives same day", async ({
  page,
}, info) => {
  await button(page, "Schedule").click();
  await page.locator("[name=repeat]").selectOption("weekly");
  await page.getByText("Thu", { exact: true }).click();
  await page.screenshot({ path: "qa-trip-" + info.project.name + ".png" });
  await button(page, "Save schedule").click();
  await page.getByLabel("Add an item").fill("Apples");
  await button(page, "Add").click();
  await page.getByLabel("Store for Apples").selectOption("Target");
  await page.getByLabel("Apples", { exact: true }).check();
  await page.reload();
  await shop(page);
  await expect(page.getByLabel("Apples", { exact: true })).toBeChecked();
  await page.clock.setFixedTime(new Date(2026, 0, 8, 12));
  await page.reload();
  await shop(page);
  await expect(page.getByLabel("Apples", { exact: true })).not.toBeChecked();
  await expect(page.getByLabel("Store for Apples")).toHaveValue("Target");
  await page.getByLabel("Apples", { exact: true }).check();
  await page.reload();
  await shop(page);
  await expect(page.getByLabel("Apples", { exact: true })).toBeChecked();
});
test("monthly dates and one-time disposal", async ({ page }) => {
  await button(page, "Schedule").click();
  await page.locator("[name=repeat]").selectOption("monthly");
  await page.getByText("31", { exact: true }).click();
  await button(page, "Save schedule").click();
  await page.clock.setFixedTime(new Date(2026, 1, 7, 12));
  await page.reload();
  await shop(page);
  await expect(page.locator(".trip-bar")).toContainText("Mar 5");
  await page.locator(".trip-bar button").click();
  await page.locator("[name=repeat]").selectOption("once");
  await button(page, "Save schedule").click();
  await page.getByLabel("Add an item").fill("Towels");
  await button(page, "Add").click();
  page.once("dialog", (dialog) => dialog.accept());
  await button(page, "Finish & discard").click();
  await expect(page.locator(".grocery")).toHaveCount(0);
  await button(page, "Quick add").click();
  await expect(button(page, "Add Towels")).toBeVisible();
});
test("My Lists recurrence and missed dates", async ({ page }) => {
  const dates = await page.evaluate(async () => {
    const { occurrence, refreshTrip } = await import("/trips.js");
    const schedule = {
      repeat: "monthly",
      start: "2026-01-31",
      current: "2026-01-31",
      days: [31],
      skip: [],
    };
    const list = { schedule, items: [{ name: "Rice", done: true }] };
    const next = occurrence(schedule, "2026-02-01");
    const refreshed = refreshTrip(list, "2026-05-02");
    return [
      next,
      refreshed,
      schedule.current,
      list.items[0].done,
      refreshTrip(list, "2026-05-02"),
    ];
  });
  expect(dates).toEqual(["2026-03-31", true, "2026-03-31", false, false]);
});
