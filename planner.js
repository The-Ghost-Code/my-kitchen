import { matches, timePicker, timeShortcuts, bindTimePicker, duration } from "./discovery.js";
import { allowed, portion, yieldInfo } from "./portions.js";
// Keep dates in local calendar time, including across daylight saving changes.
const key = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
const date = (s) => new Date(s + "T12:00:00");
function shift(s, n) {
  const d = date(s);
  d.setDate(d.getDate() + n);
  return key(d);
}
const monday = (s) => shift(s, -((date(s).getDay() + 6) % 7));
const label = (s, opts) => date(s).toLocaleDateString("en-US", opts);
const today = () => key(new Date());
let start = monday(today());
const days = () => Array.from({ length: 7 }, (_, i) => shift(start, i));
const slots = ["Breakfast", "Lunch", "Dinner", "Snack", "Dessert", "Other"];
export const uid = () =>
  crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
export function validPlan(db) {
  if (db.plan === undefined) return true;
  const ids = new Set(db.recipes.map((r) => r.id));
  const id = (x) => typeof x === "string" && /^[a-zA-Z0-9-]{1,80}$/.test(x);
  return (
    Array.isArray(db.plan) &&
    db.recipes.every((r) => id(r.id)) &&
    ids.size === db.recipes.length &&
    new Set(db.plan.map((p) => p.id)).size === db.plan.length &&
    db.plan.every(
      (p) =>
        id(p.id) &&
        ids.has(p.recipe) &&
        slots.includes(p.slot) &&
        (p.target === undefined || allowed(p.target)) &&
        typeof p.day === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(p.day) &&
        key(date(p.day)) === p.day,
    )
  );
}
function calendar(entries, recipe) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//My Kitchen//Meal planner//EN",
  ];
  const stamp =
    new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  for (const p of entries) {
    const summary = recipe(p)
      .title.replace(/\\/g, "\\\\")
      .replace(/\r?\n|\r/g, "\\n")
      .replace(/[,;]/g, "\\$&");
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + p.id + "@my-kitchen.local",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + p.day.replaceAll("-", ""),
      "DTEND;VALUE=DATE:" + shift(p.day, 1).replaceAll("-", ""),
      "SUMMARY:" + p.slot + " - " + summary,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  const encoder = new TextEncoder();
  return (
    lines
      .map((line) => {
        let bytes = 0,
          out = "";
        for (const c of line) {
          const n = encoder.encode(c).length;
          if (bytes + n > 75) {
            out += "\r\n ";
            bytes = 1;
          }
          out += c;
          bytes += n;
        }
        return out;
      })
      .join("\r\n") + "\r\n"
  );
}
export function planner({
  db,
  btn,
  small,
  photo,
  esc,
  modal,
  dialog,
  save,
  render,
  toast,
  warning,
  note,
  add,
  list,
  go,
}) {
  const recipe = (p) => db.recipes.find((r) => r.id === p.recipe);
  const planned = (p) => portion(recipe(p), p.target);
  const week = () =>
    db.plan
      .filter((p) => days().includes(p.day))
      .sort(
        (a, b) =>
          a.day.localeCompare(b.day) ||
          slots.indexOf(a.slot) - slots.indexOf(b.slot),
      );
  const preview = (r) =>
    `${photo(r)}<span>${esc(r.title)}<small>${esc(r.method || r.meal)}${r.time ? " · " + duration(r.time) : ""}</small></span>`;
  function view() {
    const entries = week();
    return `<div class="week-controls">${small("week:-1", "chevron-left", "Previous week")}<b>${label(start, { month: "short", day: "numeric" })} – ${label(shift(start, 6), { month: "short", day: "numeric", year: "numeric" })}</b>${small("week:1", "chevron-right", "Next week")}${btn("week:0", "", "This week")}</div>
 <div class="agenda">${days()
   .map(
     (
       day,
       i,
     ) => `<section class="day ${day === today() ? "today" : ""}"><div class="dayhead"><div><span class="tag">${label(day, { weekday: "long" })}</span><h3>${label(day, { month: "short", day: "numeric" })}</h3></div>${btn("choose:" + i, "plus", "Add meal")}</div>
 ${entries
   .filter((p) => p.day === day)
   .map(
     (p) =>
       `<div class="scheduled"><button class="preview" data-do="open:${db.recipes.indexOf(recipe(p))}:${db.plan.indexOf(p)}">${photo(recipe(p))}<span><small>${p.slot}${p.target ? " · " + esc(planned(p).serves) : ""}</small>${esc(recipe(p).title)}</span></button>${btn("move:" + db.plan.indexOf(p), "", "Move")}${small("unschedule:" + db.plan.indexOf(p), "x", "Remove " + recipe(p).title + " from plan")}</div>`,
   )
   .join("")}</section>`,
   )
   .join("")}</div>
 ${entries.length ? btn("calendar", "download", "Export week to calendar", "wide") : ""}`;
  }
  function choose(day) {
    modal(
      label(day, { weekday: "long", month: "short", day: "numeric" }),
      `<label class="search"><input id="findMeal" type="search" placeholder="Search saved recipes" aria-label="Search saved recipes"></label>${timePicker(0)}${timeShortcuts(0)}<div id="choices"></div>`,
    );
    const input = dialog.querySelector("#findMeal");
    const time = dialog.querySelector(".time-limit select");
    input.oninput = () =>
      (dialog.querySelector("#choices").innerHTML =
        db.recipes
          .map((r, i) => ({ r, i }))
          .filter(({ r }) => matches(r, input.value, Number(time.value)))
          .sort((a, b) => Number(time.value) ? a.r.time - b.r.time : Number(!!b.r.fav) - Number(!!a.r.fav))
          .map(
            ({ r, i }) =>
              `<button class="preview" data-do="schedule:${i}:${day}">${preview(r)}${r.fav ? "♥" : ""}</button>`,
          )
          .join("") || "<p>No recipes found.</p>");
    bindTimePicker(dialog, input.oninput);
    input.oninput();
  }
  function schedule(r, day, entry, target) {
    const { base, unit } = yieldInfo(r);
    modal(
      entry ? "Move meal" : "Plan meal",
      `<div class="preview">${preview(r)}</div><form id="schedule"><label>Day<input name="day" required type="date" min="1900-01-01" max="9999-12-31" value="${day}"></label>
 <label>Meal<select name="slot">${slots.map((s) => `<option ${s === (entry?.slot || r.meal) ? "selected" : ""}>${s}</option>`).join("")}</select></label>
 <label>Yield · ${esc(unit)}<input name="target" type="number" min="0.001" max="10000" step="any" required value="${entry?.target ?? target ?? base}"></label>
 <button class="primary wide">${entry ? "Move meal" : "Add to plan"}</button></form>`,
    );
    dialog.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.target));
      data.target = Number(data.target);
      if (entry) Object.assign(entry, data);
      else db.plan.push({ ...data, id: uid(), recipe: r.id });
      start = monday(data.day);
      dialog.close();
      go(3);
      save();
      toast(entry ? "Meal moved" : "Meal planned");
    };
  }
  function shop() {
    const rows = new Map();
    for (const p of week())
      for (const line of planned(p).items) {
        const k = line.toLowerCase();
        if (!rows.has(k)) rows.set(k, { line, count: 0 });
        rows.get(k).count++;
      }
    if (!rows.size) return toast("Plan a meal first");
    const names = [...rows.values()].map(({ line, count }) =>
      count === 1 ? line : count + " × " + line,
    );
    modal(
      "Shop this week",
      `<p>Uncheck pantry items. Repeated lines show how many batches to buy for.</p>${note()}<form>${names.map((x, i) => `<label class="row"><input type="checkbox" name="item" value="${i}" ${warning(x) || /optional/i.test(x) ? "" : "checked"}><span>${esc(x)}${warning(x)}</span></label>`).join("")}<button class="primary wide">Add selected to ${esc(list().name)}</button></form>`,
    );
    dialog.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const selected = new FormData(e.target)
        .getAll("item")
        .map((i) => names[i]);
      if (!selected.length) return toast("Choose an ingredient");
      dialog.close();
      go(1);
      add(selected);
    };
  }
  function handle(a, i, day, target) {
    switch (a) {
      case "week":
        start = i ? shift(start, 7 * i) : monday(today());
        render();
        break;
      case "choose":
        choose(days()[i]);
        break;
      case "schedule":
        schedule(db.recipes[i], day || today(), undefined, target);
        break;
      case "move":
        schedule(recipe(db.plan[i]), db.plan[i].day, db.plan[i]);
        break;
      case "unschedule":
        db.plan.splice(i, 1);
        save();
        break;
      case "shopweek":
        shop();
        break;
      case "calendar": {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(
          new Blob([calendar(week(), recipe)], {
            type: "text/calendar;charset=utf-8",
          }),
        );
        link.download = "meals-" + start + ".ics";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        break;
      }
    }
  }
  return { view, handle };
}
