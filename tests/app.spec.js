const { test, expect } = require("@playwright/test");
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (err) => {
    throw err;
  });
  await page.goto("/");
  await expect(page.locator("article")).toHaveCount(77);
});
test("My Kitchen branding and installation", async ({ page }) => {
  await expect(page).toHaveTitle("My Kitchen");
  const manifest = await page
    .locator('link[rel="manifest"]')
    .getAttribute("href");
  const response = await page.request.get(manifest);
  expect(await response.json()).toMatchObject({
    name: "My Kitchen",
    short_name: "My Kitchen",
  });
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const brand = page.locator(".brand");
    await expect(brand).toHaveText("My Kitchen");
    await expect(brand).toBeInViewport({ ratio: 1 });
    expect(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
    ).toBe(true);
  }
});
test("browse, select, persist, reuse", async ({ page: p }, info) => {
  await p.evaluate(async () => {
    const img = new Image();
    img.src = "meals.png";
    await img.decode();
  });
  expect(
    await p
      .locator(".filters button")
      .evaluateAll((b) => b.every((x) => x.scrollWidth <= x.clientWidth + 1)),
  ).toBe(true);
  expect(
    await p.locator(".search").evaluate((x) => x.clientHeight),
  ).toBeLessThan(65);
  await p.screenshot({ path: "qa-" + info.project.name + ".png" });
  expect(await p.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(
    true,
  );
  await p.getByLabel("Search").fill("penne");
  await p.locator("article .square").first().click();
  await p.getByText("Favorites", { exact: true }).click();
  await p.locator(".card").click();
  await p.getByLabel("4 tomatoes").uncheck();
  await p.getByText("Add selected", { exact: false }).click();
  await p.reload();
  await p.getByText("Shopping list", { exact: true }).click();
  await expect(p.getByText("4 tomatoes")).toHaveCount(0);
  await p.getByLabel("Add an item").fill("Apples");
  await p.getByLabel("Add an item").press("Enter");
  await p.getByLabel("Apples", { exact: true }).check();
  await p.getByText("Clear checked").click();
  await p.getByText("Quick add").click();
  await p.getByLabel("Add Apples", { exact: true }).click();
  await p.getByText("Shopping list", { exact: true }).click();
  await expect(p.getByLabel("Apples", { exact: true })).not.toBeChecked();
  p.once("dialog", (d) => d.accept("Market"));
  await p.getByText("New list").click();
  await expect(p.getByText("0 left")).toBeVisible();
  await p.locator("#lists").selectOption("0");
  await expect(p.getByText("Apples", { exact: true })).toBeVisible();
});
test("import, warnings and editing", async ({ page: p }) => {
  await p.getByText("Import", { exact: true }).click();
  await p
    .locator("#paste")
    .fill(
      "## Test meal\n**Ingredients:**\n- 1 cup rice\n- Soy sauce\n**Instructions:**\n1. Stir",
    );
  await p.getByText("Find recipes").click();
  await p.getByText("Review", { exact: true }).click();
  await expect(p.locator("[name=title]")).toHaveValue("Test meal");
  await p.getByText("Save recipe").click();
  await p.getByText("Test meal").click();
  await expect(p.getByLabel(/Soy sauce/)).not.toBeChecked();
  await p.getByText("Edit recipe").click();
  await p.locator("[name=items]").fill("1 cup rice");
  await p.getByText("Save recipe").click();
  await expect(
    p.locator("article").filter({ hasText: "Test meal" }).locator(".warn"),
  ).toHaveCount(0);
});
test("offline reload", async ({ page, context }) => {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("article")).toHaveCount(77);
});
test("chat export and backup", async ({ page: p }) => {
  const data = [
    {
      mapping: {
        a: {
          message: {
            author: { role: "assistant" },
            content: { parts: ["Soup\nIngredients\nWater\nDirections\nBoil"] },
          },
        },
      },
    },
  ];
  await p.getByText("Import", { exact: true }).click();
  await p.locator("#file").setInputFiles({
    name: "conversations.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await p.getByText("Find recipes").click();
  await p.getByText("Review", { exact: true }).click();
  await p.getByText("Save recipe").click();
  await p.getByLabel("Settings").click();
  const download = p.waitForEvent("download");
  await p.getByText("Export backup").click();
  const path = await (await download).path();
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.getByLabel("Settings").click();
  p.once("dialog", (d) => d.accept());
  await p.locator("#restore").setInputFiles(path);
  await expect(p.getByText("Soup", { exact: true })).toBeVisible();
});

test("assign stores, filter, remember and shop separately", async ({
  page: p,
}) => {
  await p.getByText("Traeger", { exact: true }).first().click();
  await expect(p.locator("article")).toHaveCount(4);
  await p.getByText("Shopping list", { exact: true }).click();
  for (const [item, store] of [
    ["Rice", "Costco"],
    ["Apples", "Walmart"],
    ["Milk", "Fred Meyer"],
  ]) {
    await p.locator("#item").fill(item);
    await p.getByRole("button", { name: "Add", exact: true }).click();
    await p.getByLabel("Store for " + item).selectOption({ label: store });
  }
  await p.reload();
  await p.getByText("Shopping list", { exact: true }).click();
  await p.getByRole("button", { name: "Costco", exact: true }).click();
  await expect(p.locator(".grocery")).toHaveCount(1);
  await p.getByLabel("Rice", { exact: true }).check();
  await p.getByText("Clear checked").click();
  await p.getByText("Quick add").click();
  await p.getByLabel("Add Rice", { exact: true }).click();
  await p.getByText("Shopping list", { exact: true }).click();
  await expect(p.getByLabel("Store for Rice")).toHaveValue("Costco");
  await expect(p.locator(".grocery")).toHaveCount(3);
  expect(await p.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(
    true,
  );
});
