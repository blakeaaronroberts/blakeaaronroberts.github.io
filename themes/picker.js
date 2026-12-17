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

export function mountPicker(host, { doc = document, win = window } = {}) {
  const wrap = doc.createElement("div");
  wrap.className = "ui-palette";
  wrap.innerHTML = `<button type="button" class="ui-btn" aria-haspopup="true" aria-expanded="false" data-palette-button>Theme</button><div class="ui-menu" role="menu" hidden>${Object.entries(PALETTES).map(([id, p]) => `<button type="button" role="menuitemradio" class="ui-menu-item" data-palette="${id}" aria-checked="false">${p.label}</button>`).join("")}</div>`;
  host.append(wrap);
  const button = wrap.querySelector("[data-palette-button]"), menu = wrap.querySelector(".ui-menu");
  const mark = (cur) => { for (const b of menu.querySelectorAll("[data-palette]")) b.setAttribute("aria-checked", String(b.dataset.palette === cur)); };
  const open = (yes) => { menu.hidden = !yes; button.setAttribute("aria-expanded", String(yes)); };
  button.addEventListener("click", () => open(menu.hidden));
  menu.addEventListener("click", (e) => { const b = e.target?.closest?.("[data-palette]"); if (!b) return; mark(setPalette(b.dataset.palette, { doc, win })); open(false); });
  doc.addEventListener?.("keydown", (e) => { if (e.key === "Escape") open(false); });
  mark(storedPalette(win));
  return button;
}
