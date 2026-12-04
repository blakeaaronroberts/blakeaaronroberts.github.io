// WB2.1: the Workbench's modules as tabs, as pure state (no DOM, so Deno tests cover it). One tab is in view; a layout
// preset shows a second module beside it, never more (D1). The shell (index.js) draws the bar and the Schematic Editor's
// setView/setLayout (app.js, through parts.tabs) keep the shares.
//
//   stepTab(keys, current, delta)       the next (1) or previous (-1) module, wrapping round
//   rovingIndex(count, at, key)         the tab to focus for Left, Right, Home, End; null for any other key
//   shownPair(shares, keys, active)     the modules on screen: the active one, then at most one more
//   migrateLayout(saved, keys)          { view, panes } from saved options with any number of open sections

/** The modules, in order: a key (the commands are view<key>, the panel is .fe-sec[data-sec=key]) and its tab's name. */
export const SECTIONS = [["figure", "Schematic Editor"], ["timing", "Timing Diagram"], ["sim", "Simulator"], ["function", "Function"], ["machine", "State machine"], ["sv", "SystemVerilog"], ["slide", "Slide"]];

/** The keys that change module from anywhere in the Workbench, as the Keys list writes them. */
export const NEXT_KEY = "Alt+PageDown", PREVIOUS_KEY = "Alt+PageUp";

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
  if (key === "ArrowLeft") return (at - 1 + count) % count;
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

/**
 * Saved options to { view, panes }. Before WB2.1 the stack's resizers could leave any number of sections open at any sizes,
 * and the view could be closed. Now: the saved view (or the largest open section) is in view; when it was open, the largest
 * other open section stays beside it at their saved proportion; everything else closes. Panes sum to 100.
 */
export function migrateLayout(saved, keys) {
  const panes = saved?.workspacePanes && typeof saved.workspacePanes === "object" ? saved.workspacePanes : {};
  const largest = keys.filter((k) => share(panes, k) > 0).sort((a, b) => share(panes, b) - share(panes, a))[0];
  const view = keys.includes(saved?.view) ? saved.view : largest ?? keys[0];
  const pair = share(panes, view) > 0 ? shownPair(panes, keys, view) : [view];
  if (pair.length === 1) return { view, panes: Object.fromEntries(keys.map((k) => [k, k === view ? 100 : 0])) };
  const [a, b] = pair, sum = share(panes, a) + share(panes, b);
  return { view, panes: Object.fromEntries(keys.map((k) => [k, k === a ? share(panes, a) * 100 / sum : k === b ? share(panes, b) * 100 / sum : 0])) };
}
