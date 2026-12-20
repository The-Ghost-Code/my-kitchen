# Kitchen Shelf

An installable recipe box and grocery list. Start with Recipes, open a meal and choose ingredients. The list icon skips straight to ingredient selection. Settings lets you change household avoidance terms and export or restore a backup.

## Phone

Open the HTTPS app in Safari on iPhone and use Share → Add to Home Screen, or in Chrome on Android choose Install app or Add to Home screen. Launch from the icon online once, then verify in airplane mode. Sign in if prompted. Use this installed copy consistently. Browser tabs, other devices and other hosts may have separate storage.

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
