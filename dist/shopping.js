export const itemKey = (name) => name.trim().replace(/\s+/g, " ").toLowerCase();

// Only the quick-add catalog uses product names. Recipe and list lines keep their quantities.
const amount = String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d*(?:[¼½¾⅓⅔⅛⅜⅝⅞⅙⅚])|\d+(?:\.\d+)?)`;
const quantity = new RegExp(
  "^(?:" + amount + ")(?:\\s*(?:–|-|to)\\s*" + amount + ")?\\s+(?:(?:cups?|tbsp|tsp|tablespoons?|teaspoons?|fl oz|oz|ounces?|lbs?|pounds?|g|grams?|kg|ml|liters?|quarts?|pints?|bags?|bottles?|jars?|cans?|boxes?|packages?|packs?|rolls?|sticks?|slices?|cloves?|stalks?|heads?|pinch(?:es)?|pieces?|bunch(?:es)?)\\s+)?",
  "i",
);

export function productName(raw) {
  let name = raw.trim().replace(/^\d+ × /, "")
    .replace(/^optional(?: for [^:]+)?:\s*/i, "")
    .replace(/^juice of /i, "")
    .replace(quantity, "")
    .replace(/^\([\d¼½¾⅓⅔/ .]+ (?:sticks?|oz|cups?)\)\s*/i, "")
    .replace(/^(?:small|medium|large|extra-large|very ripe)\s+(?!cheddar)/i, "")
    .replace(/\s*\(\d+%\s+for [^)]+\)/gi, "")
    .replace(/\s*\(\d+\s+sticks?\)/gi, "")
    .replace(/\s*\((?:proposed revision|or \d|brownie base|chocolate cheesecake filling|adaptation)[^)]*\)/gi, "")
    .replace(/,\s*(?:approximately|about|plus|preferably|or\b).*$/i, "")
    .replace(/\s+plus (?:enough to|\d).+$/i, "")
    .replace(/^(?:warm|cold|hot) water\s*\([^)]*\)$/i, "water")
    .replace(/^additional milk\b/i, "milk")
    .replace(/^\+\s*.+$/, "")
    .replace(/\s*\((?:optional[^)]*|only if needed|about \d[^)]*|cake|frosting[^)]*|topping|coating|bath|rice|sauce|filling|crumb topping|strawberry filling|chocolate ganache|seafood|herb butter|vegetables|bars|dough|for reheating|check label[^)]*)\)/gi, "")
    .replace(/,\s*(?:optional|freshly shredded|shredded|diced|minced|sliced|softened|melted|warmed|divided|to taste|plus more|for reheating|if tolerated|peeled|finely|chopped|cut |cooked separately|thinly|beaten|grated|cubed|for finishing|for serving|for brushing|for dusting|as needed|or \d).*$/i, "")
    .replace(/^(?:freshly shredded|shredded|finely diced|finely grated|melted|softened|chopped|grated|label-checked|verified|regular)\s+/i, "")
    .replace(/\s+(?:to taste|if needed|for finishing|for the top|for serving|for brushing|for dusting .+|for shallow-frying)$/i, "")
    .trim();
  if (/^(?:sharp|mild|medium) cheddar(?: cheese)?$/i.test(name))
    return name.split(" ")[0].toLowerCase().replace(/^./, c => c.toUpperCase()) + " Cheddar Cheese";
  if (/^cheddar(?: cheese)?$/i.test(name)) return "Cheddar Cheese";
  if (/^2%\s+milk$/i.test(name)) return "2% Milk";
  if (/^(?:egg|eggs)$/i.test(name)) return "Eggs";
  if (/^(?:water|warm water|cold water|hot water|ice|ice cubes)$/i.test(name)) return "";
  return name.replace(/^./, letter => letter.toUpperCase());
}

export function quickCatalog(db) {
  const names = new Map();
  const stores = new Map();
  const sources = [...db.history, ...db.recipes.flatMap(r => r.items), "2% Milk"];
  for (const raw of sources) {
    const store = db.preferences?.[itemKey(raw.replace(/^\d+ × /, ""))];
    const choices = raw.split(/\s+or\s+(?=(?:\d+(?:\s+\d+)?(?:\/\d+)?|[¼½¾⅓⅔⅛])\s+(?:cups?|tsp|tbsp|head|batch)\b|(?:verified |label-checked )?(?:milk|lactose-free milk|unsweetened oat milk|chicken broth)\b)/i);
    for (const choice of choices) {
      const name = productName(choice.replace(/\s+\+\s+\d.*$/, ""));
      if (/^(?:cup|tablespoon|teaspoon|tbsp|tsp|oz)$/i.test(name)) continue;
      if (!name) continue;
      const key = itemKey(name);
      if (!names.has(key)) names.set(key, name);
      if (store && !stores.has(key)) stores.set(key, store);
    }
  }
  return { names: [...names.values()], stores };
}
export const storeLabel = ({ name, location }) =>
  location ? name + " · " + location : name;
const reserved = ["all stores", "unassigned"];
const cleanText = (value, max) =>
  typeof value === "string" && value.trim().length > 0 &&
  value.trim().length <= max && !/[\r\n\x00-\x1f]/.test(value);

export function validStore(store) {
  return store && cleanText(store.name, 80) &&
    !reserved.includes(itemKey(store.name)) &&
    (store.location === "" || cleanText(store.location, 100));
}

export const shoppingExample = {
  format: "my-kitchen-shopping-v1",
  items: [
    { item: "Cranberries", quantity: "2 bags", store: "Target", location: "South Hill" },
    { item: "Painter’s tape", store: "Home Depot" },
  ],
};

export function parseShopping(raw) {
  if (raw.length > 200000) throw Error("Use a shopping file under 200 KB.");
  let data;
  try {
    data = JSON.parse(raw.replace(/^\uFEFF/, "").trim());
  } catch {
    throw Error("Use valid JSON like the example. Remove any surrounding Markdown fences.");
  }
  if (data?.format !== shoppingExample.format || !Array.isArray(data.items) ||
    !data.items.length || data.items.length > 500)
    throw Error("Use the example format with 1 to 500 items.");
  return data.items.map((row, index) => {
    const invalid = () => Error("Check row " + (index + 1) + ". Use a name and optional text fields for quantity, store and location.");
    if (!row || !cleanText(row.item, 180)) throw invalid();
    for (const [key, max] of [["quantity", 80], ["store", 80], ["location", 100]]) {
      if (row[key] !== undefined && row[key] !== "" && !cleanText(row[key], max))
        throw invalid();
    }
    const store = row.store?.trim();
    const location = row.location?.trim() || "";
    const destination = store ? { name: store, location } : null;
    if ((!destination && location) || (destination && !validStore(destination)))
      throw invalid();
    return {
      name: [row.quantity?.trim(), row.item.trim()].filter(Boolean).join(" "),
      destination,
    };
  });
}
