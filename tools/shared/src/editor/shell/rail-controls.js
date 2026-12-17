// SHELL3: Undo, Redo and Open, one shared control at the top of the rail below the tabs, on every tool and the Workbench.
// The shell draws it and keeps it; a tool no longer puts these three in its toolbar.
//
//   RAIL_CONTROLS                  [id, name, icon] for each button; the ids are the tool's own commands (data-cmd)
//   railControlsHtml()             the control's html: disabled buttons, enabled only when the tool has the command
//   bindRailControls(el, tool, life?)   el: the control's element. `tool` is the tool-interface: { undo?, redo?, open?, canUndo?, canRedo? }
//                                  (functions, or getters returning them). A click runs tool[id] when it exists; otherwise it is left
//                                  to the tool's own [data-cmd] handler, which hears it as it bubbles. Returns { sync() }.
//   sync() sets each button's `disabled`: a command the tool lacks is disabled; undo and redo follow canUndo and canRedo when given.
import { ICONS } from "../../icons.js";
import { BUTTON, esc } from "./html.js";

export const RAIL_CONTROLS = [["undo", "Undo", "undo"], ["redo", "Redo", "redo"], ["open", "Open", "open"]];
export const RAIL_CMD_IDS = RAIL_CONTROLS.map(([id]) => id);

export const railControlsHtml = () => `<div class="fe-rail-ctl" role="group" aria-label="Undo, redo and open">${RAIL_CONTROLS.map(([id, name, icon]) =>
  `<button type="button" class="${BUTTON} fe-rail-cmd" data-cmd="${id}" data-tip="${esc(name)}" aria-label="${esc(name)}" disabled><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${ICONS[icon]}</svg></button>`).join("")}</div>`;

/**
 * BUG38: which history the rail's Undo and Redo show. They follow the history the click is routed to: `routed` is the active tab's own
 * history ({ canUndo, canRedo } as booleans) when that tab has one apart from the document's, or null; `own` is the document's history.
 */
export const railHistoryState = (routed, own) => { const h = routed ?? own ?? {}; return { canUndo: !!h.canUndo, canRedo: !!h.canRedo }; };

export function bindRailControls(el, tool = {}, life) {
  const t = () => (typeof tool === "function" ? tool() : tool) ?? {};
  const button = (id) => el.querySelector(`[data-cmd="${id}"]`);
  const sync = () => {
    const x = t();
    for (const id of RAIL_CMD_IDS) {
      const b = button(id);
      if (!b) continue;
      const has = typeof x[id] === "function";
      const can = id === "undo" ? x.canUndo : id === "redo" ? x.canRedo : undefined;
      b.disabled = !(has && (can === undefined || !!(typeof can === "function" ? can() : can)));
    }
  };
  const onClick = (e) => {
    const b = e.target?.closest?.("[data-cmd]");
    if (!b || b.disabled) return;
    const run = t()[b.dataset.cmd];
    if (typeof run === "function") { e.stopPropagation(); run(); sync(); }
  };
  el.addEventListener("click", onClick);
  life?.add?.(() => el.removeEventListener("click", onClick));
  sync();
  return { sync };
}
