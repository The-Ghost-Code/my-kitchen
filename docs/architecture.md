# Runtime and integration

The deployable application is the static dist directory. There is no build step, analytics, model call or server-side database. The local server is for loopback development. The manifest and service worker resolve relative to their deployed directory. The worker caches the app shell and bundled images and retires only its own scope's old caches. Increment the version in sw.js whenever assets change. Close existing clients to activate a waiting release.

## Data flow

- data.js seeds six editable examples on first use, defines stores and methods and checks a small keyword dictionary. Custom terms use literal substring matching. False positives and omissions are expected.
- import.js parses text or ChatGPT mapping nodes and validates backups. app.js displays drafts in memory and writes only explicitly saved recipes. The complete conversation file is never persisted by the app. Parsing runs on the UI thread.
- app.js owns the DOM, events and localStorage key kitchen-shelf-v1. State includes recipes, named lists with active index, history, preferences keyed by lowercase item text, and comma-separated avoid terms. Each item has a name, done flag and optional store. Missing stores display as Unassigned. Matching ignores case and preserves quantity. A checked duplicate reopens. Different quantities remain separate. Store filters affect clearing checked items. Tabs refresh on storage events. Concurrent edits can overwrite each other.
- Export serializes the state as plain JSON. Restore validates before confirmed replacement. Back up before changing origin, browser profile or device. Clearing website data removes local records.

## HomeHub

Serve dist under a dedicated path such as /kitchen/ on a trusted HTTPS origin. Link from the hub beside fitness. Keep the trailing slash and prevent the parent worker from overriding child assets. The Raspberry Pi and phone initially hold independent copies. Transfer with a backup. For live sync, define a household access boundary, stable record IDs, revisions, offline change queue and conflict tests before introducing a shared API. No Pi or live sync is configured.

## Assets

meals.png is a generated six-photo sheet. The photo index selects a cell. The icons.svg subset comes from lucide-static under the accompanying license. Icons for installation are local PNGs.
