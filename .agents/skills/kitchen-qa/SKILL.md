---
name: kitchen-qa
description: Verify Kitchen Shelf releases, recipe import changes, allergy reminders, store filtering, offline behavior and data compatibility.
---

Run npm test against isolated browser profiles. Use synthetic recipes and chat exports only. Review the phone and desktop screenshots for clipped labels, missing photos and navigation overlap.

Test a flagged ingredient, an edited custom avoidance term, malformed files, escaped markup and a backup round trip. Confirm that only reviewed recipes persist. Assign items across stores and lists, filter, clear checked items, then re-add from history. Check untouched stores after reload. Verify offline reload after the service worker activates and verify a cache version bump when assets change.

Report actual engines and checks, distinguishing simulated phone tests from hardware. For release, manually check the installed app online and offline when a device is available.
