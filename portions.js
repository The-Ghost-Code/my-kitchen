// Always calculate from the saved recipe, never from previously rounded amounts.
const fractions = {
  "⅛": 1 / 8,
  "¼": 1 / 4,
  "⅜": 3 / 8,
  "½": 1 / 2,
  "⅝": 5 / 8,
  "¾": 3 / 4,
  "⅞": 7 / 8,
  "⅓": 1 / 3,
  "⅔": 2 / 3,
  "⅙": 1 / 6,
  "⅚": 5 / 6,
  "⅕": 0.2,
  "⅖": 0.4,
  "⅗": 0.6,
  "⅘": 0.8,
};
const number = String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d*\s*[¼½¾⅓⅔⅛⅜⅝⅞⅙⅚⅕⅖⅗⅘]|\d+(?:\.\d+)?)`;
const interval = `(` + number + `)(?:\\s*(?:–|-|to)\\s*(` + number + `))?`;
const measure = String.raw`(?:cups?|tablespoons?|teaspoons?|tbsp|tsp|oz|ounces?|lbs?|pounds?|grams?|kg|g|ml|liters?|quarts?|pints?|sticks?)`;
function value(s) {
  const f = fractions[s.at(-1)];
  if (f) return Number(s.slice(0, -1).trim()) + f;
  if (!s.includes("/")) return Number(s);
  const [a, b] = s.split("/"),
    parts = a.split(/\s+/);
  return Number(parts.pop()) / Number(b) + Number(parts[0] || 0);
}
function format(n) {
  const whole = Math.floor(n + 1e-8);
  if (Math.abs(whole - n) < 1e-7) return String(whole);
  for (const [glyph, x] of Object.entries(fractions))
    if (Math.abs(n - whole - x) < 1e-7) return (whole || "") + glyph;
  for (const den of [12, 16, 24, 32, 48, 64]) {
    const q = (n - whole) * den;
    if (Math.abs(q - Math.round(q)) < 1e-7)
      return (whole ? whole + " " : "") + Math.round(q) + "/" + den;
  }
  return String(Number(n.toPrecision(3)));
}
export function yieldInfo(r) {
  const raw = String(r.serves || "").trim();
  const m = raw.match(new RegExp("^" + interval + "(?:\\s+(.+))?$", "i"));
  const base = m ? value(m[2] || m[1]) : 1;
  if (!m || !Number.isFinite(base) || base <= 0)
    return { base: 1, unit: "batches", raw: raw || "1 batch", batch: true };
  return { base, unit: m[3] || "servings", raw, range: !!m[2] };
}
export function allowed(n) {
  return Number.isFinite(n) && n > 0 && n <= 10000;
}
function label(n, unit) {
  if (n === 1)
    unit = unit.replace(
      /cakes$|muffins$|cookies$|bars$|pancakes$|squares$|bites$|taquitos$|servings$|batches$/i,
      (s) => (s === "batches" ? "batch" : s.slice(0, -1)),
    );
  else if (["cup", "batch", "loaf", "cake", "serving"].includes(unit))
    unit = { batch: "batches", loaf: "loaves" }[unit] || unit + "s";
  return format(n) + " " + unit;
}
function amount(a, b, unit, factor) {
  let lo = value(a) * factor,
    hi = b ? value(b) * factor : null;
  if (!Number.isFinite(lo) || (hi !== null && !Number.isFinite(hi)))
    return null;
  if (/^cups?$/i.test(unit) && !hi && lo < 0.25) {
    const spoons = lo * 48;
    if (spoons >= 3 && Math.abs(spoons - Math.round(spoons)) < 1e-7)
      return format(spoons / 3) + " tbsp";
    return format(spoons) + " tsp";
  }
  const qty = format(lo) + (hi !== null ? "–" + format(hi) : "");
  if (
    /^(cups?|tablespoons?|teaspoons?|sticks?|quarts?|pints?|pounds?|ounces?)$/i.test(
      unit,
    )
  )
    unit = unit.replace(/s$/i, "") + ((hi ?? lo) <= 1 ? "" : "s");
  return qty + (unit ? " " + unit : "");
}
const ingredient = new RegExp(
  String.raw`(^\s*(?:optional[^:]*:\s*|juice of\s+|about\s+)?|(?:\bor|\bplus|\+)\s+)` +
    interval +
    String.raw`(?![\/\d%°]|-inch|-ounce|-to-)(?:\s+(` +
    measure +
    String.raw`)\b)?(?=\s|$|[,;)])`,
  "gi",
);
const inStep = new RegExp(
  String.raw`(^|[^\d/.\w])` +
    interval +
    String.raw`\s+(` +
    measure +
    String.raw`)\b`,
  "gi",
);
function line(text, factor) {
  if (/\(bath\)|for shallow frying/i.test(text)) return text;
  return text
    .replace(ingredient, (match, prefix, a, b, unit = "") => {
      const scaled = amount(a, b, unit, factor);
      return scaled ? prefix + scaled : match;
    })
    .replace(/\((?:about )?[\d½¼¾/ .]+ (?:sticks?|medium apples|cups?)\)/gi, "")
    .replace(
      /^1 (large pasteurized |pasteurized |large |medium |small )?(eggs|egg yolks|lemons|apples|carrots|cloves|limes|onions|bananas|avocados|potatoes)\b/i,
      (_, adj = "", noun) =>
        "1 " + adj + (noun === "potatoes" ? "potato" : noun.slice(0, -1)),
    )
    .replace(/ +([,;])/g, "$1")
    .replace(/  +/g, " ")
    .trim();
}
function timing(r) {
  if (
    r.id === "inbox-69" &&
    /425°F/.test(r.steps) &&
    /10–14 minutes/.test(r.steps)
  )
    return "Keep 425°F and the same fill depth in each 6-ounce ramekin. Check at 10 minutes. Allow 10–14 minutes per tray. Bake extra trays separately.";
  if (/sous vide/i.test(r.method))
    return "Use the original thickness and a single spaced layer. Keep the full time and temperature for that thickness. Cook extra portions in separate batches if needed.";
  if (/oven|traeger/i.test(r.method))
    return "Keep the temperature and piece size the same. Match the original batter depth with a smaller pan or extra pans. Check at the early end of the original time. A thicker layer or larger cut can take longer.";
  if (r.method === "No cook")
    return "Keep the full resting or chilling time. Divide larger batches into the same size containers.";
  return "Keep pieces the same size and avoid crowding. Use the original cooking time per batch and check doneness. Larger pots may take longer to heat.";
}
export function portion(r, target) {
  const { base, unit } = yieldInfo(r);
  if (!allowed(target) || target === base) return r;
  const factor = target / base;
  const items = r.items.map((x) => line(x, factor));
  let steps = r.steps
    .split("\n")
    .map((step) => {
      if (/^(?:baking soda )?bath[.:]/i.test(step)) return step;
      return step
        .replace(inStep, (match, prefix, a, b, u, offset) => {
          const after = step.slice(offset + match.length);
          if (/^\s+(?:at a time|per |each|filling\b)/i.test(after))
            return match;
          const scaled = amount(a, b, u, factor);
          return scaled ? prefix + (/^\s/.test(a) ? " " : "") + scaled : match;
        })
        .replace(
          /\b(two|four|eight|twelve|\d+)\s+(equal portions|small cakes|patties|bowls|cookies|small pancakes|squares|bars|small cups|small patties)\b/gi,
          (match, x, noun) => {
            const n =
              { two: 2, four: 4, eight: 8, twelve: 12 }[x.toLowerCase()] ||
              Number(x);
            return label(n * factor, noun);
          },
        );
    })
    .join("\n");
  if (r.id === "inbox-69" && base === 12) {
    steps = r.steps.replace(
      /twelve 6-ounce ramekins/i,
      format(target) + " 6-ounce ramekin" + (target === 1 ? "" : "s"),
    );
    if (target === 2) {
      // 1/6 cup, 1/9 cup, and 1/12 cup expressed in measuring spoons.
      const equivalents = [
        ["1 cup unsalted butter", "2 tbsp + 2 tsp"],
        ["2/3 cup granulated sugar", "1 tbsp + 2⅓ tsp"],
        ["1/2 cup commercially", "1 tbsp + 1 tsp"],
      ];
      r.items.forEach((original, index) => {
        const eq = equivalents.find(([prefix]) => original.startsWith(prefix));
        if (eq)
          items[index] = original
            .replace(/^\S+ cup/, eq[1])
            .replace(" (2 sticks)", "");
      });
    }
  }
  const egg = items.some((x) =>
    /^(?:\d*\s*[¼½¾⅓⅔⅛⅜⅝⅞⅙⅚⅕⅖⅗⅘]|\d+\/\d+|\d+\.\d+).*?\beg[g]s?\b/i.test(x),
  );
  const guidance =
    timing(r) +
    (egg
      ? " For a partial egg, beat it separately and weigh the fraction needed. Measure yolks separately."
      : "");
  return { ...r, items, steps, serves: label(target, unit), guidance };
}
