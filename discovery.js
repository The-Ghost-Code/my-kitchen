const normal = (x) =>
  x
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const signature = (items) => items.map(normal).sort().join("|");
export function duplicate(r, library) {
  const title = normal(r.title),
    ingredients = signature(r.items);
  return library.find(
    (other) =>
      (title && normal(other.title) === title) ||
      (ingredients &&
        signature(other.items) === ingredients &&
        normal(other.steps) === normal(r.steps)),
  );
}
export function matches(r, query, limit) {
  const minutes = Number(r.time);
  if (limit && !(minutes > 0)) return false;
  if (limit > 0 && minutes > limit) return false;
  if (limit === -1 && (minutes <= 30 || minutes > 60)) return false;
  if (limit === -2 && minutes <= 60) return false;
  const terms = normal([r.title, r.method, r.meal, ...r.items].join(" "));
  return normal(query)
    .split(" ")
    .every((word) => terms.includes(word));
}
export function timePicker(limit) {
  const options = [0, 15, 20, 25, 30, 45, 60, 90, 120, -1, -2];
  const labels = {0:"Any time", "-1":"31–60 min", "-2":"Over 1 hour"};
  return `<label class="time-limit">Total time<select aria-label="Maximum total time">${options.map(n =>
    `<option value="${n}" ${limit === n ? "selected" : ""}>${labels[n] || n + " min or less"}</option>`
  ).join("")}</select></label>`;
}
export function timeShortcuts(limit) {
  return `<div class="time-shortcuts" role="group" aria-label="Cooking time">${[
    [30,"Up to 30 min"],[-1,"31–60 min"],[-2,"Over 1 hour"]
  ].map(([value,label])=>`<button type="button" data-minutes="${value}" aria-pressed="${value===limit}">${label}</button>`).join("")}</div>`;
}
export function bindTimePicker(root, change) {
  const select = root.querySelector(".time-limit select");
  const buttons = root.querySelectorAll("[data-minutes]");
  select.onchange = () => {
    buttons.forEach(b => b.setAttribute("aria-pressed", b.dataset.minutes === select.value));
    change(Number(select.value));
  };
  buttons.forEach(button => {
    button.onclick = () => {
      select.value = select.value === button.dataset.minutes ? "0" : button.dataset.minutes;
      select.onchange();
    };
  });
}
export function duration(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return "Time unknown";
  return n < 60
    ? n + " min"
    : Math.floor(n / 60) + " hr" + (n % 60 ? " " + (n % 60) + " min" : "");
}
