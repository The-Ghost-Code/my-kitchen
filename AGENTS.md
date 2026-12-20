# Kitchen Shelf

Maintain this file with each change to architecture, household workflows, or QA. Keep README.md and docs/architecture.md consistent.

- Run npm ci, npx playwright install chromium webkit, npm test. Serve locally with npm start. Only dist/ belongs on a static host.
- Read .agents/skills/kitchen-ui/SKILL.md for layout changes and .agents/skills/kitchen-qa/SKILL.md before shipping. Inspect phone and desktop screenshots.
- Preserve the single shopping list grouped by item store. Keep independent named lists available. Never silently merge quantities or infer a brand from a grocery name.
- Household starting preferences include corn, soy, nuts and wheat avoidance, limited dairy, homemade sauces, white rice, chickpea pasta and rice noodles. The list is incomplete. Never label meals safe. Preserve original ingredient details and require review before importing. Support Traeger and stovetop cooking.
- Never commit exports, backups, credentials or personal chats. Keep the importer local. Treat every imported string as untrusted. Maintain old backups and bump the scoped cache version on release.
- Preserve relative URLs for future HomeHub subpath hosting. The sibling fitness project has independent storage. Do not change sibling repositories as part of routine work.
