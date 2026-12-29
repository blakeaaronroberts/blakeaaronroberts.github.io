// SHELL2.14: a module tool in a host's tab (the Workbench). The host's rail lists the module's side panes, and its one Export
// and Keys buttons speak to the module in view. The host never copies a module's logic.
//
//   dockPanes(leftEl, view, panes, { adopt, borrow })   put a tool's panes in the host's flyout under `view`; returns the host's panes
//     borrow   the tool drew its own shell (.fe-pane in its element): its contents move to a pane of the host's, its own stays
//              empty (so its open state is not the host's). Without it the pane element itself moves (the Simulator, dock: "host").
//     adopt    called for each new pane, so the rail follows its open state
//   showPanes(root, view)                               show the panes that list `view` (or one of an array of views), hide the others (not a tool's own, inside .fe-modsec)
//   forward(element, cmd)                               press the module's own button for `cmd`; false if it has none
import { paneKey } from "../../shared/src/editor/shell/rail.js";

export function dockPanes(leftEl, view, panes, { adopt = () => {}, borrow = false } = {}) {
  const doc = leftEl.ownerDocument;
  const warnings = [...leftEl.children].find((el) => el.classList.contains("fe-warnings"));
  const docked = panes.map((pane) => {
    let el = pane;
    if (borrow) {
      const summary = [...pane.children].find((c) => c.tagName.toLowerCase() === "summary");
      // STAB2: a pane with no heading (the tool's own Selection) takes the name of its labelled section, so its rail button has one
      const title = summary?.textContent.trim() || pane.dataset?.title || pane.querySelector("[aria-label]")?.getAttribute("aria-label") || "";
      el = doc.createElement("details");
      el.className = "fe-pane fe-mod-pane";
      el.dataset.pane = paneKey(title);
      el.dataset.title = title;
      const head = doc.createElement("summary");
      head.className = "label-mono";
      head.textContent = title;
      el.append(head);
      for (const child of [...pane.children].filter((c) => c !== summary)) { child.remove(); el.append(child); }
    }
    el.dataset.views = view;
    leftEl.append(el);
    adopt(el);
    return el;
  });
  if (warnings) { warnings.remove(); leftEl.append(warnings); }
  return docked;
}

export function showPanes(root, view) {
  const views = [view].flat();
  for (const p of root.querySelectorAll("[data-views]")) if (!p.closest(".fe-modsec")) p.hidden = !p.dataset.views.split(" ").some((v) => views.includes(v));
}

export function forward(element, cmd) {
  const button = element?.querySelector(`[data-cmd="${cmd}"]`);
  if (!button || button.disabled) return false;
  button.click();
  return true;
}
