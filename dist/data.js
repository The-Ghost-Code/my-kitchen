export const stores = [
  "Costco",
  "Fred Meyer",
  "Safeway",
  "Walmart",
  "WinCo",
  "Trader Joe's",
  "Dollar Store",
  "Home Depot",
  "Target",
  "Unassigned",
];
export const methods = [
  "Stovetop",
  "Traeger",
  "No cook",
  "Oven",
  "Sous vide",
  "Microwave",
  "Other",
];
export const meals = [
  "Dinner",
  "Lunch",
  "Breakfast",
  "Snack",
  "Dessert",
  "Side",
  "Sauce",
  "Other",
];
export const recipes = [
  [
    "Lemon Herb Chicken & Rice",
    "Dinner",
    35,
    "1 lb chicken breast|1 cup white rice|1 lemon|2 tbsp olive oil|2 tbsp parsley|½ tsp salt",
    "Cook rice according to the package. Pound chicken to an even thickness and season with salt and lemon zest.\nHeat oil in a skillet over medium heat. Sear chicken for 5–7 minutes per side, until the center reaches 165°F.\nRest for 5 minutes, slice and serve over rice with lemon juice and chopped parsley.",
  ],
  [
    "Tomato Basil Chickpea Pasta",
    "Dinner",
    25,
    "12 oz chickpea penne|4 tomatoes|2 cloves garlic|1 tbsp olive oil|½ cup cooked chickpeas|¼ cup basil|½ tsp salt",
    "Boil penne according to the package. Save a little pasta water and drain.\nSoften minced garlic in oil. Add diced tomatoes and salt. Simmer for 12 minutes, crushing the tomatoes.\nAdd chickpeas and heat through. Toss with penne, torn basil and a splash of pasta water.",
  ],
  [
    "Beef & Broccoli Rice Noodles",
    "Dinner",
    30,
    "1 lb sirloin steak|8 oz rice noodles|3 cups broccoli florets|2 carrots|2 tbsp olive oil|1 tbsp fresh ginger|1 lime|½ tsp salt",
    "Prepare noodles according to the package. Slice carrots into thin strips.\nSalt the steak. Sear in half the oil to 145°F and rest at least 3 minutes before thinly slicing.\nStir-fry vegetables and grated ginger in remaining oil for 5 minutes. Add noodles, sliced steak and lime juice. Toss until warm.",
  ],
  [
    "Berry Yogurt Bowls",
    "Breakfast",
    5,
    "2 cups plain yogurt|1 cup blueberries|1 cup strawberries",
    "Wash berries and slice strawberries. Divide yogurt among four bowls and top with fruit.",
  ],
  [
    "Rosemary Chicken & Potatoes",
    "Dinner",
    45,
    "4 boneless chicken thighs|1½ lb potatoes|2 tbsp olive oil|2 tsp rosemary|½ tsp salt",
    "Preheat the Traeger to 425°F with the lid closed. Dice potatoes into ¾-inch pieces. Toss with half the oil, salt and rosemary on a sheet pan. Roast for 10 minutes.\nCoat thighs with remaining oil and seasonings. Add to pan. Roast another 25–30 minutes until chicken reaches 165°F and potatoes are tender.",
  ],
  [
    "Salmon & Avocado Rice Bowls",
    "Lunch",
    30,
    "1 lb salmon fillet|1 cup white rice|1 cucumber|2 avocados|1 lime|1 tbsp olive oil|½ tsp salt",
    "Cook rice according to the package. Preheat the Traeger to 400°F with the lid closed.\nBrush salmon with oil and season with salt. Grill with the lid closed for 12–16 minutes or until the thickest part reaches 145°F.\nSlice cucumber and avocado. Divide rice and salmon among bowls, add vegetables and squeeze lime over each.",
  ],
].map(([title, meal, time, items, steps], photo) => ({
  title,
  meal,
  time,
  items: items.split("|"),
  steps,
  photo,
  serves: 4,
  method: ["Stovetop", "Stovetop", "Stovetop", "No cook", "Traeger", "Traeger"][
    photo
  ],
}));
export const defaultAvoid = "Corn, Soy, Nuts, Wheat";
export const fresh = () => ({
  recipes,
  lists: [{ name: "Groceries", items: [] }],
  active: 0,
  history: [],
  preferences: {},
  avoid: defaultAvoid,
});
const aliases = {
  corn: "corn|cornstarch|maize|cornmeal|popcorn",
  soy: "soy|soya|soybean|soybeans|tofu|tempeh|edamame|miso",
  nuts: "nuts?|peanuts?|almonds?|cashews?|pecans?|walnuts?|pistachios?|hazelnuts?|macadamias?|brazil nuts?|pine nuts?",
  wheat: "wheat|durum|spelt|farro|semolina|bulgur|couscous",
};
export function flags(line, avoid) {
  return avoid
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(
      (x) =>
        x &&
        (Object.hasOwn(aliases, x)
          ? new RegExp("\\b(" + aliases[x] + ")\\b", "i").test(line)
          : line.toLowerCase().includes(x)),
    );
}
