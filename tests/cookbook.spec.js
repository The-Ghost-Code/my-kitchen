const { test, expect } = require("@playwright/test");
test.beforeEach(async ({ page }) => {
  await page.goto("/");
});
test("duration ranges work with search and meal planning", async ({page:p},info) => {
  const select = name => p.getByRole("button",{name,exact:true}).click();
  await p.getByLabel("Search",{exact:true}).fill("chicken");
  await select("Up to 30 min");
  const times = async () => p.locator("article .meta").allTextContents();
  expect((await times()).every(x=>/^\d+ min/.test(x)&&parseInt(x)<=30)).toBe(true);
  await select("31–60 min");
  await expect(p.locator("article").first()).toBeVisible();
  await p.screenshot({path:"qa-duration-"+info.project.name+".png"});
  await select("Over 1 hour");
  await expect(p.locator("article").first()).toBeVisible();
  expect((await times()).every(x=>x.includes("hr"))).toBe(true);
  await select("Over 1 hour");
  await expect(p.getByLabel("Maximum total time")).toHaveValue("0");
  await select("Plan");
  await p.getByText("Add meal").first().click();
  await select("Over 1 hour");
  await expect(p.locator("#choices")).toContainText("Traeger Smoked Citrus Braised Pork");
  await select("Up to 30 min");
  await expect(p.locator("#choices")).not.toContainText("Traeger Smoked Citrus Braised Pork");
});
test("library coverage and time search", async ({ page: p }, info) => {
  const cards = p.locator("article");
  await p.getByRole("button", { name: "Inbox", exact: true }).click();
  await expect(cards).toHaveCount(63);
  await p.getByLabel("Search", { exact: true }).fill("chicken potato soup");
  await expect(cards).toHaveCount(1);
  await p.getByLabel("Maximum total time").selectOption("45");
  await expect(cards).toHaveCount(0);
  await p.getByLabel("Maximum total time").selectOption("60");
  await expect(cards).toHaveCount(1);
  await p.getByLabel("Search", { exact: true }).fill("");
  await p.getByRole("button", { name: "New ideas" }).click();
  await expect(cards).toHaveCount(6);
  await p.getByLabel("Maximum total time").selectOption("20");
  await expect(cards).toHaveCount(2);
  await expect(cards.first()).toContainText("Strawberry");
  await p.screenshot({ path: "qa-ideas-" + info.project.name + ".png" });
  await p.getByRole("button", { name: "Dinner", exact: true }).click();
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText("Turkey");
  await p.getByText("Plan", { exact: true }).click();
  await p.getByText("Add meal").first().click();
  await p.locator("#findMeal").fill("turkey lime");
  await p.getByLabel("Maximum total time").selectOption("15");
  await expect(p.locator("#choices")).toHaveText("No recipes found.");
  await p.getByLabel("Maximum total time").selectOption("20");
  await expect(p.locator("#choices button")).toHaveCount(1);
});
test("recipe edits, deletes and duplicate guard survive reload", async ({
  page: p,
}) => {
  await p.getByText("Buttery Soft Pretzel Bites", { exact: true }).click();
  await expect(p.locator("#pick input").first()).not.toBeChecked();
  await p.getByText("Edit recipe").click();
  await p.locator("[name=title]").fill("Creamy cheddar-rice!");
  await p.getByText("Save recipe").click();
  await expect(p.locator("#toast")).toContainText("Already saved");
  await p.locator("[name=title]").fill("Original pretzels");
  await p.getByText("Save recipe").click();
  await p.reload();
  await expect(p.locator("article")).toHaveCount(77);
  await p.getByText("Original pretzels").click();
  p.once("dialog", (d) => d.accept());
  await p.getByText("Delete", { exact: true }).click();
  await p.reload();
  await expect(p.locator("article")).toHaveCount(76);
});
test("catalog has shopping lists, durations, yields and distinct entries", async ({
  page: p,
}) => {
  const failures = await p.evaluate(async () => {
    const { cookbook } = await import("/cookbook.js"),
      { ideas } = await import("/ideas.js"),
      { duplicate } = await import("/discovery.js");
    const all = [...cookbook, ...ideas];
    return all
      .filter(
        (r, i) =>
          !r.method ||
          !r.meal ||
          !r.time ||
          !r.serves ||
          !r.steps.trim() ||
          r.items.length < 2 ||
          r.items.some((x) => !x.trim()) ||
          duplicate(r, all.slice(0, i)),
      )
      .map((r) => r.title);
  });
  expect(failures).toEqual([]);
});
test("personalized prompt uses saved restrictions and copies a local draft", async ({page:p},info) => {
  const click = name => p.getByRole("button",{name,exact:true}).click();
  await click("Settings");
  await p.locator("#avoid").fill("Corn, Soy, Nuts, Wheat, Sesame");
  await click("Save preferences");
  await click("AI prompt");
  await p.getByLabel("What do you want to make?").fill("ravioli");
  await expect(p.locator("#prompt-avoid")).toHaveValue("Corn, Soy, Nuts, Wheat, Sesame");
  await p.locator("#prompt-avoid").fill("Corn, Soy, Nuts, Wheat, Sesame, egg");
  await p.locator("#prompt-extra").fill("No ricotta, 30 minutes");
  await p.evaluate(() => Object.defineProperty(navigator,"clipboard",{
    configurable:true, value:{writeText:async text => {window.copiedPrompt=text;}}
  }));
  await click("Copy ChatGPT prompt");
  await expect(p.locator("#prompt-status")).toContainText("Copied");
  const prompt = await p.evaluate(()=>window.copiedPrompt);
  expect(prompt).toContain("Create a recipe for ravioli.");
  expect(prompt).toContain("Corn, Soy, Nuts, Wheat, Sesame, egg");
  expect(prompt).toContain("No ricotta, 30 minutes");
  expect(prompt).toContain("Ingredients\n");
  expect(prompt).toContain("Directions\n");
  expect(prompt).toContain("Total time:");
  await p.screenshot({path:"qa-prompt-"+info.project.name+".png"});
  for (const width of [320,390,768,1280]) {
    await p.setViewportSize({width,height:800});
    expect(await p.locator("dialog").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  }
  await click("Import recipe");
  await p.locator("#paste").fill("Recipe: Potato pockets\nMeal: Dinner\nMethod: Stovetop\nYield: 4\nTotal time: 30 minutes\nIngredients\n2 potatoes\nDirections\nBoil until tender.\nNotes:\nServe warm.");
  await click("Find recipes");
  await click("Review");
  await expect(p.locator("[name=familyNotes]")).toHaveValue("Serve warm.");
  await click("Save recipe");
  await expect(p.getByText("Potato pockets",{exact:true})).toBeVisible();
  await click("Settings");
  await expect(p.locator("#avoid")).toHaveValue("Corn, Soy, Nuts, Wheat, Sesame");
});
test("phone recipe format retains metadata and notes across a multi-recipe import", async ({page:p},info) => {
  await p.getByText("Import",{exact:true}).click();
  await p.getByText("Get a recipe from ChatGPT").click();
  await expect(p.locator("#chat-prompt")).toHaveValue(/Total time/);
  await p.screenshot({path:"qa-chat-"+info.project.name+".png"});
  const recipe = "Recipe: Potato filling\nMeal: Dinner\nMethod: Stovetop\nYield: 30–40 pieces\nTotal time: 45 minutes\nIngredients\n1 cup potatoes\nDirections\nMash the potatoes.\nNotes:\nServe warm.";
  const sauce = "Recipe: Lemon sauce\nMeal: Sauce\nMethod: No cook\nYield: 4\nTotal time: 5 minutes\nIngredients\n1 lemon\nDirections\nSqueeze lemon.";
  await p.locator("#paste").fill(recipe+"\n---\n"+sauce);
  await p.getByText("Find recipes").click();
  await expect(p.locator("dialog .row")).toHaveCount(2);
  await p.getByText("Review",{exact:true}).first().click();
  await expect(p.locator("[name=serves]")).toHaveValue("30–40 pieces");
  await expect(p.locator("[name=familyNotes]")).toHaveValue("Serve warm.");
  await expect(p.locator("[name=steps]")).toHaveValue("Mash the potatoes.");
  await p.getByText("Save recipe").click();
  await p.getByText("Review",{exact:true}).click();
  await expect(p.locator("[name=meal]")).toHaveValue("Sauce");
  await expect(p.locator("[name=method]")).toHaveValue("No cook");
  await p.getByText("Save recipe").click();
  await p.reload();
  await expect(p.getByText("Lemon sauce",{exact:true})).toBeVisible();
  await expect(p.getByText("Potato filling",{exact:true})).toBeVisible();
});
test("imports skip exact repeats and unknown times stay out of quick meals", async ({
  page: p,
}) => {
  const text =
    "House soup\nIngredients\n1 cup water\nDirections\nSimmer until hot.";
  await p.getByText("Import", { exact: true }).click();
  await p.locator("#paste").fill(text + "\n---\n" + text);
  await p.getByText("Find recipes").click();
  await expect(p.locator("dialog .row")).toHaveCount(1);
  await p.getByText("Review", { exact: true }).click();
  await p.getByText("Save recipe").click();
  await expect(p.getByText("House soup", { exact: true })).toBeVisible();
  await p.getByText("Import", { exact: true }).click();
  await p.locator("#paste").fill(text);
  await p.getByText("Find recipes").click();
  await expect(p.locator("#feedback")).toContainText("Already saved");
  await p.getByLabel("Close", { exact: true }).click();
  await p.getByLabel("Maximum total time").selectOption("120");
  await expect(p.getByText("House soup", { exact: true })).toHaveCount(0);
});
test("ingredient shopping and linked sauce recipe", async ({
  page: p,
}, info) => {
  await p.getByRole("button", { name: "Inbox", exact: true }).click();
  await p.screenshot({ path: "qa-inbox-" + info.project.name + ".png" });
  await p.getByText("Homemade Worcestershire Burgers", { exact: true }).click();
  await p.getByText("Open Homemade Worcestershire Style Sauce").click();
  await expect(p.locator("#pick")).toContainText("Apple cider vinegar");
  await p.getByText("Add selected to Groceries").click();
  await p.getByText("Shopping list", { exact: true }).click();
  await expect(p.locator(".grocery").first()).toContainText(
    "Apple cider vinegar",
  );
});
