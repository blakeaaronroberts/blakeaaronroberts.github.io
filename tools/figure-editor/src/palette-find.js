// F21.2: a search box and a recents row in the Elements pane, laid over the editor without reaching into it (as menus.js
// does). Results and recents are copies of the pane's own tiles (same data-type, data-preset or data-module), so the
// Schematic Editor's click handler on the pane places them: a family still opens its size popover, a keyboard press
// still starts keyboard placing.
//
//   paletteFind(element, { storage, store }, life)   after the editor has mounted; returns { refresh, query } or null
//
// Recents are a per-viewer convenience: kept in localStorage under `<storage>palette-recents`, every read and write in
// try/catch, so a browser that refuses storage still gets search and a recents row for the session.
//
// Keyboard: Tab reaches the box; typing filters; Enter places the first match; Down moves into the results (or the
// recents row); arrows move along a row; Left or Up from the first tile goes back to the box; Escape in the box clears it.

import { W, fill } from "./strings.js";

export const RECENT_MAX = 6;
const ITEM = "[data-type], [data-preset], [data-module]";
const COPIED = ["class", "data-type", "data-preset", "data-module", "data-tip", "aria-haspopup", "disabled"];

/** The key a tile is remembered by: "type:and2", "preset:alu", "module:half_adder". */
export function itemKey(button) {
  const d = button.dataset;
  if (d.type) return `type:${d.type}`;
  if (d.preset) return `preset:${d.preset}`;
  if (d.module) return `module:${d.module}`;
  return null;
}

/** How well an item matches: 0 best, -1 no match. Every word of the query must appear in the name, type or tip. */
export function matchScore(item, query) {
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return -1;
  const direct = score(item, q);
  if (direct >= 0) return direct;
  // A sized form ("and3", "3-input and", "4:1 mux", "decoder 3:8") finds its family, one entry per family (F21.1);
  // the size is then chosen in the family's popover.
  const loose = sizeless(q);
  return loose && loose !== q ? (score(item, loose) >= 0 ? score(item, loose) + 5 : -1) : -1;
}
const SIZE_WORD = /^(\d+([:x×-]\d+)*|\d+-?(input|inputs|bit|bits|way|to-\d+)|inputs?|bits?|to)$/;
export const sizeless = (q) => q.split(/\s+/).filter((w) => !SIZE_WORD.test(w)).map((w) => w.replace(/^([a-z_]*[a-z])_?\d+$/, "$1")).join(" ").trim();
function score(item, q) {
  const name = String(item.name ?? "").toLowerCase(), type = String(item.type ?? "").toLowerCase(), tip = String(item.tip ?? "").toLowerCase();
  const all = `${name} ${type} ${tip}`;
  if (!q.split(/\s+/).every((w) => all.includes(w))) return -1;
  if (name.startsWith(q)) return 0;
  if (name.split(/[\s_\-()]+/).some((w) => w.startsWith(q))) return 1;
  if (name.includes(q)) return 2;
  if (type.includes(q)) return 3;
  return 4;
}

/** Items matching the query, best first; equal scores keep the pane's order. Duplicate keys are dropped. */
export function findParts(items, query) {
  const seen = new Set();
  return items
    .filter((it) => it.key && !seen.has(it.key) && seen.add(it.key))
    .map((it, i) => ({ it, i, s: matchScore(it, query) }))
    .filter((r) => r.s >= 0)
    .sort((a, b) => a.s - b.s || a.i - b.i)
    .map((r) => r.it);
}

/** The recents list with `key` moved to the front, at most `max` long. */
export function pushRecent(list, key, max = RECENT_MAX) {
  if (!key) return list.slice(0, max);
  return [key, ...list.filter((k) => k !== key)].slice(0, max);
}

/** Recents from storage; anything unreadable or malformed is an empty list. */
export function readRecents(store, key) {
  try {
    const v = JSON.parse(store?.getItem(key) ?? "[]");
    return Array.isArray(v) ? v.filter((k) => typeof k === "string" && /^(type|preset|module):./.test(k)).slice(0, RECENT_MAX) : [];
  } catch { return []; }
}

/** Saves recents; false when storage refuses (private window, quota, blocked site data). */
export function writeRecents(store, key, list) {
  try { if (!store) return false; store.setItem(key, JSON.stringify(list)); return true; } catch { return false; }
}

const escAttr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const tileHtml = (b) => `<li><button type="button"${COPIED.filter((a) => b.hasAttribute(a)).map((a) => {
  const v = b.getAttribute(a);
  return v === "" ? ` ${a}` : ` ${a}="${escAttr(v)}"`;
}).join("")}>${b.innerHTML}</button></li>`;

const defaultStore = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

export function paletteFind(element, { storage = "figure-editor/", store = defaultStore() } = {}, life = null) {
  const pane = element.querySelector(".fe-palette");
  const cats = pane?.querySelector(".fe-cats");
  if (!pane || !cats) return null;
  const KEY = `${storage}palette-recents`;
  let recents = readRecents(store, KEY);

  cats.insertAdjacentHTML("beforebegin", `<div class="fe-find">`
    + `<input type="search" class="form-control form-control-sm fe-find-input" placeholder="${escAttr(W.findPlaceholder)}" aria-label="${escAttr(W.findLabel)}" autocomplete="off" spellcheck="false">`
    + `<p class="fe-find-status label-mono" aria-live="polite"></p>`
    + `<nav class="fe-find-results" aria-label="${escAttr(W.findResults)}" hidden><ul class="fe-parts"></ul></nav>`
    + `<nav class="fe-recents" aria-label="${escAttr(W.recent)}" hidden><span class="label-mono">${W.recent}</span><ul class="fe-parts"></ul></nav>`
    + `</div>`);
  const box = pane.querySelector(".fe-find");
  const input = box.querySelector(".fe-find-input");
  const status = box.querySelector(".fe-find-status");
  const results = box.querySelector(".fe-find-results");
  const recentRow = box.querySelector(".fe-recents");

  const tiles = () => [...cats.querySelectorAll(ITEM)];
  const items = () => tiles().map((b) => ({ key: itemKey(b), name: b.querySelector("span")?.textContent ?? "", type: b.dataset.type ?? b.dataset.preset ?? b.dataset.module ?? "", tip: b.getAttribute("data-tip") ?? "", button: b }));

  function renderRecents() {
    const byKey = new Map(tiles().map((b) => [itemKey(b), b]));
    const shown = recents.map((k) => byKey.get(k)).filter(Boolean);   // a module from another file, or a type gone from the pack, is skipped
    recentRow.querySelector("ul").innerHTML = shown.map(tileHtml).join("");
    recentRow.hidden = !shown.length || !!query();
  }
  function renderResults() {
    const q = query();
    cats.hidden = !!q;
    results.hidden = !q;
    if (!q) { results.querySelector("ul").innerHTML = ""; status.textContent = ""; renderRecents(); return; }
    const found = findParts(items(), q);
    results.querySelector("ul").innerHTML = found.map((it) => tileHtml(it.button)).join("");
    status.textContent = found.length ? fill(W.findCount, { count: found.length }) : fill(W.findNone, { query: q });
    recentRow.hidden = true;
  }
  const query = () => String(input.value ?? "").trim();
  function refresh() { renderResults(); renderRecents(); }

  input.addEventListener("input", renderResults);
  // The editor's single-key commands stay quiet while the box has the keyboard.
  input.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape" && input.value) { e.preventDefault(); input.value = ""; renderResults(); }
    else if (e.key === "Enter") { const first = results.querySelector(ITEM); if (query() && first && !first.disabled) { e.preventDefault(); first.click(); } }
    else if (e.key === "ArrowDown") { const row = query() ? results : recentRow; const first = row.hidden ? null : row.querySelector(ITEM); if (first) { e.preventDefault(); first.focus(); } }
  });
  // Arrows along the results or recents row; Left or Up from the first tile returns to the box. Escape stays the editor's
  // (it cancels placing).
  box.addEventListener("keydown", (e) => {
    const b = e.target.closest?.(ITEM);
    if (!b) return;
    const row = b.closest(".fe-find-results, .fe-recents");
    const list = [...row.querySelectorAll(ITEM)], i = list.indexOf(b);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (step === -1 && i === 0) { e.preventDefault(); e.stopPropagation(); input.focus(); return; }
    if (step && list[i + step]) { e.preventDefault(); e.stopPropagation(); list[i + step].focus(); }
  });
  // A tile chosen anywhere in the pane is remembered. The row is redrawn at once unless the tile was in it, so a family
  // popover never loses the button it opened from; that row's new order shows on the next change.
  pane.addEventListener("click", (e) => {
    const b = e.target.closest?.(ITEM);
    if (!b || b.disabled || !pane.contains(b)) return;
    recents = pushRecent(recents, itemKey(b));
    writeRecents(store, KEY, recents);
    if (!recentRow.contains(b)) renderRecents();
  });
  // The editor redraws its tiles (pack, theme, the file's modules): results and recents follow.
  if (typeof MutationObserver === "function") {
    const watch = new MutationObserver(refresh);
    if (life) life.observe(watch, cats, { childList: true }); else watch.observe(cats, { childList: true });
  }
  refresh();
  return { refresh, query, recents: () => recents.slice() };
}
