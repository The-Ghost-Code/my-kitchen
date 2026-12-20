const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
test.beforeEach(async ({ page: p }) => {
  p.on("pageerror", (e) => {
    throw e;
  });
  await p.goto("/");
});
test("plan, move, reload, calendar and weekly groceries", async ({
  page: p,
}, info) => {
  await click(p, "Plan");
  await p.getByText("Add meal").first().click();
  await p.locator("#findMeal").fill("lemon");
  await p.locator("#choices button").first().click();
  const monday = await p.locator("[name=day]").inputValue();
  await click(p, "Add to plan");
  await click(p, "Move");
  const next = new Date(monday + "T12:00:00Z");
  next.setUTCDate(next.getUTCDate() + 2);
  const day = next.toISOString().slice(0, 10);
  await p.locator("[name=day]").fill(day);
  await click(p, "Move meal");
  await p.reload();
  await click(p, "Plan");
  await expect(p.locator(".day").nth(2)).toContainText("Lemon Herb");
  await p.screenshot({ path: "qa-plan-" + info.project.name + ".png" });
  const download = p.waitForEvent("download");
  await click(p, "Export week to calendar");
  const ics = fs.readFileSync(await (await download).path(), "utf8");
  expect(ics).toContain("DTSTART;VALUE=DATE:" + day.replaceAll("-", ""));
  expect(ics).toContain("Dinner - Lemon Herb Chicken & Rice");
  await p.locator(".scheduled .preview").click();
  await click(p, "Plan meal");
  await p.locator("[name=day]").fill(monday);
  await click(p, "Add to plan");
  await click(p, "Shop week");
  await p.getByText("Add selected to Groceries").click();
  await expect(p.locator(".grocery").first()).toContainText(
    "2 × 1 lb chicken breast",
  );
  await click(p, "Plan");
  await p.locator(".scheduled .square").first().click();
  await expect(p.locator(".scheduled")).toHaveCount(1);
  await click(p, "Next week");
  await expect(p.locator(".scheduled")).toHaveCount(0);
});
test("kitchen measures and guides", async ({ page: p }) => {
  await click(p, "Cook");
  const result = p.locator("#answer");
  await expect(result).toHaveText("8 fl oz");
  await p.locator("#amount").fill("1 1/2");
  await p.locator("#to").selectOption("tbsp");
  await expect(result).toHaveText("24 tbsp");
  await p.locator("#kind").selectOption("Weight");
  await p.locator("#amount").fill("16");
  await p.locator("#to").selectOption("lb");
  await expect(result).toHaveText("1 lb");
  await p.locator("#kind").selectOption("Temperature");
  await p.locator("#amount").fill("212");
  await expect(result).toHaveText("100 °C");
  await p.getByText("Rice · water ratios & timing").click();
  await expect(p.locator("table")).toContainText("Short-grain white");
  await p.getByText("Sous vide · steak and chicken").click();
  await expect(p.getByText(/Preheat the bath/)).toBeVisible();
});
test("print only one recipe", async ({ page: p, browserName }) => {
  await p.getByText("Lemon Herb Chicken & Rice").click();
  await p.evaluate(() => (window.print = () => (window.printRequested = true)));
  await click(p, "Print / PDF");
  expect(await p.evaluate(() => window.printRequested)).toBe(true);
  await p.emulateMedia({ media: "print" });
  await expect(p.locator("#print")).toBeVisible();
  await expect(p.locator("#print")).toContainText("165°F");
  await expect(p.locator("dialog")).toBeHidden();
  if (browserName === "chromium")
    await p.pdf({ path: "qa-recipe.pdf", format: "Letter" });
});
test("old recipes survive migration and desserts stay deleted", async ({
  page: p,
}) => {
  await p.evaluate(() => {
    const old = {
      active: 0,
      lists: [{ name: "Home", items: [] }],
      recipes: [
        {
          title: "Family dinner",
          meal: "Dinner",
          time: 12,
          serves: 4,
          steps: "My directions",
          items: ["rice"],
        },
      ],
      history: [],
      avoid: "Corn",
    };
    localStorage.setItem("kitchen-shelf-v1", JSON.stringify(old));
  });
  await p.reload();
  await p.getByText("Family dinner").click();
  await expect(p.locator("dialog")).toContainText("My directions");
  await click(p, "Close");
  await p.getByText("Chocolate Greek Yogurt Mousse").click();
  p.once("dialog", (d) => d.accept());
  await click(p, "Delete");
  await p.reload();
  await expect(p.locator("article")).toHaveCount(71);
});
test("family notes, custom ingredient and edited recipe links", async ({
  page: p,
}) => {
  await click(p, "Settings");
  await p.locator("#avoid").fill("Banana");
  await click(p, "Save preferences");
  await p.getByText("Strawberry Banana Soft Serve").click();
  await expect(p.locator("#pick input").nth(1)).not.toBeChecked();
  await click(p, "Plan meal");
  await click(p, "Add to plan");
  await p.locator(".scheduled .preview").click();
  await click(p, "Edit recipe");
  await p.locator("[name=title]").fill("Berry cups");
  await p
    .locator("[name=familyNotes]")
    .fill("Try <b>extra berries</b> next time");
  await click(p, "Save recipe");
  await click(p, "Plan");
  await expect(p.locator(".scheduled")).toContainText("Berry cups");
  await p.locator(".scheduled .preview").click();
  await expect(p.locator("dialog")).toContainText(
    "Try <b>extra berries</b> next time",
  );
});
test("reject dangling calendar references without replacing data", async ({
  page: p,
}) => {
  await click(p, "Settings");
  const file = {
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        recipes: [],
        lists: [{ name: "Test", items: [] }],
        active: 0,
        avoid: "",
        history: [],
        plan: [{ id: "bad", day: "2027-01-01", recipe: "gone", slot: "Lunch" }],
      }),
    ),
  };
  await p.locator("#restore").setInputFiles(file);
  await expect(p.locator("#toast")).toContainText("Unable to restore");
  await click(p, "Close");
  await expect(p.locator("article")).toHaveCount(77);
});
