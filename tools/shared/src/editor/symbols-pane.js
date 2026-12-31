// The Symbols pane (SHELL1.8): categories of tiles, a search box and a family pop-over, from a catalog the tool supplies.
// catalog: [{ id, title, items: [{ mode, label, title?, keywords?, family?: [{ name, label, values: [[value, label]], default }] }] }]
// A tile places by setting its mode (a family tile at its defaults, and opens the pop-over), a chosen value restarts the mode with `args`
// ({ [name]: value }). The same mechanism as the schematic's palette (sections, filter, size pop-over), over the tool's own list.
// No document logic here; the editor passes `tile(item)` (button html) and `place(mode, args)`.
import { SYMBOLSHTML } from "../strings.js";

const e2 = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/** The catalog narrowed to the items matching `query` (label, title, keywords, category title; case ignored); empty categories drop out. */
export function filterCatalog(catalog, query) {
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return catalog;
  return catalog
    .map((c) => ({ ...c, items: c.items.filter((i) => [i.label, i.title ?? "", c.title, ...(i.keywords ?? [])].join(" ").toLowerCase().includes(q)) }))
    .filter((c) => c.items.length);
}

/** The accordion: one category open at a time; while a query is typed every match is open. */
export function listHtml(catalog, { query = "", open = null, tile }) {
  const shown = filterCatalog(catalog, query), all = !!String(query).trim();
  if (!shown.length) return `<p class="fe-hint fe-sym-none">${SYMBOLSHTML.noSymbolsMatch}</p>`;
  const cur = shown.some((c) => c.id === open) ? open : shown[0].id;
  return shown.map((c) => {
    const on = all || c.id === cur;
    return `<section class="fe-sym-cat" data-cat="${e2(c.id)}"><button type="button" class="fe-sym-head label-mono" data-sym-cat="${e2(c.id)}" aria-label="${e2(c.title)}" aria-expanded="${on}">${e2(c.title)} <span class="fe-count">${c.items.length}</span></button>${on ? `<div class="fe-symbols" role="group" aria-label="${e2(c.title)}">${c.items.map(tile).join("")}</div>` : ""}</section>`;
  }).join("");
}

/** The pop-over: one fieldset of value buttons per parameter; with several parameters a Place button. */
export function familyHtml(item, picked) {
  const ps = item.family;
  return `<div class="fe-popover fe-sym-popover" role="dialog" aria-label="${e2(item.label)}: choose a size"><p class="label-mono">${e2(item.label)}</p>${ps.map((q) => `<fieldset><legend>${e2(q.label)}</legend><div class="fe-pop-values">${q.values.map(([v, name]) => `<button type="button" data-p="${e2(q.name)}" data-v="${e2(v)}" aria-pressed="${String(picked[q.name]) === String(v)}">${e2(name)}</button>`).join("")}</div></fieldset>`).join("")}${ps.length > 1 ? `<button type="button" class="btn btn-sm fe-btn fe-pop-place">${SYMBOLSHTML.place}</button>` : ""}<p class="fe-hint">Default: ${ps.map((q) => e2(q.values.find(([v]) => v === q.default)?.[1] ?? q.default)).join(", ")}. Esc closes.</p></div>`;
}

/**
 * Wire a Symbols pane. `el` holds `.fe-sym-search` (input), `.fe-sym-list` and `.fe-sym-pop`. `tile(item)` is a tile's html,
 * `place(mode, args)` starts placing, `rendered()` runs after the list is redrawn (the buttons are new). Returns { render, close, destroy }.
 */
export function mountSymbols(el, { catalog, tile, place, rendered = () => {}, listen }) {
  const list = el.querySelector(".fe-sym-list"), pop = el.querySelector(".fe-sym-pop"), search = el.querySelector(".fe-sym-search");
  let query = "", open = catalog[0]?.id ?? null, current = null, picked = {};
  const find = (mode) => catalog.flatMap((c) => c.items).find((i) => i.mode === mode);
  const render = () => { list.innerHTML = listHtml(catalog, { query, open, tile }); rendered(); };
  const close = () => { current = null; pop.innerHTML = ""; };
  const choose = () => { const item = current, args = { ...picked }; close(); place(item.mode, args); };
  listen(search, "input", () => { query = search.value ?? ""; close(); render(); });
  listen(el, "click", (e) => {
    const head = e.target?.closest?.("[data-sym-cat]");
    if (head) { open = head.dataset.symCat; close(); render(); return; }
    const t = e.target?.closest?.("[data-family]");
    if (t) {
      const item = find(t.dataset.cmd);
      if (!item) return;
      if (current?.mode === item.mode) { close(); return; }   // the click that switches the tool off closes the pop-over
      current = item; picked = Object.fromEntries(item.family.map((q) => [q.name, q.default]));
      pop.innerHTML = familyHtml(item, picked);
      return;
    }
    const v = e.target?.closest?.("[data-v]");
    if (v && current) {
      picked[v.dataset.p] = v.dataset.v;
      if (current.family.length === 1) choose();
      else for (const b of pop.querySelectorAll(`[data-p="${v.dataset.p}"]`)) b.setAttribute("aria-pressed", String(b === v));
      return;
    }
    if (e.target?.closest?.(".fe-pop-place") && current) choose();
  });
  listen(el, "keydown", (e) => { if (e.key === "Escape" && current) { close(); e.stopPropagation?.(); } });
  render();
  return { render, close, get query() { return query; }, get open() { return open; } };
}
