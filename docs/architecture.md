# My Kitchen runtime and integration

The deployable application is the static dist directory. There is no build step, analytics, model call or server-side database. The local server is for loopback development. The manifest and service worker resolve relative to their deployed directory. The worker caches the app shell and bundled images and retires only its own scope's old caches. Increment the version in sw.js whenever assets change. Close existing clients to activate a waiting release.

## Data flow

- data.js seeds six editable examples on first use, defines stores and methods and checks a small keyword dictionary. Custom terms use literal substring matching. False positives and omissions are expected.
- import.js parses text or ChatGPT mapping nodes and validates backups. app.js displays drafts in memory and writes only explicitly saved recipes. The complete conversation file is never persisted by the app. Parsing runs on the UI thread.
- app.js owns the DOM, events and localStorage key kitchen-shelf-v1. Keep the original key and service worker cache prefix across branding changes to retain data and retire outdated assets. State includes recipes, named lists with active index, history, preferences keyed by lowercase item text, and comma-separated avoid terms. Each item has a name, done flag and optional store. Missing stores display as Unassigned. Matching ignores case and preserves quantity. A checked duplicate reopens. Different quantities remain separate. Store filters affect clearing checked items. Tabs refresh on storage events. Concurrent edits can overwrite each other.
- Export serializes the state as plain JSON. Restore validates before confirmed replacement. Back up before changing origin, browser profile or device. Clearing website data removes local records.

## HomeHub

Serve dist under a dedicated path such as /kitchen/ on a trusted HTTPS origin. Link from the hub beside fitness. Keep the trailing slash and prevent the parent worker from overriding child assets. The Raspberry Pi and phone initially hold independent copies. Transfer with a backup. For live sync, define a household access boundary, stable record IDs, revisions, offline change queue and conflict tests before introducing a shared API. No Pi or live sync is configured.

## Assets

meals.png is a generated six-photo sheet. The photo index selects a cell. The icons.svg subset comes from lucide-static under the accompanying license. Icons for installation are local PNGs.

## Planning and cooking

library.js upgrades existing backups and storage in memory before rendering. It adds stable recipe IDs and seeds two dessert examples once. Existing customized instructions are retained. The next save persists the upgrade. planner.js references recipes by ID with one unique occurrence per entry (id, recipe, day, slot). Dates are local YYYY-MM-DD. Monday starts the display week. Restore checks references and date validity. Deleting a recipe removes its occurrences after confirmation.

Calendar files use stable occurrence UIDs and exclusive end dates. HomeHub can import the snapshot as all-day VEVENTs. A future shared API must reconcile edits and deletions independently. Weekly shopping uses exact case-insensitive ingredient lines with explicit batch counts. The list remains independent after adding.

guide.js owns the offline cooking references and unit conversion groups. The print stylesheet isolates one escaped recipe in the browser print dialog. Family notes remain in local storage and backups, outside the printed recipe and calendar export.

## Family cookbook

The first intake reconciled 79 recipe files (including ZIP members) to 63 recipes. There were eight archive copies in the family and Thanksgiving bundles, a duplicate mousse, a duplicate potato soup and six overlapping Thanksgiving text/Markdown pairs. The baked pork taquitos retain a frying note. Related recipes with distinct ingredients remain separate, including cocoa and melted chocolate mousses. The private digest-to-recipe mapping stays in the ignored inbox.

cookbook.js holds the reviewed entries and ideas.js the original suggestions. library.js installs missing IDs once. installedRecipes is retained in backups even after deletion. Existing recipe IDs and titles take precedence. discovery.js normalizes spelling, case and punctuation for duplicate checks, matches search words and provides the shared total-time picker. Durations are estimates, including required waits and excluding optional prep-ahead variants. Cookbooks are bundled client-side and visible to anyone with site access. Personal originals and inventory are excluded.
GitHub Pages serves the root of the gh-pages branch, built from dist/ with git subtree. The main branch is public source. Never include private inbox content or device data in either branch.

## Portion scaling

dist/portions.js derives a temporary recipe from the unchanged original. It parses common ranges, decimal and mixed fractions, scales measured ingredients and recognized amounts in directions, and keeps time and temperature separate. Yield ranges use the high endpoint. A missing numeric yield uses one batch. Free-text parsing is heuristic. Avoid changing cooking temperatures or multiplying cook times by the portion ratio. Individual plan entries can carry a numeric target. Records without one use the original recipe. Plan previews, weekly shopping and printing resolve the same recipe ID and amounts.

## Shopping imports and locations

`shopping.js` validates the versioned JSON input before the app displays its review. Import opens the file locally and applies only selected rows to the current list. Custom stores are optional records in backups with a name and location. Existing item store strings remain valid. New branch labels use the store name and branch separated by a middle dot for grouping and filtering. Duplicate item checks normalize whitespace and case while preserving amount text and saved spelling.

## Shopping schedules

The date helpers and listDue in dist/list-schedule.js come from HomeHub's vendored My Lists v1 model. Keep these functions aligned with that source. trips.js uses the same repeat, start, days, end and skip semantics. Kitchen adds current to record the latest processed date. Standalone list schedules are optional in backups. At startup and on local day changes, a new occurrence resets checkmarks once. One-time completion requires explicit confirmation.

HomeHub's hosted adapter persists shopping items and list names. The hosted schedule uses device storage keyed by list ID. Start trip submits shared checkmark changes through the existing adapter. My Lists personal checklists remain separate. Autocomplete uses the existing history and ingredient catalog, prioritizes prefix matches and excludes active items.

The quick catalog in shopping.js derives deduplicated product names from raw history and recipe items at render time. It uses a saved store for the product or falls back to the original measured entry's store. Quantity cleanup applies only to suggestions and the Quick add browser. Free-text ingredient parsing is approximate.

The ChatGPT prompt in import.js produces plain text with explicit metadata and separate notes. A line of three hyphens separates recipes. The shared Kitchen accepts the relative query ?tab=recipes&import=1 to open the review workflow. Only the saved recipe is sent through the existing adapter. Raw pasted text stays in the browser.

The shared time picker in discovery.js uses positive minute limits, zero for any time and two range options for 31–60 and over 60 minutes. Recipes and the meal planner sort timed results from shortest to longest and exclude unknown durations when filtering.

The recipe prompt builder uses the same fields in Recipes and Import. The pure recipePrompt function in import.js creates a plain-text request from the dish, current avoidance terms and optional notes. The draft lives in the dialog and uses the clipboard only on an explicit copy action. Settings and shared records are unaffected by temporary edits. The app makes no AI requests. A pasted reply follows the regular review and save workflow.
