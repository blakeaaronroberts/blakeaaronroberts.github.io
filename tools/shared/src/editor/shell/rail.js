// WB2.3: the Workbench's icon rail and flyout as pure state (no DOM, so Deno tests cover it). The rail is a narrow strip of one
// icon button per side pane the module in view lists (data-views); a button opens its pane in the flyout, which pushes the module
// when kept open (1024 px and up) and lies over it otherwise. app.js draws it and keeps the saved choices in the editor's options.
//
//   paneKey(title)                          the pane's key: its title, lower case, words joined by "-"
//   railPanes(panes, view)                  the panes the rail lists for a module, in order
//   togglePane(open, key, panes)            the open keys after a rail button: document panes one at a time, the others stack
//   normalizeRail(saved)                    { open, keep, dock } from saved options, anything unknown dropped
//   flyoutLayout({ width, keep, dock, panes, open })   { rail, flyout, push, dock } for the Workbench's width
//   hideOrRestore(open, last, panes)        Ctrl+B: { open, last } hiding what is open, or bringing the last panes back
//   resizeKey(key, width, dock)             the flyout's width after an arrow, Home or End; null for other keys
//   fitFor(width)                           "narrow" (under 600), "compact" (under 900), "medium" (under 1024) or "wide": the layout's width class
//   needsRefit(wasPush, push, fitted)       whether the camera is fitted again: the flyout started or stopped pushing and the view is still the fitted one
//   a pane's own `icon` (16-unit markup) is drawn before RAIL_ICONS[key]
//   RAIL_ICONS                              key -> 16-unit line drawing (paths, circles, rects), 1.5 px stroke in currentColor

import { normalizeFloat } from "./float.js";

/** The flyout pushes the module from this width; under SINGLE_BELOW there is no rail (the ⋯ sheet lists the panes). */
export const KEEP_FROM = 1024, SINGLE_BELOW = 600;
export const WIDTH_MIN = 160, WIDTH_MAX = 480, WIDTH_STEP = 16;
/** A first visit to the Schematic tab shows the parts palette; every other module starts with the flyout closed. */
const FIRST_OPEN = { figure: ["elements"], blocks: ["symbols"], fsm: ["states"], form: ["inputs"], truth: ["inputs"], kmap: ["inputs"], solver: ["inputs"], numbers: ["inputs"], requirements: ["inputs"] };
const VIEWS = ["figure", "timing", "sim", "function", "fsm", "sv", "spice", "waveforms", "interface", "document", "blocks", "slide", "form", "truth", "kmap", "solver", "numbers", "requirements"];

export const paneKey = (title) => String(title).trim().toLowerCase().replace(/\s+/g, "-");

/**
 * `panes`: [{ key, title, views (an array, or null for a pane with its own rule), group (one at a time), present }]. `view` is one
 * module, or both modules of a split view (the one in view first): the second one's own panes follow, its first marked `next`,
 * and a key the first one already used gets a number (its icon stays).
 */
export function railPanes(panes, view) {
  const listed = [], seen = new Set(), keys = new Set();
  [view].flat().forEach((v, i) => {
    let first = i > 0;
    for (const p of panes) {
      if (!p.views?.includes(v) || seen.has(p)) continue;
      seen.add(p);
      let key = p.key;
      for (let n = 2; keys.has(key); n++) key = `${p.key}-${n}`;
      keys.add(key);
      listed.push(key === p.key && !first ? p : { ...p, key, iconKey: p.key, ...(first ? { next: true } : {}) });
      first = false;
    }
  });
  const own = panes.filter((p) => !p.views && p.present);
  return listed.length ? [...listed, ...own] : [];
}

/** WBFX2: exactly one pane is open at a time. A rail button opens its pane and closes the one before; the open pane's button closes it. */
export function togglePane(open, key, _panes) {
  return open.includes(key) && open.length === 1 ? [] : [key];
}

/** `opts.slide`: the tool's default for an unset wrench (see normalizeFloat). */
export function normalizeRail(saved, opts = {}) {
  const open = {};
  for (const v of VIEWS) {
    const list = saved?.open?.[v];
    open[v] = Array.isArray(list) ? list.filter((k) => typeof k === "string").slice(-1) : [...(FIRST_OPEN[v] ?? [])];   // WBFX2: one at most, the last saved
  }
  return { open, keep: typeof saved?.keep === "boolean" ? saved.keep : null, dock: saved?.dock === "right" ? "right" : "left", float: normalizeFloat(saved?.float, opts) };
}

/** RAIL1b: the options keep the rail without its float layout; the layout is its own saved part (a project carries it). */
export function railForOptions(rail) { const { float: _f, ...rest } = rail ?? {}; return rest; }
export const layoutText = (float, opts) => JSON.stringify(normalizeFloat(float, opts));
/** The saved layout text, else the old options value (older saves), else the defaults. */
export function loadLayout(text, legacy, opts) {
  let v; try { v = text ? JSON.parse(text) : undefined; } catch { v = undefined; }
  return normalizeFloat(v && typeof v === "object" ? v : legacy, opts);
}

/**
 * WB2.4: the layout follows the width of the editor's own box (a drawer, an embed, the Workbench), not the window's. The class goes
 * on `.fe` as data-fit and editor.css reads it. 0 or an unmeasured width counts as wide, so the first paint is the desktop one.
 */
export function fitFor(width) {
  if (!(width > 0)) return "wide";
  return width < SINGLE_BELOW ? "narrow" : width < 900 ? "compact" : width < KEEP_FROM ? "medium" : "wide";
}

/** The flyout pushed or stopped pushing: the canvas origin moved, so a camera still at its fit is fitted again (one refit, never a reader's own view). */
export const needsRefit = (wasPush, push, fitted) => !!fitted && wasPush !== push;

/** `sheet`: the host has a ⋯ sheet for the panes on a phone (the Workbench), so there is no rail under 600 px; a page without one keeps it. */
export function flyoutLayout({ width, keep, dock, panes, open, sheet = true }) {
  const rail = panes > 0 && (!sheet || width >= SINGLE_BELOW), flyout = rail && open > 0;
  const kept = typeof keep === "boolean" ? keep : true;
  return { rail, flyout, push: flyout && kept && width >= KEEP_FROM, dock: dock === "right" ? "right" : "left" };
}

export function hideOrRestore(open, last, panes) {
  const keys = new Set(panes.map((p) => p.key));
  if (open.length) return { open: [], last: [...open] };
  const back = last.filter((k) => keys.has(k)).slice(-1);
  return { open: back.length ? back : panes.slice(0, 1).map((p) => p.key), last };
}

export function resizeKey(key, width, dock) {
  const grow = dock === "right" ? "ArrowLeft" : "ArrowRight", shrink = dock === "right" ? "ArrowRight" : "ArrowLeft";
  if (key === "Home") return WIDTH_MIN;
  if (key === "End") return WIDTH_MAX;
  if (key === grow) return Math.min(WIDTH_MAX, width + WIDTH_STEP);
  if (key === shrink) return Math.max(WIDTH_MIN, width - WIDTH_STEP);
  return null;
}

export const RAIL_ICONS = {
  symbols: '<rect x="2" y="3" width="6" height="5"/><circle cx="11" cy="11" r="3"/><path d="M8 5.5h3M4 8v3"/>',
  views: '<rect x="2" y="2" width="12" height="12"/><rect x="5" y="5" width="6" height="6"/>',
  states: '<circle cx="5" cy="8" r="3"/><circle cx="12" cy="8" r="2"/><path d="M8 8h2"/>',
  "sim-stimulus": '<path d="M2 11h3V5h4v6h5"/>',
  "sim-state": '<rect x="3" y="3" width="10" height="10"/><path d="M6 6h4v4H6z"/>',
  "sim-breakpoints": '<circle cx="8" cy="8" r="5"/><circle cx="8" cy="8" r="2"/>',
  inputs: '<rect x="2" y="3" width="12" height="4"/><rect x="2" y="9" width="12" height="4"/><path d="M4 4v2M4 10v2"/>',
  results: '<path d="M2 4h7M2 8h5M2 12h6M10 11l2 2 3-4"/>',
  elements: '<rect x="2" y="2" width="4" height="4"/><rect x="10" y="2" width="4" height="4"/><rect x="2" y="10" width="4" height="4"/><path d="M12 10v4M10 12h4"/>',
  selection: '<path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/><rect x="6" y="6" width="4" height="4"/>',
  figure: '<path d="M4 2h5l3 3v9H4zM9 2v3h3M6 9h4M6 12h4"/>',
  calculate: '<rect x="3" y="2" width="10" height="12"/><path d="M5 5h6M5 8h.01M8 8h.01M11 8h.01M5 11h.01M8 11h.01M11 11h.01"/>',
  export: '<path d="M3 5v8h10V5M8 11V2M5 5l3-3 3 3"/>',
  theme: '<circle cx="8" cy="8" r="6"/><path d="M8 2a6 6 0 0 1 0 12z" fill="currentColor"/>',
  slide: '<rect x="2" y="2" width="12" height="8"/><path d="M8 10v3M5 13h6"/>',
  "node-levels": '<path d="M2 12h3V4h5v8h4"/>',
  frames: '<rect x="2" y="2" width="12" height="12"/><rect x="4" y="7" width="8" height="2"/><path d="M4 4h.01M8 4h.01M12 4h.01M4 12h.01M8 12h.01M12 12h.01"/>',
  backdrop: '<rect x="2" y="3" width="12" height="10"/><circle cx="6" cy="7" r="1"/><path d="M2 12l4-3 3 2 2-2 3 3"/>',
  warnings: '<path d="M8 2l6 12H2z"/><path d="M8 6v4M8 12h.01"/>',
  "timing-controls": '<path d="M2 5h12M2 11h12"/><circle cx="6" cy="5" r="1.5"/><circle cx="10" cy="11" r="1.5"/>',
};

/**
 * BUG1, WBFX2: the pane a module opens when it comes into view, from its saved list. Only panes the module lists count and only one
 * opens (the last saved), the same rule togglePane keeps, so the saved list and the rail never disagree.
 */
export function openFor(saved, panes) {
  const listed = new Set(panes.map((p) => p.key));
  return [...new Set(saved ?? [])].filter((k) => listed.has(k)).slice(-1);   // WBFX2: one pane, the last saved
}
