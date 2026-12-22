export const itemKey = (name) => name.trim().replace(/\s+/g, " ").toLowerCase();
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
