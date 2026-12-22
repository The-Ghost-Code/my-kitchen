const { test, expect } = require("@playwright/test");
const button = (page, name) => page.getByRole("button", { name, exact: true });
test.beforeEach(async ({ page }) => {
  page.on("pageerror", err => { throw err; });
  await page.goto("/");
  await button(page, "Shopping list").click();
});

test("one-tap add reuses history, store and spelling", async ({ page }) => {
  const input = page.getByLabel("Add an item");
  await input.fill("Cranberries");
  await button(page, "Add").click();
  await expect(page.locator(".grocery")).toHaveCount(1);
  await expect(input).toHaveValue("");
  await expect(input).not.toHaveAttribute("list");
  await page.getByLabel("Store for Cranberries").selectOption("Target");
  await input.fill("cranberries");
  await button(page, "Add").click();
  await expect(page.locator(".grocery")).toHaveCount(1);
  await page.getByLabel("Remove Cranberries", { exact: true }).click();
  await input.fill("CRANBERRIES");
  await input.press("Enter");
  await expect(page.getByLabel("Store for Cranberries")).toHaveValue("Target");
  const history = await page.evaluate(() => JSON.parse(localStorage.getItem("kitchen-shelf-v1")).history);
  expect(history.filter(x => x.toLowerCase() === "cranberries")).toEqual(["Cranberries"]);
});

test("custom stores, locations and reviewed import survive reload", async ({ page }, info) => {
  await button(page, "Add store").click();
  await page.getByLabel("Store name").fill("Ace Hardware");
  await page.getByLabel("Location (optional)").fill("Downtown");
  await button(page, "Save store").click();
  await button(page, "Import list").click();
  await page.getByLabel("Paste shopping JSON").fill("{");
  await button(page, "Review items").click();
  await expect(page.getByRole("alert")).toContainText("valid JSON");
  const file = { format: "my-kitchen-shopping-v1", items: [
    { item: "Painter’s tape", quantity: "2 rolls", store: "Ace Hardware", location: "Downtown" },
    { item: "Orange juice", store: "target", location: "South Hill" },
    { item: "Gift bags", store: "Dollar Store" },
    { item: "Wheat flour", store: "Target" },
  ] };
  await page.getByLabel("Shopping JSON file").setInputFiles({
    name: "shopping.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(file)),
  });
  await button(page, "Review items").click();
  await expect(page.getByRole("checkbox", { name: /Wheat flour/ })).not.toBeChecked();
  await page.screenshot({ path: "qa-shopping-import-" + info.project.name + ".png" });
  await button(page, "Add selected to Groceries").click();
  await expect(page.locator(".grocery")).toHaveCount(3);
  await expect(page.getByLabel("Store for 2 rolls Painter’s tape")).toHaveValue("Ace Hardware · Downtown");
  await page.reload();
  await button(page, "Shopping list").click();
  await button(page, "Target · South Hill").click();
  await expect(page.locator(".grocery")).toHaveCount(1);
  await expect(page.getByLabel("Store for Orange juice")).toHaveValue("Target · South Hill");
  await page.screenshot({ path: "qa-shopping-stores-" + info.project.name + ".png" });
});
