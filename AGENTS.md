# My Kitchen

Maintain this file with each change to architecture, household workflows, or QA. Keep README.md and docs/architecture.md consistent.

- Run npm ci, npx playwright install chromium webkit, npm test. Serve locally with npm start. Only dist/ belongs on a static host.
- Read .agents/skills/kitchen-ui/SKILL.md for layout changes and .agents/skills/kitchen-qa/SKILL.md before shipping. Inspect phone and desktop screenshots.
- Preserve the single shopping list grouped by item store. Keep independent named lists available. Never silently merge quantities or infer a brand from a grocery name.
- Household starting preferences include corn, soy, nuts and wheat avoidance, limited dairy, homemade sauces, white rice, chickpea pasta and rice noodles. The list is incomplete. Never label meals safe. Preserve original ingredient details and require review before importing. Support Traeger and stovetop cooking.
- Never commit exports, backups, credentials or personal chats. Keep the importer local. Treat every imported string as untrusted. Maintain old backups and bump the scoped cache version on release.
- Preserve relative URLs for future HomeHub subpath hosting. The sibling fitness project has independent storage. Do not change sibling repositories as part of routine work.
- Keep recipe IDs stable across edits and plan entries anchored to local dates. Test moves, deleted recipes, restore, calendar exports and grouped weekly groceries. Keep family notes out of print and calendar files.
- Verify food safety against primary sources, distinguish weight from volume and check the actual print rendering after recipe layout changes.

## Recipe Inbox

Use .agents/skills/kitchen-inbox/SKILL.md whenever recipes arrive. Compare archives and text with the installed collection. Keep the private inventory in Recipe Inbox/.intake.json and include new family meal ideas for genuinely new batches. Keep stable recipe IDs and track corrections without overwriting device edits. Never commit the raw inbox. Reviewed recipe content in dist is part of the app and will be visible to anyone who can access a deployment.
- The GitHub repository and Pages site are public. Publish only dist/ with git subtree push --prefix dist origin gh-pages. Check staged data for private details and verify the deployed app under /my-kitchen/.
- Derive servings from the original recipe each time. Preserve plan-specific target yields and checkbox choices. Check a two-cake lava batch, timing, measurements, print, shopping and old plan records when changing portion logic.
- Keep shopping imports local and require item review. Preserve store names and optional branch labels in backups. Test direct add, history reuse, custom stores and import before publishing shopping changes.
- Keep shopping recurrence aligned with My Lists in HomeHub's shared/vendor/lists-v1/model.js. Test multiple days, missed dates, one-time disposal, store retention and optional autocomplete. Preserve the shared adapter's list IDs and device-specific schedule behavior.
- Derive Quick add and autocomplete product names from history and recipe ingredients. Preserve percentages, brands and original quantities on recipe, import and shopping records.
- Keep ChatGPT paste imports local until review. Test meal, method, yield, time, notes and multi-recipe imports. Keep private recipes in the ignored inbox or the signed-in household.
- Use the same elapsed-time ranges in Recipes and Plan. Test boundaries at 30 and 60 minutes, custom limits and unknown times.
- Keep the AI prompt builder local. Use the current household avoidance list, show temporary edits before copying, and test the prompt against the recipe importer. Keep the output format compatible with review and duplicate checks.
