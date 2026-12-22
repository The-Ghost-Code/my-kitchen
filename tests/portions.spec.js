const { test, expect } = require("@playwright/test");
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
test.beforeEach(async ({ page: p }) => {
  p.on("pageerror", (e) => {
    throw e;
  });
  await p.goto("/");
  await p.getByLabel("Search", { exact: true }).fill("lava");
  await p.locator(".card").click();
});
test("two cakes, shopping, original yield and print", async ({
  page: p,
  browserName,
}, info) => {
  await expect(p.locator("#yield")).toHaveValue("12");
  await p.locator("#amounts input").first().uncheck();
  await click(p, "2");
  await expect(p.locator("#amounts input").first()).not.toBeChecked();
  await p.locator("#amounts input").first().check();
  for (const text of [
    "2 oz semisweet",
    "2 tbsp + 2 tsp unsalted butter",
    "1 large pasteurized egg",
    "1 pasteurized egg yolk",
    "1 tbsp + 1 tsp commercially",
    "⅓ tsp vanilla",
  ])
    await expect(p.locator("#amounts")).toContainText(text);
  await expect(p.locator("#instructions")).toContainText("2 6-ounce ramekins");
  await expect(p.locator("#instructions")).toContainText("10–14 minutes");
  await expect(p.locator("#instructions")).toContainText("425°F");
  await p.locator("dialog").evaluate((d) => (d.scrollTop = 0));
  await p.screenshot({ path: "qa-portion-" + info.project.name + ".png" });
  for (const width of [320, 390, 768, 1280]) {
    await p.setViewportSize({ width, height: 800 });
    expect(
      await p
        .locator("dialog")
        .evaluate((x) => x.scrollWidth <= x.clientWidth + 1),
    ).toBe(true);
  }
  await p.evaluate(() => (window.print = () => {}));
  await click(p, "Print / PDF");
  await expect(p.locator("#print")).toContainText("Makes 2 cakes");
  await expect(p.locator("#print")).toContainText("2 oz semisweet");
  if (browserName === "chromium")
    await p.pdf({ path: "qa-lava.pdf", format: "Letter" });
  await p.getByText("Add selected to Groceries").click();
  await p.locator(".card").click();
  await expect(p.locator("#yield")).toHaveValue("12");
  await click(p, "Close");
  await click(p, "Shopping list");
  await expect(p.locator(".grocery").first()).toContainText("2 oz semisweet");
});
test("yield survives planning and reload", async ({ page: p }) => {
  await p.locator("#yield").fill("2");
  await click(p, "Plan meal");
  await expect(p.locator("[name=target]")).toHaveValue("2");
  await click(p, "Add to plan");
  await p.reload();
  await click(p, "Plan");
  await expect(p.locator(".scheduled")).toContainText("2 cakes");
  await p.locator(".scheduled .preview").click();
  await expect(p.locator("#yield")).toHaveValue("2");
  await click(p, "Close");
  await click(p, "Shop week");
  await expect(p.locator("dialog")).toContainText("2 oz semisweet");
});
test("invalid yields, reset and scaling math", async ({ page: p }) => {
  await p.locator("#yield").fill("0");
  await expect(p.getByText("Print / PDF")).toBeDisabled();
  await click(p, "Reset");
  await click(p, "Decrease yield");
  await expect(p.locator("#yield")).toHaveValue("11");
  await click(p, "Reset");
  await expect(p.locator("#amounts")).toContainText("12 oz semisweet");
  const result = await p.evaluate(async () => {
    const { portion } = await import("/portions.js");
    return portion(
      {
        serves: "4–6",
        items: [
          "1½ cups rice",
          "1 1/2 lb beef",
          "2–4 tbsp water",
          "1/2 tsp salt",
          "1 jar (24 oz) sauce",
          "1 tsp oil or 2 tbsp butter",
          "Salt to taste",
        ],
        steps: "Simmer 2 cups water for 10–12 minutes. Check 165°F.",
      },
      3,
    );
  });
  expect(result.items).toEqual([
    "¾ cup rice",
    "¾ lb beef",
    "1–2 tbsp water",
    "¼ tsp salt",
    "½ jar (24 oz) sauce",
    "½ tsp oil or 1 tbsp butter",
    "Salt to taste",
  ]);
  expect(result.steps).toBe(
    "Simmer 1 cup water for 10–12 minutes. Check 165°F.",
  );
});
