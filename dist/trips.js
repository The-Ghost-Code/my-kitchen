import { itemKey } from "./shopping.js";
import { localDate, dateObject, addDays, listDue } from "./list-schedule.js";
export const today = () => localDate();
const label = (day) =>
  dateObject(day).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export function validTrip(trip) {
  if (!trip || !["once", "weekly", "monthly"].includes(trip.repeat))
    return false;
  const validDate = (day) => {
    try {
      return typeof day === "string" && localDate(dateObject(day)) === day;
    } catch {
      return false;
    }
  };
  if (
    !validDate(trip.start) ||
    !validDate(trip.current) ||
    trip.current < trip.start
  )
    return false;
  if (trip.repeat === "once") return true;
  const weekly = trip.repeat === "weekly";
  return (
    Array.isArray(trip.days) &&
    trip.days.length > 0 &&
    trip.days.every(
      (day) =>
        Number.isInteger(day) &&
        day >= (weekly ? 0 : 1) &&
        day <= (weekly ? 6 : 31),
    ) &&
    (!trip.end || (validDate(trip.end) && trip.end >= trip.start)) &&
    Array.isArray(trip.skip) &&
    trip.skip.every(validDate)
  );
}
export function occurrence(trip, day, direction = 1) {
  if (trip.repeat === "once") return trip.start;
  let date = day;
  if (direction > 0 && day < trip.start) date = trip.start;
  if (direction < 0 && trip.end && day > trip.end) date = trip.end;
  // A monthly 31st can be 61 days away. Each skipped date can extend the search.
  for (let i = 0; i < 62 * (1 + trip.skip.length); i++) {
    if (date < trip.start || (trip.end && date > trip.end)) return null;
    if (listDue({ schedule: trip }, date)) return date;
    date = addDays(date, direction);
  }
  return null;
}
export function refreshTrip(list, day) {
  const trip = list.schedule;
  if (!trip || trip.repeat === "once") return false;
  const latest = occurrence(trip, day, -1);
  if (!latest || latest <= trip.current) return false;
  trip.current = latest;
  for (const item of list.items) item.done = false;
  return true;
}
export function tripLabel(trip, day = today()) {
  if (!trip) return "Schedule";
  if (trip.repeat === "once") return "One time · " + label(trip.start);
  const repeat = trip.repeat === "weekly" ? "Weekly" : "Monthly";
  const next = occurrence(trip, day);
  return (
    repeat +
    " · " +
    (next === day ? "Today" : next ? "Next " + label(next) : "Ended")
  );
}
export function suggestions(history, query, items) {
  const term = itemKey(query);
  if (!term) return [];
  const active = new Set(
    items.filter((item) => !item.done).map((item) => itemKey(item.name)),
  );
  const matches = history.filter(
    (name) => itemKey(name).includes(term) && !active.has(itemKey(name)),
  );
  return matches
    .sort(
      (a, b) =>
        Number(itemKey(b).startsWith(term)) -
        Number(itemKey(a).startsWith(term)),
    )
    .slice(0, 5);
}
