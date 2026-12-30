// WB2.1: the Workbench's modules as tabs, as pure state (no DOM, so Deno tests cover it). One tab is in view; a layout
// preset shows a second module beside it, never more (D1). The shell (index.js) draws the bar and the Schematic Editor's
// setView/setLayout (app.js, through parts.tabs) keep the shares.
//
//   tabKey(key)                       the tab for a key: a retired one (Truth table, K-map, the second lab tab) is Function Lab (BUG11, BUG12)
//   stepTab(keys, current, delta)       the next (1) or previous (-1) module, wrapping round
//   rovingIndex(count, at, key)         the tab to focus for Left, Right, Home, End; null for any other key
//   shownPair(shares, keys, active)     the modules on screen: the active one, then at most one more
//   migrateLayout(saved, keys)          { view, panes, ratio } from saved options with any number of open sections
//   clampRatio(r)                       the divider's share for the first module: 20 to 80
//   orientationFor(width, choice)       "side", "stacked" or "single" for the Workbench's width (WB2.2)
//   dividerKey(key, ratio, orientation) the ratio after an arrow, Home or End on the divider; null for other keys
//   toolbarShows(group, view)           whether a toolbar group shows on a tab (WB2.4): drawing tools only on the Schematic tab
//   ratioOf(panes, first, second)       the first module's share of the pair, clamped

/** The modules, in order: a key (the commands are view<key>, the panel is .fe-sec[data-sec=key]) and its tab's name. */
export const SECTIONS = [["figure", "Schematic Editor"], ["timing", "Timing Diagram"], ["sim", "Simulator"], ["function", "Function Lab"], ["fsm", "State Machine"], ["sv", "SystemVerilog"], ["spice", "SPICE"], ["waveforms", "Waveforms"], ["requirements", "Engineering Requirements"], ["interface", "Interface Definition"], ["blocks", "Block Diagram"], ["document", "Doc Generator"], ["solver", "Solver"], ["numbers", "Number systems"], ["slide", "Slide"]];   // BUG13: Circuits tabs first, then the Systems tabs (domains.js WORKBENCHES); SPICE and Waveforms are placeholders

/** IC1: each tab's 16-unit line drawing (docs/design/icons.md), in currentColor; the tab bar draws it before the name. */
export const TAB_ICONS = {
  figure: '<path d="M5 2v12l8-6z"/><path d="M2 5h3M2 11h3M13 8h1M7 6h2M8 5v2M7 10h2"/>',
  timing: '<circle cx="8" cy="8" r="6"/><path d="M8 4v4l3 2"/>',
  sim: '<path d="M4 2v12l9-6z"/>',
  function: '<path d="M6 2h4M7 2v4l-4 8h10L9 6V2M5 10h6"/>',
  solver: '<path d="M2 4h7M2 8h12M2 12h9"/><path d="M12 2l2 2-2 2"/>',
  numbers: '<path d="M4 3l-1 10M8 3L7 13M2 6h8M2 10h8M12 5v6M14 5v6"/>',
  sv: '<path d="M5 4L1.5 8 5 12M11 4l3.5 4L11 12M9 4L7 12"/>',
  blocks: '<rect x="2" y="5" width="4" height="6"/><rect x="10" y="5" width="4" height="6"/><path d="M6 8h4"/>',
  interface: '<rect x="2" y="3" width="4" height="10"/><rect x="10" y="3" width="4" height="10"/><path d="M6 6h4M9 5l1 1-1 1M10 10H6M7 9l-1 1 1 1"/>',
  fsm: '<circle cx="4" cy="8" r="2"/><circle cx="12" cy="8" r="2"/><path d="M6 8h4M9 7l1 1-1 1"/>',
  slide: '<rect x="2" y="2" width="12" height="8"/><path d="M8 10v3M5 13h6"/>',
  spice: '<path d="M1 8h3l1.5-4 3 8L11 8h4"/>',
  waveforms: '<path d="M2 12V8h4V4h4v4h4v4"/>',
  requirements: '<rect x="3" y="2" width="10" height="12"/><path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3"/>',
  document: '<path d="M4 2h6l3 3v9H4z"/><path d="M10 2v3h3M6 8h5M6 11h5"/>',
};

/** BUG11: tabs that are gone, and the tab that opens for their old saved layouts and links. */
const RETIRED = { truth: "function", kmap: "function", lab: "function", machine: "fsm" };   // BUG12: one Function Lab; BUG16: the State machine tab is the FSM Editor
/** A tab key from an old layout or link, as today's key. */
export const tabKey = (key) => (Object.hasOwn(RETIRED, key) ? RETIRED[key] : key);

/** The keys that change module from anywhere in the Workbench, as the Keys list writes them. */
export const NEXT_KEY = "Alt+PageDown", PREVIOUS_KEY = "Alt+PageUp", SPLIT_KEY = "Ctrl+\\", PANE_KEY = "Ctrl+B";

export const RATIO_MIN = 20, RATIO_MAX = 80, RATIO_STEP = 5;
/** Side by side needs this much width; under SINGLE_BELOW only one module shows. */
export const SIDE_FROM = 1024, SINGLE_BELOW = 600;

/** WB2.4: the toolbar groups that belong to some tabs only (D4); a group not listed here shows on every tab. */
export const TOOLBAR_VIEWS = { tool: ["figure"], edit: ["figure"], clipboard: ["figure"], view: ["figure"], grid: ["figure"], timingviews: ["timing"], blocks: ["blocks"], fsm: ["fsm"] };   // TM4: Diagram and Source, the Timing tab's
/** BDHOT1: `circuitfile` (Open, New, Save of the circuit) gives way on a tab whose tool has its own (modules.js lendToolbar); `blocks` is that tool's. */
export const toolbarShows = (group, view) => (group === "circuitfile" ? view !== "blocks" : !TOOLBAR_VIEWS[group] || TOOLBAR_VIEWS[group].includes(view));

/** The module after (delta 1) or before (delta -1) `current` in `keys`, wrapping round; the first when `current` is not one. */
export function stepTab(keys, current, delta) {
  if (!keys.length) return null;
  const at = keys.indexOf(current);
  if (at < 0) return keys[0];
  return keys[(((at + Math.sign(delta || 1)) % keys.length) + keys.length) % keys.length];
}

/** Roving focus in a tab list (manual activation: these keys move focus only; Enter or Space opens). */
export function rovingIndex(count, at, key) {
  if (count < 1) return null;
  if (key === "ArrowRight") return (at + 1) % count;
  if (key === "ArrowLeft") return at < 0 ? count - 1 : (at - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}

const share = (shares, key) => { const v = Number(shares?.[key]); return Number.isFinite(v) && v > 0 ? v : 0; };

/** The modules on screen for some shares: `active` first, then the other open module with the largest share, if any. */
export function shownPair(shares, keys, active) {
  const first = keys.includes(active) ? active : keys[0];
  const rest = keys.filter((k) => k !== first && share(shares, k) > 0).sort((a, b) => share(shares, b) - share(shares, a) || keys.indexOf(a) - keys.indexOf(b));
  return rest.length ? [first, rest[0]] : [first];
}

/** The divider's share for the first module, kept between RATIO_MIN and RATIO_MAX; the middle for anything that is not a number. */
export function clampRatio(r) {
  const v = typeof r === "number" ? r : Number.NaN;
  return Number.isFinite(v) ? Math.min(RATIO_MAX, Math.max(RATIO_MIN, v)) : 50;
}

/** How a pair is laid out in `width` px: "single" under 600, "side" from 1024 unless `choice` is "stacked", else "stacked". */
export function orientationFor(width, choice) {
  if (width < SINGLE_BELOW) return "single";
  return width >= SIDE_FROM && choice !== "stacked" ? "side" : "stacked";
}

/** The ratio after a key on the divider (Left and Right side by side, Up and Down stacked; Home and End to the ends). */
export function dividerKey(key, ratio, orientation) {
  const [less, more] = orientation === "side" ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
  if (key === "Home") return RATIO_MIN;
  if (key === "End") return RATIO_MAX;
  if (key === less) return clampRatio(ratio - RATIO_STEP);
  if (key === more) return clampRatio(ratio + RATIO_STEP);
  return null;
}

/** The first module's share of the two, from saved shares. */
export function ratioOf(panes, first, second) {
  const a = share(panes, first), b = share(panes, second);
  return a + b > 0 ? clampRatio(a * 100 / (a + b)) : 50;
}

/**
 * Saved options to { view, panes }. Before WB2.1 the stack's resizers could leave any number of sections open at any sizes,
 * and the view could be closed. Now: the saved view (or the largest open section) is in view; when it was open, the largest
 * other open section stays beside it at their saved proportion; everything else closes. Panes sum to 100.
 */
export function migrateLayout(saved, keys) {
  const panes = {};
  if (saved?.workspacePanes && typeof saved.workspacePanes === "object") {
    for (const [k, v] of Object.entries(saved.workspacePanes)) panes[tabKey(k)] = share(panes, tabKey(k)) + (Number(v) || 0);
  }
  const largest = keys.filter((k) => share(panes, k) > 0).sort((a, b) => share(panes, b) - share(panes, a))[0];
  const asked = tabKey(saved?.view);
  const view = keys.includes(asked) ? asked : largest ?? keys[0];
  const pair = share(panes, view) > 0 ? shownPair(panes, keys, view) : [view];
  if (pair.length === 1) return { view, ratio: 50, panes: Object.fromEntries(keys.map((k) => [k, k === view ? 100 : 0])) };
  const [a, b] = pair, sum = share(panes, a) + share(panes, b);
  return { view, ratio: ratioOf(panes, a, b), panes: Object.fromEntries(keys.map((k) => [k, k === a ? share(panes, a) * 100 / sum : k === b ? share(panes, b) * 100 / sum : 0])) };
}
