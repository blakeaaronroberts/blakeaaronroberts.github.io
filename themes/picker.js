// UX1g: the visitor's palette. Light and dark stay with Quarto's toggle; this picks the palette.
//   setPalette(id, {doc, win})   validates, sets html[data-palette] (blueprint removes it), stores it; returns the id used
//   initPalette({doc, win})      applies the stored choice (run early to avoid a flash)
//   mountPicker(host, {doc, win}) a menu of the palettes in `host`; returns the button
import { PALETTES } from "./palettes.js";
export const PALETTE_KEY = "ts-palette";
export const DEFAULT_PALETTE = "blueprint";

export function storedPalette(win = globalThis.window) {
  try { const v = win?.localStorage?.getItem(PALETTE_KEY); return v in PALETTES ? v : DEFAULT_PALETTE; } catch { return DEFAULT_PALETTE; }
}

export function setPalette(id, { doc = document, win = window } = {}) {
  const use = id in PALETTES ? id : DEFAULT_PALETTE;
  if (use === DEFAULT_PALETTE) doc.documentElement.removeAttribute("data-palette"); else doc.documentElement.setAttribute("data-palette", use);
  try { win.localStorage?.setItem(PALETTE_KEY, use); } catch { /* blocked storage */ }
  return use;
}

export const initPalette = ({ doc = document, win = window } = {}) => setPalette(storedPalette(win), { doc, win });

// On-screen text for the picker (kept here: tools/*/strings.md is per-tool).
export const PICKER_STRINGS = { label: "Choose colour theme", menu: "Colour theme" };
const ICON = '<svg class="ui-palette-icon" viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true" focusable="false"><path d="M8 1.8a6.2 6.2 0 1 0 0 12.4c1 0 1.4-.7 1.1-1.4-.4-.9.1-1.8 1.1-1.8h1.2a2.6 2.6 0 0 0 2.6-2.6C14 5.3 11.4 1.8 8 1.8z"/><circle cx="5" cy="7.5" r=".9" fill="currentColor" stroke="none"/><circle cx="8" cy="5" r=".9" fill="currentColor" stroke="none"/><circle cx="11" cy="7" r=".9" fill="currentColor" stroke="none"/></svg>';

export function mountPicker(host, { doc = document, win = window } = {}) {
  const wrap = doc.createElement("div");
  wrap.className = "ui-palette";
  wrap.innerHTML = `<button type="button" class="ui-palette-btn" aria-label="${PICKER_STRINGS.label}" data-tip="${PICKER_STRINGS.label}" aria-haspopup="menu" aria-expanded="false" data-palette-button>${ICON}</button><div class="ui-palette-menu" role="menu" aria-label="${PICKER_STRINGS.menu}" hidden>${Object.entries(PALETTES).map(([id, p]) => `<button type="button" role="menuitemradio" class="ui-palette-item" data-palette="${id}" aria-checked="false">${p.label}</button>`).join("")}</div>`;
  host.append(wrap);
  const button = wrap.querySelector("[data-palette-button]"), menu = wrap.querySelector(".ui-palette-menu");
  const mark = (cur) => { for (const b of menu.querySelectorAll("[data-palette]")) b.setAttribute("aria-checked", String(b.dataset.palette === cur)); };
  const open = (yes) => { menu.hidden = !yes; button.setAttribute("aria-expanded", String(yes)); if (yes) (menu.querySelector("[aria-checked=true]") ?? menu.querySelector("[data-palette]"))?.focus?.(); };
  button.addEventListener("click", () => open(menu.hidden));
  // Menu-button keys: Arrow Down or Up on the button opens the menu (focus lands on the current palette).
  button.addEventListener("keydown", (e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault?.(); open(true); } });
  // Arrow keys, Home and End move focus among the menuitemradio items; the list wraps.
  menu.addEventListener("keydown", (e) => {
    const items = [...menu.querySelectorAll("[data-palette]")], n = items.length, i = items.indexOf(e.target);
    const to = { ArrowDown: (i + 1) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined || n === 0) return;
    e.preventDefault?.(); items[to].focus?.();
  });
  menu.addEventListener("click", (e) => { const b = e.target?.closest?.("[data-palette]"); if (!b) return; mark(setPalette(b.dataset.palette, { doc, win })); open(false); });
  doc.addEventListener?.("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { open(false); button.focus?.(); } });
  doc.addEventListener?.("click", (e) => { if (!menu.hidden && !wrap.contains?.(e.target)) open(false); });
  mark(storedPalette(win));
  return button;
}

