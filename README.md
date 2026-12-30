# My Kitchen

An installable recipe box and grocery list. Start with Recipes, open a meal and choose ingredients. The list icon skips straight to ingredient selection. Settings lets you change household avoidance terms and export or restore a backup.

## Phone

Open [My Kitchen](https://the-ghost-code.github.io/my-kitchen/) in Safari on iPhone and use Share → Add to Home Screen, or in Chrome on Android choose Install app or Add to Home screen. Launch from the icon online once, then verify in airplane mode. Sign in if prompted. Use this installed copy consistently. Browser tabs, other devices and other hosts may have separate storage.

## Shopping

Create or select a list before adding ingredients. In All stores, use each item's dropdown to assign a store. Tap a store to shop only there. Swipe the row for more stores. Clear checked applies only to the current view. Adding while filtered assigns new items to that store. Otherwise the last assignment is reused for matching text. Quantities are part of the name. Change quantities using the pencil.

## Bring in family recipes

Paste one recipe at a time into Import, or select a text or Markdown file. For ChatGPT exports, unzip locally and select a conversations JSON file. Repeat for additional parts. The parser scans text in assistant messages with Ingredients headings. Review each result and save it before leaving the import session. It can miss recipes, include surrounding text or find alternative drafts. Use smaller files or paste manually for large archives. Keep private exports outside the repository.

Ask ChatGPT to format each recipe like this, with one ingredient per line and a separate line containing --- between recipes.

    Recipe title
    Serves 4
    30 minutes
    Ingredients
    1 cup white rice
    2 cups water
    Directions
    Follow the package instructions.

Avoidance checks are reminders. Review every ingredient, product, label, preparation method and cross-contact risk independently.

## Development

Use Node 24. Run npm ci, npx playwright install chromium webkit, then npm test. Run npm start and open http://127.0.0.1:8031/ locally. For another host, serve dist/ under HTTPS with index.html as the directory index. See [architecture](docs/architecture.md).

## Plan and cook

- Plan starts on Monday in local time. Choose Add meal on any day, search your saved recipes and confirm the date and meal. Favorites appear first. Use Move to change the day or meal, including across weeks. The × removes only that occurrence.
- Shop week collects ingredients for the displayed week. Review pantry items and quantities before adding to the active list. Identical lines are counted, not converted. If you change plans, review the existing shopping list manually.
- Export week to calendar downloads an all-day iCalendar file. It includes titles, meal slots and dates. It is a snapshot, not live synchronization.
- Open a recipe and use Print / PDF. Choose a printer or Save as PDF where available. On iPhone, expand the print preview, then share or save it to Files. Family notes are editable and stay off the printout.
- Cook includes US volume, weight and temperature conversions, rice ratios, doneness checks, sous vide and simple sides. Use a food thermometer. Check the original package and verify all ingredients for your family.

## Find something quick

Tap **Up to 30 min**, **31–60 min** or **Over 1 hour** in Recipes or the meal planner. Tap the selected range again to show all times. Use Total time for a specific maximum. The estimates include prep and required waits.

Search by any combination of title and ingredient words. Select Total time for a maximum elapsed time and fastest-first results. Use Dinner to exclude dips and sides. The planner also offers a maximum when adding a meal. Recipes without a time are excluded when a limit is set. Times are planning estimates beginning with the listed ingredients, including prepared components and thawed meat where indicated.

Inbox shows the 63 family recipes in the first intake. New ideas shows six additional suggestions. Start with Ginger Lime Turkey Rice Noodles for a quick dinner. Use the linked component recipe for homemade sauce, butter or pulled pork when you need to make it from scratch. Review substitutions and ingredient labels. The original bread-flour pretzel recipe contains wheat.

For future files ask Codex to refresh the Recipe Inbox. Browser imports check normalized titles and matching ingredients and steps, with review before saving. Edited versions need distinct titles. The family cookbook ships in the static app bundle. The repository and site are public. Keep raw inbox files, private notes, exports and backups out of Git.

## Change servings or batch size

Open a recipe, enter a yield or tap a shortcut. The control uses the recipe’s unit, such as servings, cakes or cookies. Ranges use the upper end as the starting count. A missing or text-only yield scales by batches. Reset restores the saved amount. Edit recipe changes the original. Adjusting the yield does not.

Print, Add selected and Plan meal use the displayed amounts. Each planned meal keeps its own yield, including when moved. To adjust an existing plan entry, tap Move and change Yield. Shop week uses those saved amounts.

Times refer to the original recipe. Follow the batch guidance, check doneness and allow extra time for additional trays. Review unusual free-text amounts, packaging, pan dimensions and seasonings manually. Separate quantities like oil for frying depend on the pan.

## Import groceries and add stores

In **Shopping list**, open **Import list** to upload a JSON file or paste JSON. Expand **Format and AI instructions** to download an example. For an AI-generated list, provide the example and ask it to return JSON only.

```json
{
  "format": "my-kitchen-shopping-v1",
  "items": [
    { "item": "Cranberries", "quantity": "2 bags", "store": "Target", "location": "South Hill" },
    { "item": "Painter’s tape", "store": "Home Depot" }
  ]
}
```

Only `item` is required on each row. Amounts are text, and a location needs a store name. Review the items before adding them to the current list. Selected new items with an unfamiliar store or branch add that option to the store menu.

## Bring a recipe from ChatGPT

Open **Recipes → AI prompt** and enter a dish. Review the ingredients to avoid, add any extra requests and tap **Copy ChatGPT prompt**. The builder also works with other AI assistants. Paste the prompt in your chat and copy the reply. Return to **Import recipe**, paste the reply into Recipe text and choose **Find recipes**. Review each draft and save.

The prompt uses your Kitchen Settings avoidance list. An empty list starts with suggested household restrictions. Changes in the builder apply to this prompt only. The default request is for two adults and two young children. Specify a different yield or cooking time in Extra requests. To format a recipe already discussed in a chat, leave the dish blank. Use signed-in HomeHub Kitchen for household sharing. Standalone My Kitchen saves to the current device.

Use **Add store** to enter a store and optionally a branch, then choose it from an item’s store menu or use its filter. Target, Dollar Store and Home Depot are included. Typing an item and pressing **Add** or Enter adds it directly. **Quick add** opens searchable history. Items whose names and amounts match reuse saved spelling and the last store when adding from **All stores**. New amounts stay separate.

## Schedule shopping

Choose a list and tap **Schedule**. Pick **Weekly** for one or more weekdays, **Monthly** for dates such as the 1st and 15th, or **One time** for a single trip. Choose a start date and save. Tap the schedule again to change or remove it. Months that lack a selected date skip that date.

Recurring lists keep the same items and stores. In standalone My Kitchen, checked items become available again on the next scheduled day. Removing an item also removes it from future trips. For a one-time list, **Finish & discard** asks for confirmation and keeps your history.

In HomeHub, the schedule belongs to this device. On the next shopping day, use **Start trip** to reset the shared checkmarks. My Lists and My Kitchen use the same recurrence rules and maintain separate lists.

Type a few letters for up to five suggestions from history and recipe ingredients. Tap one to add it, or use the arrow keys and Enter. **Add** and Enter without a highlighted suggestion use the typed text. Escape closes suggestions.

Quick add and autocomplete show product names such as Sharp Cheddar Cheese and 2% Milk. Shopping from a recipe or importing a list preserves the amounts supplied. Existing lists and recipe instructions retain their original wording.
