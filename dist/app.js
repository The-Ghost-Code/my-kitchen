import { fresh, flags, meals, methods, stores, defaultAvoid } from "./data.js";
import { recipePrompt, extract, valid } from "./import.js";
import { planner, uid } from "./planner.js";
import { guide, bindGuide } from "./guide.js";
import { duplicate, matches, timePicker, timeShortcuts, bindTimePicker, duration } from "./discovery.js";
import { prepare } from "./library.js";
import { portion, yieldInfo, allowed } from "./portions.js";
import { itemKey, storeLabel, validStore, shoppingExample, parseShopping, quickCatalog } from "./shopping.js";
import { today, tripLabel, refreshTrip, suggestions, validTrip, occurrence } from "./trips.js";
import { dateObject } from "./list-schedule.js";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  dialog = $("dialog");
const key = "kitchen-shelf-v1";
const shared = globalThis.homeHubKitchen;
let db = prepare(JSON.parse(localStorage.getItem(key) || "null") || fresh());
let storeFilter = "All stores";
const storeNames = () => [
  ...new Set([...stores.filter(s => s !== "Unassigned"),
    ...(db.customStores || []).flatMap(store => [store.name, storeLabel(store)])]),
  "Unassigned",
];
const storeOf = (x) => storeNames().includes(x.store) ? x.store : "Unassigned";
const storeKey = (name) => itemKey(name.replace(/^\d+ × /, ""));
const preferred = (name) =>
  db.preferences?.[storeKey(name)] ?? db.preferences?.[name.toLowerCase()];
const storeSelect = (index, name, store) =>
  `<select class="store" aria-label="Store for ${esc(name)}" data-store="${index}">${storeNames().map((s) => `<option value="${esc(s)}" ${s === store ? "selected" : ""}>${esc(s)}</option>`).join("")}</select>`;
const filters = [
  "All recipes",
  "Favorites",
  "Inbox",
  "New ideas",
  ...meals,
  ...methods.filter((m) => m !== "Other"),
];
let limit = 0;
let tab = 0,
  filter = "All recipes",
  query = "",
  queue = [],
  timer;
const list = () => db.lists[db.active];
const esc = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (n) =>
  `<svg aria-hidden="true"><use href="icons.svg#${n}"/></svg>`;
const btn = (action, symbol, label, cls = "", only = false) =>
  `<button type="button" data-do="${action}" class="${cls}" aria-label="${esc(label)}">${symbol ? icon(symbol) : ""}${only ? "" : esc(label)}</button>`;
const small = (action, symbol, label, cls = "") =>
  btn(action, symbol, label, "square " + cls, true);
const photo = (r) =>
  r.photo == null
    ? `<div class="photo blank">${icon("chef-hat")}</div>`
    : r.photo >= 8
      ? `<div class="photo"><img alt="" src="ideas.png" style="left:-${((r.photo - 8) % 3) * 100}%;top:50%;transform:translateY(-${r.photo < 11 ? 25 : 75}%)"></div>`
      : r.photo >= 6
        ? `<div class="photo"><img alt="" src="desserts.png" style="width:200%;left:-${(r.photo - 6) * 100}%;top:50%;transform:translateY(-50%)"></div>`
        : `<div class="photo"><img alt="" src="meals.png" style="left:-${(r.photo % 3) * 100}%;top:50%;transform:translateY(-${r.photo < 3 ? 25 : 75}%)"></div>`;
const warning = (x) => {
  let hits = flags(x, db.avoid);
  return hits.length
    ? `<strong class="warn">${icon("shield-alert")} Check ${esc(hits.join(", "))}</strong>`
    : "";
};
const note = () =>
  `<p class="note">Avoiding <b>${esc(db.avoid || "no saved terms")}</b>. Keyword checks can miss allergens. Verify labels, preparation and cross-contact.</p>`;
const match = (s) => s.toLowerCase().includes(query.trim().toLowerCase());
let catalog;
const history = () => catalog.names;

function toast(msg) {
  clearTimeout(timer);
  const t = $("#toast");
  (dialog.open ? dialog : document.body).append(t);
  t.textContent = msg;
  t.hidden = false;
  timer = setTimeout(() => (t.hidden = true), 3000);
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(db));
    render();
    return true;
  } catch {
    alert(
      "Could not save. Storage may be full. Export a backup before closing.",
    );
    return false;
  }
}
function modal(title, body) {
  document.body.append($("#toast"));
  dialog.innerHTML = `<div class="between"><h2>${esc(title)}</h2>${small("close", "x", "Close")}</div>${body}`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
const meta = (r) =>
  `<div class="meta">${r.time ? icon("clock") + duration(r.time) : ""}${r.serves ? icon("users") + (/^[0-9–-]+$/.test(r.serves) ? "Serves " : "Makes ") + esc(r.serves) : ""}</div>`;
const empty = (text) => `<p class="empty">${text}</p>`;
function go(index) {
  storeFilter = "All stores";
  tab = index;
  limit = 0;
  query = "";
  filter = "All recipes";
  render();
  window.scrollTo(0, 0);
}
function plan() {
  return planner({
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
  });
}
function render() {
  catalog = quickCatalog(db);
  $("header").innerHTML =
    `<div class="bar"><div class="brand">${icon("chef-hat")}My Kitchen</div><nav>${[0, 3, 1, 2, 4].map((i) => btn("tab:" + i, ["book-open", "shopping-basket", "history", "calendar-days", "chef-hat"][i], ["Recipes", "Shopping list", "Item history", "Plan", "Cook"][i], i === tab ? "active" : "")).join("")}</nav>${small("settings", "settings", "Settings")}</div>`;
  main.innerHTML = `<div class="between top"><h1>${["My recipes", "Shopping list", "Item history", "Meal plan", "Cooking guide"][tab]}</h1><div class="actions">${tab === 0 ? btn("prompt", "chef-hat", "AI prompt") + btn("import", "upload", "Import") + btn("new", "plus", "Add recipe", "primary") : tab === 1 ? btn("list", "folder-plus", "New list", "primary") : tab === 3 ? btn("shopweek", "shopping-basket", "Shop week", "primary") : ""}</div></div>
 ${
   tab === 3
     ? plan().view()
     : tab === 4
       ? guide()
       : tab === 1
         ? shopping()
         : `<div class="find"><label class="search">${icon("search")}<input type="search" value="${esc(query)}" placeholder="${tab ? "Find a past item or recipe ingredient" : "Search recipes or ingredients"}" aria-label="Search"></label>${tab ? "" : timePicker(limit)}</div>
 ${tab ? "<p>Tap + to add past items or recipe ingredients to <b>" + esc(list().name) + "</b>.</p>" : timeShortcuts(limit)+'<div class="filters"></div><div class="count" role="status"></div>'}<section></section>`
 }`;
  if (tab === 3) return;
  if (tab === 4) return bindGuide();
  if (tab !== 1) {
    results();
    if (tab === 0)
      bindTimePicker(main, value => {
        limit = value;
        results();
      });
    $("input[type=search]").oninput = (e) => {
      query = e.target.value;
      results();
    };
  } else {
    bindQuickAdd();
  }
}
function results() {
  if (tab === 2) {
    $("section").innerHTML =
      history()
        .map((x, i) =>
          match(x) ? row(x, small("again:" + i, "plus", "Add " + x)) : "",
        )
        .join("") || empty("No matching items.");
    return;
  }
  $(".filters").innerHTML = filters
    .map((f, i) =>
      btn(
        "filter:" + i,
        i === 1 ? "heart" : "",
        f,
        f === filter ? "selected" : "",
      ),
    )
    .join("");
  $("section").innerHTML = `<div class="grid">${
    db.recipes
      .map((r, i) => ({ r, i }))
      .sort((a, b) => (limit ? a.r.time - b.r.time : 0))
      .map(({ r, i }) =>
        matches(r, query, limit) &&
        (filter === "All recipes" ||
          filter === r.source ||
          filter === r.method ||
          filter === r.meal ||
          (filter === "Favorites" && r.fav))
          ? `<article class="${r.photo == null ? "paper" : ""}">
 <button class="card" data-do="open:${i}">${r.photo == null ? "" : photo(r)}<div class="info"><span class="tag">${esc(r.meal)}${r.method ? " · " + esc(r.method) : ""}</span><h3>${esc(r.title)}</h3>${warning(r.items.join(" "))}${meta(r)}</div></button>
 ${small("fav:" + i, "heart", r.fav ? "Remove from favorites" : "Add to favorites", r.fav ? "loved" : "")}
 ${small("pick:" + i, "list-plus", "Shop for " + r.title, "shop")}</article>`
          : "",
      )
      .join("") ||
    empty("No recipes here yet. Try a different filter or add a recipe.")
  }</div>`;
  const total = main.querySelectorAll("article").length;
  $(".count").textContent =
    total +
    " recipe" +
    (total === 1 ? "" : "s") +
    (limit ? " · Fastest first" : "") +
    " · Estimated total time";
}
const row = (text, end, start = "") =>
  `<div class="row">${start}<span>${esc(text)}${warning(text)}</span>${end}</div>`;
function bindQuickAdd() {
  const input = $("#item");
  const options = $("#suggestions");
  let names = [];
  let active = -1;
  function close() {
    options.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    active = -1;
  }
  input.oninput = () => {
    close();
    names = suggestions(history(), input.value, list().items);
    if (!names.length) return;
    options.innerHTML = names.map((name, index) => {
      const store = preferred(name) || catalog.stores.get(itemKey(name));
      return `<button type="button" role="option" id="suggestion-${index}" aria-selected="false"><span>${esc(name)}${warning(name)}</span>${store && store !== "Unassigned" ? `<small>${esc(store)}</small>` : ""}${icon("plus")}</button>`;
    }).join("");
    options.hidden = false;
    input.setAttribute("aria-expanded", "true");
  };
  options.onclick = event => {
    const option = event.target.closest("button");
    if (option) add([names[Array.from(options.children).indexOf(option)]]);
  };
  input.onkeydown = event => {
    if (event.isComposing) return;
    if (event.key === "Escape") close();
    if (!options.hidden && ["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      active = event.key === "ArrowDown" ? Math.min(active + 1, names.length - 1) : Math.max(0, active - 1);
      Array.from(options.children).forEach((option, i) => option.setAttribute("aria-selected", i === active));
      input.setAttribute("aria-activedescendant", "suggestion-" + active);
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (active >= 0) add([names[active]]);
      else $("#quick").requestSubmit();
    }
  };
  $("#quick").onsubmit = event => {
    event.preventDefault();
    if (input.value.trim()) add([input.value]);
  };
  $(".quick-entry").onfocusout = event => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
  };
  $(".quick-entry").onpointerdown = event => {
    if (options.contains(event.target)) event.preventDefault();
  };
}
// The hosted adapter stores list names and items. Keep its schedules on this device.
const tripKey = list => key + "-schedule-" + list.id;
function scheduleFor(list) {
  if (!shared) return list.schedule;
  try {
    const trip = JSON.parse(localStorage.getItem(tripKey(list)) || "null");
    return validTrip(trip) ? trip : null;
  } catch {
    return null;
  }
}
function setSchedule(list, trip) {
  if (shared) {
    if (trip) localStorage.setItem(tripKey(list), JSON.stringify(trip));
    else localStorage.removeItem(tripKey(list));
  } else if (trip) list.schedule = trip;
  else delete list.schedule;
}
function tripActions() {
  const trip = scheduleFor(list());
  if (!trip) return "";
  if (trip.repeat === "once") return btn("finishTrip", "trash-2", "Finish & discard");
  if (shared && occurrence(trip, today(), -1) > trip.current)
    return btn("startTrip", "check", "Start trip");
  return "";
}
function scheduleList() {
  const current = list();
  const original = scheduleFor(current);
  modal("Schedule shopping", `<p>${esc(current.name)}</p><form id="schedule-list">
    <label>Repeat<select name="repeat">${[["once","One time"],["weekly","Weekly"],["monthly","Monthly"]].map(([value,label]) =>
      `<option value="${value}" ${original?.repeat === value ? "selected" : ""}>${label}</option>`).join("")}</select></label>
    <label>Start date<input type="date" name="start" required value="${original?.start || today()}"></label>
    <div id="trip-days"></div><p id="trip-help"></p>
    ${shared ? "<p class='note'>This schedule stays on this device. Start trip resets the shared checkmarks when you’re ready.</p>" : ""}
    <button class="primary wide">Save schedule</button>
    ${original ? btn("removeSchedule","","Remove schedule","wide") : ""}</form>`);
  const form = $("#schedule-list");
  const repeat = form.elements.repeat;
  const start = form.elements.start;
  function showDays() {
    const weekly = repeat.value === "weekly";
    const once = repeat.value === "once";
    const date = start.value ? dateObject(start.value) : new Date();
    const chosen = original?.repeat === repeat.value ? original.days : [weekly ? date.getDay() : date.getDate()];
    const days = weekly ? ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"] : Array.from({length:31},(_,i)=>i+1);
    $("#trip-days").innerHTML = once ? "" : `<fieldset><legend>${weekly ? "Days of the week" : "Days of the month"}</legend>
      <div class="day-choices">${days.map((day,i) => {
        const value = weekly ? i : day;
        return `<label><input type="checkbox" name="days" value="${value}" ${chosen.includes(value) ? "checked" : ""}><span>${day}</span></label>`;
      }).join("")}</div></fieldset>`;
    $("#trip-help").textContent = once ? "Use Finish & discard after shopping. You’ll confirm before deleting the list."
      : (weekly ? "" : "Months without a selected date skip that day. ") +
        (shared ? "Use Start trip when the next shopping day arrives." : "On each new shopping day, checked items return to the list.");
  }
  repeat.onchange = showDays;
  start.onchange = () => { if (!original || original.repeat !== repeat.value) showDays(); };
  showDays();
  form.onsubmit = async event => {
    event.preventDefault();
    const days = new FormData(form).getAll("days").map(Number);
    const trip = { repeat:repeat.value, start:start.value, current:start.value, days, skip:[] };
    if (!validTrip(trip)) return toast("Choose at least one shopping day.");
    if (trip.repeat !== "once") trip.current = occurrence(trip, today(), -1) || trip.start;
    setSchedule(current, trip);
    if (shared || await save()) {
      dialog.close();
      render();
      toast("Schedule saved");
    }
  };
}
function refreshSchedules() {
  if (shared) return;
  const day = today();
  let changed = false;
  for (const list of db.lists) if (refreshTrip(list, day)) changed = true;
  if (changed) save();
}
function shopping() {
  let items = list().items;
  const visible = items.filter(
    (x) => storeFilter === "All stores" || storeOf(x) === storeFilter,
  );
  const groups = (done) =>
    storeNames()
      .map((store) => {
        const rows = items
          .map((x, i) =>
            x.done === done && storeOf(x) === store && visible.includes(x)
              ? `<div class="row grocery"><label><input type="checkbox" data-index="${i}" ${done ? "checked" : ""}><span>${esc(x.name)}${warning(x.name)}</span></label>${storeSelect(i, x.name, store)}${small("change:" + i, "pencil", "Edit " + x.name)}${small("remove:" + i, "x", "Remove " + x.name)}</div>`
              : "",
          )
          .join("");
        return rows
          ? `<section class="group"><h3>${esc(store)}</h3>${rows}</section>`
          : "";
      })
      .join("");
  return `<div class="between"><select aria-label="Current list" id="lists">${db.lists.map((l, i) => `<option value="${i}" ${i === db.active ? "selected" : ""}>${esc(l.name)}</option>`).join("")}</select>${small("rename", "pencil", "Rename list")}${db.lists.length > 1 ? small("deleteList", "trash-2", "Delete list") : ""}</div>
 <div class="trip-bar">${btn("scheduleList","calendar-days",tripLabel(scheduleFor(list())))}${tripActions()}</div>
 <div class="quick-entry"><form id="quick"><input id="item" required autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="suggestions" placeholder="Add an item" aria-label="Add an item"><button class="primary">${icon("plus")}Add</button></form>
 <div id="suggestions" role="listbox" aria-label="Suggested items" hidden></div></div>
 <div class="actions shopping-tools">${btn("shoppingImport","upload","Import list")}${btn("storeSetup","plus","Add store")}</div>
 <div class="filters stores">${["All stores", ...storeNames()].map((s, i) => btn("store:" + i, "", s, storeFilter === s ? "selected" : "")).join("")}</div>
 <div class="between"><b>${visible.filter((x) => !x.done).length} left</b>${btn("tab:2", "history", "Quick add")}</div>
 ${[false, true]
   .map(
     (
       done,
     ) => `${done && visible.some((x) => x.done) ? `<div class="between"><h3>Checked off</h3>${btn("clear", "", "Clear checked")}</div>` : ""}
 ${groups(done)}`,
   )
   .join("")}
 ${items.length && !visible.length ? empty("No items at this store.") : ""}${items.length ? "" : empty("Your list is empty. Add an item above or choose ingredients from a recipe.")}${note()}`;
}
function rememberStore(item) {
  if (item)
    db.preferences = {
      ...db.preferences,
      [storeKey(item.name)]: storeOf(item),
    };
}
async function add(names) {
  let count = 0;
  const savedNames = new Map(db.history.map(name => [itemKey(name), name]));
  const knownProducts = new Set(history().map(itemKey));
  for (const entry of names) {
    const typed = (typeof entry === "string" ? entry : entry.name).trim();
    const match = itemKey(typed);
    const name = savedNames.get(match) || typed;
    if (!name) continue;
    const existing = list().items.find(
      (x) => itemKey(x.name) === match,
    );
    if (!existing) {
      list().items.push({
        name,
        done: false,
        store:
          (entry.destination ? registerStore(entry.destination) : null) ||
          (storeFilter === "All stores" ? preferred(name) || catalog.stores.get(match) || "Unassigned" : storeFilter),
      });
      count++;
      rememberStore(list().items.at(-1));
      if (!savedNames.has(match) && !knownProducts.has(match)) {
        db.history.unshift(name);
        savedNames.set(match, name);
      }
    } else if (existing.done) {
      existing.done = false;
      count++;
    }
  }
  if (await save())
    toast(count ? `Added ${count} to ${list().name}` : "Already on your list");
}
function registerStore(store) {
  const options = storeNames();
  const name = options.find(name => itemKey(name) === itemKey(store.name)) || store.name;
  const label = storeLabel({ ...store, name });
  const existing = options.find(name => itemKey(name) === itemKey(label));
  if (existing) return existing;
  db.customStores ??= [];
  db.customStores.push({ ...store, name });
  return label;
}
function storeSetup() {
  const names = [...new Set([...stores.filter(name => name !== "Unassigned"),
    ...(db.customStores || []).map(store => store.name)])];
  modal("Add store or location", `<form id="store-setup">
    <label>Store name<input name="name" required maxlength="80" list="store-names" placeholder="e.g. Target"></label>
    <datalist id="store-names">${names.map(name => `<option value="${esc(name)}">`).join("")}</datalist>
    <label>Location (optional)<input name="location" maxlength="100" placeholder="e.g. South Hill"></label>
    <p>Choose the new store or location from an item’s store menu.</p>
    <button class="primary wide">Save store</button></form>`);
  $("#store-setup").onsubmit = async (e) => {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const name = fields.get("name").trim();
    const store = { name: names.find(value => itemKey(value) === itemKey(name)) || name,
      location: fields.get("location").trim() };
    if (!validStore(store)) return toast("Enter a valid store name and location.");
    if (storeNames().some(value => itemKey(value) === itemKey(storeLabel(store))))
      return toast("That store or location is already available.");
    registerStore(store);
    if (await save()) {
      dialog.close();
      toast("Saved " + storeLabel(store));
    }
  };
}
function shoppingImport() {
  modal("Import shopping list", `<p>Upload a JSON file or paste the contents. Review the items before adding them to <b>${esc(list().name)}</b>.</p>
    <label>Shopping JSON file<input type="file" id="shopping-file" accept=".json,application/json"></label>
    <label>Paste shopping JSON<textarea id="shopping-text" rows="5" placeholder="Paste the JSON here"></textarea></label>
    <details><summary>Format and AI instructions</summary>
    <p>Ask your AI to use this example. Put amounts in quantity. Include a store or branch only if you know it. Return JSON only.</p>
    <pre class="shopping-example">${esc(JSON.stringify(shoppingExample,null,2))}</pre>
    <a download="shopping-list-example.json" href="data:application/json,${encodeURIComponent(JSON.stringify(shoppingExample,null,2))}">Download example JSON</a></details>
    <p id="shopping-error" role="alert"></p>${btn("previewShopping","upload","Review items","primary wide")}`);
}
async function previewShopping() {
  const field = $("#shopping-file");
  const text = $("#shopping-text").value;
  const file = field.files[0];
  try {
    if (file?.size > 200000) throw Error("Use a shopping file under 200 KB.");
    const rows = parseShopping(file ? await file.text() : text);
    if (!field.isConnected) return;
    modal("Review shopping list", `<p>Adding to <b>${esc(list().name)}</b>. Existing items keep their store. Uncheck anything you want to leave out.</p>
      <form id="shopping-review">${rows.map(({name,destination},i) =>
        `<label class="row"><input type="checkbox" name="row" value="${i}" ${warning(name) ? "" : "checked"}><span>${esc(name)}${destination ? `<small class="import-store">${esc(storeLabel(destination))}</small>` : ""}${warning(name)}</span></label>`).join("")}
      <button class="primary wide">Add selected to ${esc(list().name)}</button></form>`);
    $("#shopping-review").onsubmit = (e) => {
      e.preventDefault();
      const selected = new FormData(e.currentTarget).getAll("row").map(i => rows[i]);
      if (!selected.length) return toast("Select at least one item.");
      storeFilter = "All stores";
      dialog.close();
      add(selected);
    };
  } catch (error) {
    if (field.isConnected) $("#shopping-error").textContent = error.message;
  }
}
function directions(r) {
  return r.steps
    ? `<h3>Directions</h3>${r.guidance ? `<p class="timing">${esc(r.guidance)}</p>` : ""}${warning(r.steps)}<ol class="directions">${r.steps
        .split(/\n+/)
        .filter((x) => x.trim())
        .map((x) => `<li>${esc(x)}</li>`)
        .join("")}</ol>`
    : "";
}
function reviewNotice(r) {
  const text =
    r.source === "New ideas"
      ? "New recipe idea · not kitchen-tested."
      : r.review;
  return text ? `<p class="note review-note">${esc(text)}</p>` : "";
}
function componentLink(r) {
  const i = db.recipes.findIndex((x) => x.id === r.component);
  return i < 0
    ? ""
    : btn("open:" + i, "book-open", "Open " + db.recipes[i].title, "wide");
}
function printRecipe(r) {
  const sheet = $("#print");
  sheet.innerHTML = `<div class="tag">My Kitchen · ${esc(r.meal)} · ${esc(r.method)}</div><h1>${esc(r.title)}</h1>${meta(r)}${note()}${reviewNotice(r)}<h3>Ingredients</h3><ul>${r.items.map((x) => `<li>${esc(x)}${warning(x)}</li>`).join("")}</ul>${directions(r)}`;
  document.title = r.title + " - My Kitchen";
  window.print();
}
window.addEventListener("afterprint", () => {
  document.title = "My Kitchen";
  $("#print").replaceChildren();
});
function detail(i, pick, initial) {
  const original = db.recipes[i];
  const {base,unit,raw,range,batch}=yieldInfo(original)
  let target=allowed(initial)?initial:base
  let r=portion(original,target)
  const rows=()=>r.items.map((x,j)=>`<label class="row"><input type="checkbox" name="ingredient" value="${j}" ${warning(x)||/optional/i.test(x)?"":"checked"}><span>${esc(x)}${warning(x)}</span></label>`).join("")
  modal(
    r.title,
    `${pick || r.photo == null ? "" : photo(r)}
 <div class="portion">
 <div class="portion-head"><b>${esc(unit)}</b><span>${original.time?icon("clock")+duration(original.time)+" original":""}</span></div>
 <div class="portion-controls">${small("less","minus","Decrease yield")}<input type="number" inputmode="decimal" id="yield" min="0.001" max="10000" step="any" required aria-label="Recipe yield" value="${target}">${small("more","plus","Increase yield")}${btn("resetYield","","Reset")}</div>
 <div class="portion-shortcuts">${[...new Set([2,4,base/2,base*2])].filter(n=>allowed(n)&&n!==base).map(n=>btn("portion:"+n,"",n===2||n===4?String(n):n===base/2?"Half":"Double")).join("")}</div>
 <small>Original ${esc(raw)}${range?" · scaled from "+base:batch?" · adjust by batch":""}</small>
 <div id="portion-status" role="status"></div></div>
 <div class="actions tools">${btn("schedule:" + i, "calendar-days", "Plan meal")}${btn("print:" + i, "printer", "Print / PDF")}</div>${note()}${reviewNotice(r)}${componentLink(r)}
 <h3>Ingredients</h3><form id="pick"><div id="amounts">${rows()}</div>
 <button class="primary wide">${icon("list-plus")}Add selected to ${esc(list().name)}</button></form>
 <div id="instructions">${directions(r)}</div>
 ${r.familyNotes ? `<h3>Family notes</h3><p class="steps">${esc(r.familyNotes)}</p>` : ""}
 <div class="actions">${btn("edit:" + i, "pencil", "Edit recipe")}${btn("delete:" + i, "trash-2", "Delete")}</div>`,
  );
  const input=$("#yield")
  const controls=$(".portion")
  function update(){
    const n=input.valueAsNumber
    const valid=allowed(n)&&input.validity.valid
    dialog.querySelectorAll(".tools button,#pick button").forEach(b=>b.disabled=!valid)
    $("#portion-status").textContent=valid?"":"Enter a positive yield up to 10,000."
    if(!valid)return
    const choices=Array.from(dialog.querySelectorAll("#amounts input"),x=>x.checked)
    target=n
    r=portion(original,target)
    $("#amounts").innerHTML=rows()
    dialog.querySelectorAll("#amounts input").forEach((x,j)=>x.checked=choices[j])
    $("#instructions").innerHTML=directions(r)
    $("#portion-status").textContent=r.guidance||""
    controls.querySelector('[data-do="less"]').disabled=target<=Math.min(1,base)
    controls.querySelector('[data-do="more"]').disabled=target>=10000
    controls.querySelectorAll(".portion-shortcuts button").forEach(b=>b.setAttribute("aria-pressed",Number(b.dataset.do.split(":")[1])===target))
  }
  input.oninput=update
  controls.onclick=e=>{
    const b=e.target.closest("button")
    if(!b)return
    const [action,value]=b.dataset.do.split(":")
    const step=base<1?base:1
    input.value=action==="portion"?value:action==="resetYield"?base:action==="more"?Math.min(10000,target+step):Math.max(step,target-step)
    update()
  }
  update()
  $("#pick").onsubmit = (e) => {
    e.preventDefault();
    const names = new FormData(e.target)
      .getAll("ingredient")
      .map((j) => r.items[j]);
    if (!names.length) return toast("Select at least one ingredient");
    dialog.close();
    add(names);
  };
}
function editor(r = {}, i = -1, importing = false) {
  modal(
    importing ? "Review recipe" : i < 0 ? "Add recipe" : "Edit recipe",
    `<form id="edit">
 <label>Recipe name<input required name="title" value="${esc(r.title)}"></label>
 <label>Cooking method<select name="method">${methods.map((m) => `<option ${(r.method || "Other") === m ? "selected" : ""}>${m}</option>`).join("")}</select></label>
 <div class="fields"><label>Meal<select name="meal">${meals.map((m) => `<option ${r.meal === m ? "selected" : ""}>${m}</option>`).join("")}</select></label>
 <label>Total min<input type="number" min="1" name="time" value="${esc(r.time)}"></label>
 <label>Yield<input name="serves" value="${esc(r.serves)}"></label></div>
 <label>Ingredients · one per line<textarea required name="items" rows="5">${esc(r.items?.join("\n"))}</textarea></label>
 <label>Directions<textarea required name="steps" rows="4">${esc(r.steps)}</textarea></label>
 <label>Family notes<textarea name="familyNotes" rows="2" placeholder="What did everyone like? What would you change next time?">${esc(r.familyNotes)}</textarea></label>
 <div id="alert"></div>${note()}<button class="primary wide">Save recipe</button>${importing ? btn("queue", "", "Back to import", "wide") : ""}</form>`,
  );
  const form = $("#edit");
  form.oninput = () =>
    ($("#alert").innerHTML = warning(
      form.elements.items.value + " " + form.elements.steps.value,
    ));
  form.oninput();
  form.onsubmit = (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    data.items = data.items
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
    if (!data.title.trim() || !data.items.length || !data.steps.trim())
      return toast("Enter a name, ingredients and directions");
    const existing = duplicate(
      data,
      db.recipes.filter((_, j) => j !== i),
    );
    if (existing)
      return toast(
        "Already saved as " +
          existing.title +
          ". Edit that recipe or give this variation a distinct name.",
      );
    limit = 0;
    if (i < 0) db.recipes.unshift({ ...data, id: uid() });
    else Object.assign(r, data);
    tab = 0;
    filter = "All recipes";
    query = "";
    if (save()) {
      if (importing) {
        queue.splice(queue.indexOf(r), 1);
        if (queue.length) return review();
      }
      dialog.close();
      toast("Recipe saved");
    }
  };
}
function promptFields() {
  const avoid = db.avoid.trim() || defaultAvoid;
  return `<div class="prompt-fields">
    <label>What do you want to make?<input id="dish" placeholder="e.g. ravioli" maxlength="300" autocomplete="off"></label>
    <label>Ingredients to avoid<textarea id="prompt-avoid" rows="2">${esc(avoid)}</textarea></label>
    <small>${db.avoid.trim() ? "From Kitchen Settings" : "Suggested starting list"} · Changes here apply to this prompt only.</small>
    <label>Extra requests (optional)<input id="prompt-extra" placeholder="e.g. no ricotta, ready in 30 minutes" maxlength="500"></label>
    ${btn("copyPrompt",null,"Copy ChatGPT prompt","primary wide")}
    <output id="prompt-status" role="status"></output>
    <details><summary>Preview prompt</summary>
    <textarea id="chat-prompt" readonly rows="8" aria-label="ChatGPT prompt"></textarea></details>
  </div>`;
}
function bindPrompt() {
  const update = () => {
    $("#prompt-status").textContent = "";
    $("#chat-prompt").value = recipePrompt({
      dish: $("#dish").value,
      avoid: $("#prompt-avoid").value,
      extra: $("#prompt-extra").value,
    });
  };
  $(".prompt-fields").oninput = update;
  update();
}
function promptBuilder() {
  modal("Recipe prompt", `${promptFields()}
    <p>Paste the prompt into ChatGPT or another AI. Copy its reply, then return here to import it.</p>
    ${btn("import","upload","Import recipe","wide")}`);
  bindPrompt();
  $("#dish").focus();
}
function importBox() {
  modal(
    "Import recipes",
    `<p>Copy the final recipe in ChatGPT, then paste it here. ${shared ? "Saving adds it to your shared HomeHub Kitchen." : "Recipes save to this device."}</p>
 <label>Recipe text<textarea id="paste" rows="6" placeholder="Recipe title&#10;Ingredients&#10;1 cup white rice&#10;Directions&#10;Cook rice…"></textarea></label>
 <p id="feedback" role="alert"></p>${btn("parse", "search", "Find recipes", "primary wide")}
 <details><summary>Get a recipe from ChatGPT</summary>
 ${promptFields()}</details>
 <label>Or choose a file<input type="file" id="file" accept=".json,.txt,.md"></label>`,
  );
  bindPrompt();
}
function review() {
  modal(
    "Review imports",
    `<p>${queue.length} found. Check the name, ingredients and steps before saving each recipe.</p>${queue.map((r, i) => row((r.title || "Untitled recipe") + (duplicate(r, db.recipes) ? " · Possible duplicate" : ""), btn("review:" + i, "pencil", "Review"))).join("")}`,
  );
}
function settings() {
  modal(
    "Kitchen settings",
    `<label>Ingredients to avoid, separated by commas<textarea id="avoid">${esc(db.avoid)}</textarea></label>
 ${note()}${btn("prefs", "check", "Save preferences", "primary")}
 <h3>Data on this device</h3><p>Nothing syncs across devices. Export a backup before clearing browser data or changing devices.</p>
 ${btn("backup", "download", "Export backup")}<label>Restore a backup<input type="file" accept=".json" id="restore"></label>`,
  );
}
document.onchange = async (e) => {
  const t = e.target;
  if (t.dataset.store != null) {
    const x = list().items[t.dataset.store];
    x.store = t.value;
    rememberStore(x);
    save();
    toast("Assigned to " + t.value);
  }
  if (t.id === "lists") {
    storeFilter = "All stores";
    db.active = Number(t.value);
    save();
  }
  if (t.dataset.index != null) {
    list().items[t.dataset.index].done = t.checked;
    save();
  }
  if (t.id === "restore" && t.files[0]) {
    try {
      const next = JSON.parse(await t.files[0].text());
      if (!valid(next)) throw Error();
      if (
        confirm(
          "Replace the meal plan, recipes, lists, history and preferences with this backup?",
        )
      ) {
        prepare(next);
        localStorage.setItem(key, JSON.stringify(next));
        db = next;
        refreshSchedules();
        dialog.close();
        render();
        toast("Backup restored");
      }
    } catch {
      toast("Unable to restore. Check the backup and available storage.");
    }
  }
};
document.onclick = async (e) => {
  const b = e.target.closest("[data-do]");
  if (!b) return;
  const [a, index, day] = b.dataset.do.split(":"),
    i = Number(index),
    r = db.recipes[i],
    items = list().items;
  switch (a) {
    case "print":
      printRecipe(portion(r,$("#yield")?.valueAsNumber));
      break;
    case "week":
    case "schedule":
    case "move":
    case "choose":
    case "unschedule":
    case "shopweek":
    case "calendar":
      plan().handle(a, i, day, $("#yield")?.valueAsNumber);
      break;
    case "close":
      dialog.close();
      break;
    case "store":
      storeFilter = ["All stores", ...storeNames()][i];
      render();
      $(".selected").scrollIntoView({ block: "nearest", inline: "nearest" });
      break;
    case "storeSetup":
      storeSetup();
      break;
    case "shoppingImport":
      shoppingImport();
      break;
    case "previewShopping":
      await previewShopping();
      break;
    case "tab":
      go(i);
      break;
    case "filter":
      filter = filters[i];
      results();
      $(".selected").scrollIntoView({ block: "nearest", inline: "nearest" });
      break;
    case "new":
      editor();
      break;
    case "edit":
      editor(r, i);
      break;
    case "delete":
      if (
        confirm(
          db.plan.some((p) => p.recipe === r.id)
            ? "Delete this recipe and remove it from every planned day?"
            : "Delete this recipe?",
        )
      ) {
        db.plan = db.plan.filter((p) => p.recipe !== r.id);
        db.recipes.splice(i, 1);
        dialog.close();
        save();
      }
      break;
    case "open":
    case "pick":
      detail(i, a === "pick", day ? db.plan[Number(day)]?.target : undefined);
      break;
    case "fav":
      r.fav = !r.fav;
      save();
      break;
    case "again":
      add([history()[i]]);
      break;
    case "list":
    case "rename": {
      const name = prompt(
        "List name",
        a === "rename" ? list().name : "",
      )?.trim();
      if (!name) return;
      if (db.lists.some((l) => l.name.toLowerCase() === name.toLowerCase()))
        return toast("That list already exists");
      storeFilter = "All stores";
      if (a === "list") db.active = db.lists.push({ name, items: [] }) - 1;
      else list().name = name;
      save();
      break;
    }
    case "scheduleList":
      scheduleList();
      break;
    case "removeSchedule":
      setSchedule(list(), null);
      dialog.close();
      if (shared) render();
      else save();
      break;
    case "finishTrip":
      if (confirm("Discard this one-time list and its items? Your item history stays available.")) {
        const old = list();
        db.lists.splice(db.active, 1);
        if (!db.lists.length) db.lists.push({ name: "Groceries", items: [] });
        db.active = 0;
        storeFilter = "All stores";
        if (await save()) setSchedule(old, null);
      }
      break;
    case "startTrip":
      if (confirm("Uncheck all items on this shared list for the new trip?")) {
        const current = list();
        current.items.forEach(item => item.done = false);
        if (await save()) {
          setSchedule(current, { ...scheduleFor(current), current: today() });
          render();
        }
      }
      break;
    case "deleteList":
      if (confirm("Delete this list and its items?")) {
        const old = list();
        db.lists.splice(db.active, 1);
        db.active = 0;
        if (await save()) setSchedule(old, null);
      }
      break;
    case "clear":
      if (scheduleFor(list())?.days?.length &&
          !confirm("Remove checked items at the selected stores from future trips too?")) break;
      list().items = items.filter(
        (x) =>
          !x.done ||
          (storeFilter !== "All stores" && storeOf(x) !== storeFilter),
      );
      save();
      break;
    case "remove":
      items.splice(i, 1);
      save();
      break;
    case "change": {
      const name = prompt("Item and quantity", items[i].name)?.trim();
      if (name) {
        const key = itemKey(name);
        if (items.some((item, j) => j !== i && itemKey(item.name) === key))
          return toast("That item is already on this list.");
        items[i].name = name;
        rememberStore(items[i]);
        if (!history().some(savedName => itemKey(savedName) === key))
          db.history.unshift(name);
        save();
      }
      break;
    }
    case "settings":
      settings();
      break;
    case "prefs":
      db.avoid = $("#avoid").value;
      dialog.close();
      save();
      toast("Preferences saved");
      break;
    case "backup": {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(db)], { type: "application/json" }),
      );
      link.download =
        "kitchen-backup-" + new Date().toISOString().slice(0, 10) + ".json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      break;
    }
    case "prompt":
      promptBuilder();
      break;
    case "import":
      queue = [];
      importBox();
      break;
    case "copyPrompt": {
      const prompt = $("#chat-prompt");
      const feedback = $("#prompt-status");
      try {
        await navigator.clipboard.writeText(prompt.value);
        feedback.textContent = "Copied. Paste it into your chat.";
      } catch {
        prompt.closest("details").open = true;
        prompt.focus();
        prompt.select();
        feedback.textContent = "Use Copy on the selected text.";
      }
      break;
    }
    case "parse": {
      const file = $("#file").files[0],
        status = $("#feedback");
      try {
        status.textContent = "Looking for recipes…";
        const candidates = extract(
          file ? await file.text() : $("#paste").value,
        );
        queue = [];
        for (const candidate of candidates) {
          const found = duplicate(candidate, [...db.recipes, ...queue]);
          if (
            !found ||
            found.steps !== candidate.steps ||
            JSON.stringify(found.items) !== JSON.stringify(candidate.items)
          )
            queue.push(candidate);
        }
        if (candidates.length && !queue.length) {
          status.textContent = "Already saved. No new recipes found.";
          return;
        }
        if (!status.isConnected) return;
        if (queue.length) review();
        else
          status.textContent =
            "No recipes found. Include an Ingredients heading and a Directions heading on separate lines.";
      } catch {
        status.textContent =
          "Could not read this file. Try pasting one recipe or choosing an extracted JSON file.";
      }
      break;
    }
    case "queue":
      review();
      break;
    case "review":
      editor(queue[i], -1, true);
      break;
  }
};
dialog.onclose = () => {
  document.body.append($("#toast"));
  dialog.innerHTML = "";
  $("#print").replaceChildren();
  queue = [];
};
window.addEventListener("storage", (e) => {
  if (e.key === key && e.newValue) {
    db = prepare(JSON.parse(e.newValue));
    dialog.close();
    render();
    toast("Updated in another tab");
  }
});
refreshSchedules();
render();
let lastDay = today();
function checkShoppingDay() {
  if (document.hidden) return;
  if (today() === lastDay) return;
  lastDay = today();
  refreshSchedules();
  if (tab === 1 && !dialog.open) $(".trip-bar").innerHTML =
    btn("scheduleList","calendar-days",tripLabel(scheduleFor(list()))) + tripActions();
}
document.addEventListener("visibilitychange", checkShoppingDay);
setInterval(checkShoppingDay, 60000);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js");
