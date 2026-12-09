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
//   RAIL_ICONS                              key -> 16-unit line drawing (paths, circles, rects), 1.5 px stroke in currentColor

/** The flyout pushes the module from this width; under SINGLE_BELOW there is no rail (the ⋯ sheet lists the panes). */
export const KEEP_FROM = 1024, SINGLE_BELOW = 600;
export const WIDTH_MIN = 160, WIDTH_MAX = 480, WIDTH_STEP = 16;
/** A first visit to the Schematic tab shows the parts palette; every other module starts with the flyout closed. */
const FIRST_OPEN = { figure: ["elements"] };
const VIEWS = ["figure", "timing", "sim", "function", "machine", "sv", "blocks", "slide"];

export const paneKey = (title) => String(title).trim().toLowerCase().replace(/\s+/g, "-");

/** `panes`: [{ key, title, views (an array, or null for a pane with its own rule), group (one at a time), present }]. */
export function railPanes(panes, view) {
  const listed = panes.filter((p) => (p.views ? p.views.includes(view) : false));
  const own = panes.filter((p) => !p.views && p.present);
  return listed.length ? [...listed, ...own] : [];
}

export function togglePane(open, key, panes) {
  if (open.includes(key)) return open.filter((k) => k !== key);
  const grouped = panes.find((p) => p.key === key)?.group;
  const groupKeys = new Set(panes.filter((p) => p.group).map((p) => p.key));
  return [...(grouped ? open.filter((k) => !groupKeys.has(k)) : open), key];
}

export function normalizeRail(saved) {
  const open = {};
  for (const v of VIEWS) {
    const list = saved?.open?.[v];
    open[v] = Array.isArray(list) ? [...new Set(list.filter((k) => typeof k === "string"))] : [...(FIRST_OPEN[v] ?? [])];
  }
  return { open, keep: typeof saved?.keep === "boolean" ? saved.keep : null, dock: saved?.dock === "right" ? "right" : "left" };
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
  const back = last.filter((k) => keys.has(k));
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
  elements: '<rect x="2.5" y="2.5" width="4.5" height="4.5"/><rect x="9" y="2.5" width="4.5" height="4.5"/><rect x="2.5" y="9" width="4.5" height="4.5"/><path d="M9 11.25h4.5M11.25 9v4.5"/>',
  selection: '<path d="M2.5 5.5V2.5h3M10.5 2.5h3v3M13.5 10.5v3h-3M5.5 13.5h-3v-3"/><rect x="6" y="6" width="4" height="4"/>',
  figure: '<path d="M4 2h5l3 3v9H4zM9 2v3h3M6 8.5h4M6 11h4"/>',
  logic: '<path d="M2 5h3M2 11h3M5 3.5h3a4.5 4.5 0 0 1 0 9H5zM12.5 8H14"/>',
  export: '<path d="M3 5v8h10V5M8 11V2M5 5l3-3 3 3"/>',
  theme: '<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5v11"/><path d="M8 5.5h2.5M8 8h2.5M8 10.5h2.5"/>',
  slide: '<rect x="2" y="3" width="12" height="8"/><path d="M8 11v3M5.5 14h5"/>',
  "node-levels": '<path d="M2 11h3V5h3v6h3V5h3"/>',
  frames: '<rect x="2" y="3" width="9" height="10"/><path d="M5 6h3M5 9h3M12 5h2v9H5v-1"/>',
  backdrop: '<rect x="2" y="3" width="12" height="10"/><circle cx="6" cy="7" r="1"/><path d="M2 12l4-3 3 2 2-2 3 3"/>',
  warnings: '<path d="M8 2.5l6 11H2z"/><path d="M8 6.8v3M8 11.8h.01"/>',
  "timing-controls": '<path d="M2 11h2V5h3v6h3V5h2"/><path d="M2 14h12"/>',
};

/**
 * BUG1: the panes a module opens when it comes into view, from its saved list. Only panes the module lists count, and document panes
 * (group) open one at a time (the last saved wins), the same rule togglePane keeps. A browser's own accordion would otherwise close
 * the earlier one without telling the saved list, so going back and forth showed a pane the rail said was shut.
 */
export function openFor(saved, panes) {
  const listed = new Map(panes.map((p) => [p.key, p]));
  const keys = [...new Set(saved ?? [])].filter((k) => listed.has(k));
  const lastGroup = [...keys].reverse().find((k) => listed.get(k).group);
  return keys.filter((k) => !listed.get(k).group || k === lastGroup);
}
