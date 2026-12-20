import { cookbook } from "./cookbook.js";
import { ideas } from "./ideas.js";
import { duplicate } from "./discovery.js";
import { recipes } from "./data.js";
import { uid } from "./planner.js";
const rice =
  "Bring 2 cups water to a boil for 1 cup long-grain white rice. Stir in rice, cover and simmer on low for 15–18 minutes until tender. Rest covered off heat for 5 minutes. Use package ratios for other varieties.";
const directions = [
  [
    rice,
    "While rice cooks, pat chicken dry and pound to ½ inch thick. Rub with salt and the zest of the lemon. Wash hands and clean the prep surface.",
    "Heat oil in a skillet over medium heat. Sear 5–7 minutes per side until golden. Check each piece at the thickest point for 165°F. Lower heat and continue cooking if needed.",
    "Rest 5 minutes. Slice across the grain. Spoon over fluffed rice and finish with lemon juice and chopped parsley.",
  ],
  [
    "Dice tomatoes and mince garlic. Heat oil over medium-low heat. Stir garlic for 30 seconds until fragrant, before it browns.",
    "Add tomatoes and salt. Simmer uncovered for 12–15 minutes, crushing with a spoon until the sauce leaves a trail when stirred.",
    "Meanwhile boil penne according to its package. Stir often and taste 2 minutes early. Drain when tender but still firm, reserving ½ cup pasta water.",
    "Warm chickpeas in sauce for 2–3 minutes. Toss with pasta and torn basil. Add reserved water one tablespoon at a time until sauce coats the penne.",
  ],
  [
    "Slice carrots thinly, grate ginger and prepare rice noodles using the package timing. Drain while springy.",
    "Pat a 1-inch steak dry and salt both sides. Heat 1 tbsp oil in a heavy skillet over medium-high heat. Sear about 3 minutes per side, then lower heat and turn until the center reaches 145°F. Rest for at least 3 minutes.",
    "Heat remaining oil. Stir-fry broccoli and carrots 4–6 minutes until bright and tender-crisp. Add ginger for 30 seconds.",
    "Slice steak thinly across the grain. Toss with noodles and vegetables for 1–2 minutes. Finish with lime juice.",
  ],
  [
    "Rinse fresh berries under running water, drain and pat dry. Hull strawberries and cut fruit into pieces appropriate for your children.",
    "Divide yogurt into four bowls, ½ cup each. Swirl in a few mashed berries and top with the rest. Serve cold.",
  ],
  [
    "Preheat the Traeger to 425°F with lid closed. Dice potatoes into ¾-inch cubes. Toss with half the oil, rosemary and salt. Spread in one layer on a rimmed sheet pan.",
    "Roast 10 minutes. Pat thighs dry and coat with remaining seasonings and oil. Turn potatoes and nestle chicken between them.",
    "Close the lid and roast another 25–30 minutes. Probe each thigh for 165°F. Potatoes should be golden and fork-tender. If chicken finishes first, move it to a clean plate while the potatoes crisp.",
    "Rest chicken for 5 minutes before slicing.",
  ],
  [
    rice,
    "While rice cooks, preheat the Traeger to 400°F with lid closed. Divide salmon into four equal portions, check for bones, pat dry and brush with oil and salt.",
    "Grill skin down with lid closed. Start checking at 10 minutes. A 1-inch fillet often takes 12–16 minutes. Confirm 145°F at the thickest point.",
    "Slice cucumber and avocado. Divide rice between bowls, flake salmon on top and finish with vegetables and lime juice.",
  ],
];
const desserts = [
  {
    title: "Strawberry Banana Soft Serve",
    time: 5,
    items: [
      "2 cups frozen sliced strawberries",
      "1 ripe banana",
      "½ cup plain Greek yogurt",
    ],
    steps: [
      "Use frozen fruit labeled ready to eat. Follow any package cooking instructions first and chill completely before blending.",
      "Peel and slice the banana. Blend it with yogurt in a food processor until smooth, about 20 seconds.",
      "Pulse in frozen strawberries in two batches. Scrape down the sides with the motor off. Blend 30–60 seconds until thick and spoonable. If the blade stalls, let the berries soften for 3 minutes.",
      "Scoop immediately or freeze in a shallow dish for 15 minutes for a firmer texture.",
    ],
  },
  {
    title: "Chocolate Greek Yogurt Mousse",
    time: 25,
    items: [
      "2 cups plain Greek yogurt",
      "3 tbsp unsweetened cocoa powder",
      "1 tbsp pure maple syrup",
      "½ cup raspberries",
    ],
    steps: [
      "Sift cocoa into a bowl. Whisk with maple syrup and 2 tbsp of the yogurt for 30 seconds to make a smooth paste.",
      "Fold in remaining yogurt. Whisk briskly for 1 minute until glossy. Taste before adding any more sweetener.",
      "Spoon into four cups and chill for 20 minutes. Rinse and dry raspberries and add just before serving. Expect a dense, creamy texture.",
    ],
  },
];
export function prepare(db) {
  if (db.libraryVersion !== 2) {
    for (const r of db.recipes) {
      const original = recipes[r.photo];
      if (
        original &&
        r.title === original.title &&
        r.steps === original.steps &&
        JSON.stringify(r.items) === JSON.stringify(original.items)
      )
        r.steps = directions[r.photo].join("\n");
    }
    desserts.forEach((d, i) => {
      if (!db.recipes.some((r) => r.title === d.title))
        db.recipes.push({
          ...d,
          steps: d.steps.join("\n"),
          meal: "Dessert",
          method: "No cook",
          serves: 4,
          photo: 6 + i,
        });
    });
    db.libraryVersion = 2;
  }
  // Record each processed ID, including skipped matches, so a deletion stays deleted.
  const installed = new Set(
    Array.isArray(db.installedRecipes) ? db.installedRecipes : [],
  );
  for (const r of [...ideas, ...cookbook]) {
    if (installed.has(r.id)) continue;
    installed.add(r.id);
    if (
      !db.recipes.some((other) => other.id === r.id) &&
      !duplicate(r, db.recipes)
    )
      db.recipes.push({ ...r, items: [...r.items] });
  }
  db.installedRecipes = [...installed];
  const seen = new Set();
  for (const r of db.recipes) {
    if (
      typeof r.id !== "string" ||
      !/^[a-zA-Z0-9-]{1,80}$/.test(r.id) ||
      seen.has(r.id)
    )
      r.id = uid();
    seen.add(r.id);
  }
  db.plan ??= [];
  return db;
}
