import { meals, methods } from "./data.js";

export function recipePrompt({ dish, avoid, extra = "" }) {
  const request = dish.trim()
    ? "Create a recipe for " + dish.trim() + "."
    : "Format the final recipe from this conversation for My Kitchen.";
  const restrictions = avoid.trim()
    ? "Avoid these ingredients and their derivatives throughout the recipe, including sauces, seasonings and toppings: " + avoid.trim() + "."
    : "Ask about allergies before suggesting ingredients.";
  return `${request}

${restrictions}
Treat these restrictions as mandatory. Check for hidden sources in packaged foods. Flag labels and cross-contact risks for me to verify. Never claim a recipe or brand is allergy-safe. If a requested ingredient conflicts, offer a suitable substitution and explain it in Notes.

Plan for two adults and two young children unless I specify a different yield. Favor mild flavors, modest dairy, homemade sauces and simple ingredients. Offer stronger seasoning separately. Use white rice, rice noodles or chickpea pasta when appropriate. I cook on the stovetop and a Traeger. Use US measures and give exact shopping quantities. Include any dough, filling or sauce needed to make the whole dish.
${extra.trim() ? "Additional requests: " + extra.trim() + "\n" : ""}
Return only plain text in this exact My Kitchen format. Use a single number for total elapsed minutes, including prep, cooking, resting and chilling. Give detailed steps with temperatures, timing and how to tell when the food is done. Include any substitutions and label checks in Notes. Separate multiple recipes with a line containing ---.

Recipe: [name]
Meal: [Dinner, Lunch, Breakfast, Snack, Dessert, Side, Sauce or Other]
Method: [Stovetop, Traeger, Oven, No cook, Microwave, Sous vide or Other]
Yield: [number of servings or amount made, e.g. 12 muffins]
Total time: [number] minutes
Ingredients
[one ingredient per line, with quantity]
Directions
[one step per line]
Notes:
[substitutions and family notes]`;
}

const clean = (s) =>
  s
    .replace(/[*_#`]/g, "")
    .replace(/^\s*(?:[-•–]|\d+[.)]\s)\s*/, "")
    .trim();
export function parse(text) {
  // Split before stripping bullet markers so a divider cannot become a step.
  const blocks = text.split(/^[ \t]*-{3,}[ \t]*\r?$/m);
  if (blocks.length > 1) return blocks.flatMap(parse);
  const lines = text.split(/\r?\n/).map(clean).filter(Boolean);
  const found = [];
  let start = 0;
  for (let i = 0; i < lines.length; i++) {
    const heading = lines[i].match(
      /^[^a-z]*ingredients?\b\s*(?:\([^)]*\))?\s*:?\s*(.*)$/i,
    );
    if (!heading) continue;
    const prior = lines.slice(start, i);
    const title =
      prior.find(l => /^recipe\s*:/i.test(l)) ||
      prior
        .reverse()
        .find(
          (l) =>
            !/(serves|servings|time|minutes|yield|^prep|^cook:|^---|^meal:|^method:|^makes\b)/i.test(l),
        ) || "";
    const meta = prior.join(" ");
    let items = heading[1] ? [heading[1]] : [],
      steps = [],
      notes = [];
    let mode = "items",
      j = i + 1;
    for (; j < lines.length; j++) {
      const line = lines[j];
      if (/^[^a-z]*ingredients?\b/i.test(line)) break;
      if (
        /^[^a-z]*(instructions|directions|steps|method|preparation|how to make)\b/i.test(
          line,
        )
      ) {
        mode = "steps";
        const tail = line.split(":").slice(1).join(":").trim();
        if (tail) steps.push(tail);
      } else if (/^(notes|tips)\s*:?$/i.test(line)) mode = "notes";
      else if (/^(notes|tips)\s*:/i.test(line)) {
        mode = "notes";
        notes.push(line.slice(line.indexOf(":") + 1).trim());
      } else if (/^(---|nutrition:)/i.test(line)) break;
      else if (mode === "notes") notes.push(line);
      else if (mode === "steps") steps.push(line);
      else if (!line.endsWith(":")) items.push(line);
    }
    if (j < lines.length && /ingredients?/i.test(lines[j]) && steps.length)
      steps.pop();
    const value = label => prior.find(line => line.toLowerCase().startsWith(label+":"))?.split(":").slice(1).join(":").trim();
    const category = (options, label) => options.find(x => x.toLowerCase() === value(label)?.toLowerCase());
    if (items.length)
      found.push({
        title: title.replace(/^recipe\s*:/i, "").trim(),
        items,
        steps: steps.join("\n"),
        time: (value("total time") || meta).match(/(\d+)\s*min/i)?.[1] || "",
        serves: value("yield") || meta.match(/(?:serves|servings)\D*(\d+)/i)?.[1] || "",
        meal: category(meals, "meal"),
        method: category(methods, "method"),
        familyNotes: notes.join("\n"),
      });
    start = j - 1;
  }
  return found;
}
export function extract(raw) {
  if (!/^\s*[\[{]/.test(raw)) return parse(raw);
  const json = JSON.parse(raw);
  const result = [],
    seen = new Set();
  for (const chat of Array.isArray(json) ? json : [json]) {
    for (const node of Object.values(chat.mapping || {})) {
      const m = node?.message;
      if (m?.author?.role !== "assistant") continue;
      const content = m.content?.parts
        ?.filter((x) => typeof x === "string")
        .join("\n");
      if (!content || seen.has(content)) continue;
      seen.add(content);
      for (const recipe of parse(content))
        result.push({ ...recipe, title: recipe.title || chat.title || "" });
    }
  }
  return result;
}
import { validPlan } from "./planner.js";
import { validStore } from "./shopping.js";
import { validTrip } from "./trips.js";
export function valid(d) {
  const string = (x) => typeof x === "string",
    strings = (x) => Array.isArray(x) && x.every(string);
  return (
    d &&
    (!d.preferences ||
      (typeof d.preferences === "object" &&
        Object.values(d.preferences).every(string))) &&
    string(d.avoid) &&
    (d.customStores === undefined ||
      (Array.isArray(d.customStores) && d.customStores.every(validStore))) &&
    strings(d.history) &&
    (d.installedRecipes === undefined || strings(d.installedRecipes)) &&
    Array.isArray(d.lists) &&
    Number.isInteger(d.active) &&
    d.lists[d.active] &&
    d.lists.every(
      (l) =>
        string(l.name) &&
        (l.schedule === undefined || validTrip(l.schedule)) &&
        Array.isArray(l.items) &&
        l.items.every((i) => string(i.name) && typeof i.done === "boolean"),
    ) &&
    Array.isArray(d.recipes) &&
    validPlan(d) &&
    d.recipes.every(
      (r) =>
        string(r.title) &&
        strings(r.items) &&
        string(r.steps) &&
        (r.familyNotes === undefined || string(r.familyNotes)) &&
        string(r.meal) &&
        [r.serves, r.time].every((x) => string(x) || Number.isFinite(x)) &&
        (r.photo == null ||
          (Number.isInteger(r.photo) && r.photo >= 0 && r.photo < 14)),
    )
  );
}
