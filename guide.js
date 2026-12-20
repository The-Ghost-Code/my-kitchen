const groups = {
  Volume: {
    "US cups": 48,
    "fl oz": 6,
    tbsp: 3,
    tsp: 1,
    mL: 1 / 4.92892159375,
    liters: 1000 / 4.92892159375,
    pints: 96,
    quarts: 192,
  },
  Weight: { oz: 28.349523125, grams: 1, lb: 453.59237, kg: 1000 },
  Temperature: { "°F": 1, "°C": 1 },
};
function amount(value) {
  const s = value.trim();
  const fraction = s.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
  if (fraction)
    return Number(fraction[1] || 0) + Number(fraction[2]) / Number(fraction[3]);
  return /^-?(?:\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
}
const meats = [
  [
    "Chicken breast",
    "165°F / 74°C",
    "Pound boneless breasts to ½ inch. Pat dry, salt and sear in a thin film of oil over medium heat. Begin checking after 4–5 minutes per side. Finish gently under a lid if the outside browns first.",
  ],
  [
    "Chicken thighs & turkey",
    "165°F / 74°C",
    "For boneless thighs, preheat the Traeger to 400°F. Season and grill lid down, turning halfway. Start probing at 18 minutes. For whole turkey check breast, inner thigh and inner wing separately. Cook stuffing separately to 165°F.",
  ],
  [
    "Steak & lamb chops",
    "145°F / 63°C + 3 min rest",
    "For a 1-inch steak, salt 30–60 minutes ahead in the fridge. Pat dry and sear in a hot heavy pan with oil for about 3 minutes per side. Reduce heat and turn often until at temperature. Rest, then slice across the grain.",
  ],
  [
    "Pork chops & tenderloin",
    "145°F / 63°C + 3 min rest",
    "Rub with salt, rosemary and oil. Sear 1-inch chops for 2–3 minutes per side, then finish over medium-low heat. For tenderloin, grill at 400°F with the lid closed, turning occasionally. Start checking after 15 minutes.",
  ],
  [
    "Ground beef, pork & lamb",
    "160°F / 71°C",
    "Spread ground meat in a hot pan. Leave it still for 2 minutes to brown, then break up and stir until cooked through. For patties, insert the probe through the side into the center. Ground poultry needs 165°F.",
  ],
  [
    "Salmon & other finfish",
    "145°F / 63°C",
    "Pat dry, oil lightly and grill skin down at 400°F. Check a 1-inch fillet after 10 minutes. Look for flakes that separate easily. Confirm the center with a thermometer. Finish with lemon.",
  ],
  [
    "Leftovers & casseroles",
    "165°F / 74°C",
    "Reheat covered with a splash of water. Stir halfway through and check several spots, especially the center.",
  ],
];
const rice = [
  ["Long-grain white", "2", "15–18"],
  ["Medium-grain white", "1½", "15–18"],
  ["Short-grain white", "1¼", "15–18"],
  ["US jasmine or basmati", "2", "15–18"],
  ["Brown, long or medium", "2¼", "40–45"],
  ["Wild rice", "3", "40–50"],
];
const links = `<p class="sources">Sources · <a href="https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures" target="_blank" rel="noopener">FoodSafety.gov</a> · <a href="https://www.usarice.com/thinkrice/how-to/how-to-cook-rice" target="_blank" rel="noopener">USA Rice</a> · <a href="https://www.foodauthority.nsw.gov.au/consumer/food-extra-care/cooking-sous-vide" target="_blank" rel="noopener">NSW Food Authority</a> · <a href="https://anovaculinary.com/en-gb/pages/sous-vide-time-and-temperature-guide" target="_blank" rel="noopener">Anova</a></p>`;
const options = (values) => values.map((v) => `<option>${v}</option>`).join("");
export function guide() {
  return `<section class="group converter"><h2>Quick conversions</h2>
 <div class="fields"><label>Measure<select id="kind">${options(Object.keys(groups))}</select></label><label>Amount<input id="amount" value="1" placeholder="1 1/2"></label></div>
 <div class="fields"><label>From<select id="from"></select></label><label>To<select id="to"></select></label></div>
 <output id="answer" aria-live="polite"></output><p>Use fl oz for volume and oz for weight. Cups to grams depend on the ingredient. Fractions like 1 1/2 work here.</p></section>
 <h2>How do I know it’s done?</h2>
 <p>Times tell you when to start checking. Probe the thickest part away from bone or fat. Check each piece and clean the probe between uses.</p>
 ${meats.map(([name, temp, body]) => `<details><summary>${name}<b>${temp}</b></summary><p>${body}</p></details>`).join("")}
 <details><summary>Sous vide · steak and chicken</summary>
 <p>Use a calibrated circulator, food-safe cooking pouches and fully thawed, refrigerated portions. Use a tested schedule for the exact meat and thickness. Never use a timer alone to judge doneness.</p>
 <ol><li>Preheat the bath. For a 1-inch intact beef steak use 145°F (63°C) for about 1½–2 hours. For a boneless chicken thigh up to 1 inch thick use 165°F (74°C) for about 1½–2 hours.</li>
 <li>Salt lightly. Seal pieces in a single layer, remove air, submerge fully and allow room for water to circulate. Start timing when the bath recovers.</li>
 <li>Open, discard bag juices and pat dry. Sear in a thin film of oil in a hot skillet for 30–60 seconds per side. Check the center and finish in the pan until steak reaches 145°F or chicken reaches 165°F. Rest steak at least 3 minutes. Serve promptly.</li></ol>
 <p>For thicker, frozen, injected or mechanically tenderized cuts, use a different tested method. Avoid low-temperature shortcuts for young children.</p></details>
 <details><summary>Rice · water ratios & timing</summary><p>Start with 1 cup dry rice. Package instructions take priority, especially for imported varieties.</p>
 <table><thead><tr><th>Rice</th><th>Water (cups)</th><th>Minutes</th></tr></thead><tbody>${rice.map((row) => `<tr>${row.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table>
 <ol><li>Bring measured water to a boil in a heavy pot. Stir in rice once and return to a simmer.</li><li>Cover tightly and cook on low. Check at the early end of the range. Tender grains should have no chalky center. Wild rice should split and stay chewy.</li><li>If firm and dry, add 2 tbsp hot water and cover for 5 more minutes on low. Drain excess water from tender wild rice. Rest covered off heat for 5–10 minutes, then fluff.</li></ol></details>
 <details><summary>Simple sides · pasta and vegetables</summary><p>Chickpea pasta · Boil in plenty of water, stir immediately and taste 2 minutes before the box time. Drain when tender with a slight bite and toss with sauce right away.</p><p>Rice noodles · Follow the package for soaking or boiling. For stir-fries, drain while still springy and finish in the pan with sauce for 1–2 minutes.</p><p>Broccoli · Steam equal-size florets over simmering water, covered, for 4–6 minutes. Stop when bright green and a fork slips into the stem with slight resistance. Finish with lemon and olive oil.</p></details>${links}`;
}
export function bindGuide() {
  const [kind, input, from, to, out] = [
    "kind",
    "amount",
    "from",
    "to",
    "answer",
  ].map((id) => document.getElementById(id));
  function update() {
    const units = groups[kind.value],
      n = amount(input.value);
    const value =
      kind.value === "Temperature"
        ? from.value === to.value
          ? n
          : from.value === "°F"
            ? ((n - 32) * 5) / 9
            : (n * 9) / 5 + 32
        : (n * units[from.value]) / units[to.value];
    out.textContent =
      Number.isFinite(value) && (kind.value === "Temperature" || n >= 0)
        ? value.toLocaleString("en-US", { maximumSignificantDigits: 6 }) +
          " " +
          to.value
        : "Enter a valid amount";
  }
  kind.onchange = () => {
    from.innerHTML = to.innerHTML = options(Object.keys(groups[kind.value]));
    to.selectedIndex = 1;
    update();
  };
  input.oninput = from.onchange = to.onchange = update;
  kind.onchange();
}
