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
  if (limit && (!(Number(r.time) > 0) || Number(r.time) > limit)) return false;
  const terms = normal([r.title, r.method, r.meal, ...r.items].join(" "));
  return normal(query)
    .split(" ")
    .every((word) => terms.includes(word));
}
export function timePicker(limit) {
  return `<label class="time-limit">Total time<select aria-label="Maximum total time">${[0, 15, 20, 25, 30, 45, 60, 90, 120].map((n) => `<option value="${n}" ${limit === n ? "selected" : ""}>${n ? n + " min or less" : "Any time"}</option>`).join("")}</select></label>`;
}
export function duration(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return "Time unknown";
  return n < 60
    ? n + " min"
    : Math.floor(n / 60) + " hr" + (n % 60 ? " " + (n % 60) + " min" : "");
}
