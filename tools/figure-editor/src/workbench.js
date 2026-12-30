// BUG13: the Circuits / Systems switch. A small two-button group at the start of the tab bar; it shows one workbench's tabs and
// hides the other's (domains.js WORKBENCHES). Nothing else changes: one page, one set of saved work. The workbench follows
// the tab in view, so a saved layout, ?view=, Alt+PageDown, an opened project or a layout preset that lands on a Systems tab
// switches to Systems by itself.
import { tabsOf, WORKBENCHES, workbenchOf } from "./domains.js";
import { W } from "./strings.js";

const NAMES = { circuits: W.circuits, systems: W.systems };

/** The tab buttons of the bar that are on screen (the other workbench's are hidden). */
export const visibleTabs = (list) => [...list.querySelectorAll("[data-tab]")].filter((t) => !t.hidden);

/** Mount the Circuits / Systems switch at the start of the tab bar. */
export function workbenchSwitch(element, tool, life) {
  const bar = element.querySelector(".fe-tabbar"), list = element.querySelector(".fe-tabs");
  if (!bar || !list) return null;
  const group = document.createElement("div");
  group.className = "fe-wb";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", W.switchLabel);
  for (const [key, name] of Object.entries(NAMES)) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "fe-wb-btn"; b.dataset.wb = key; b.textContent = name;
    group.append(b);
  }
  bar.prepend(group);
  const all = () => [...list.querySelectorAll("[data-tab]")];
  const selected = () => list.querySelector('[aria-selected="true"]')?.dataset.tab;
  const last = {};   // the tab last in view in each workbench
  let current = null;
  function show(wb) {
    if (!WORKBENCHES[wb]) throw new Error(`workbenchSwitch: unknown workbench "${wb}"`);   // WBFIX: loud
    current = wb;
    for (const t of all()) t.hidden = !WORKBENCHES[wb].includes(t.dataset.tab);
    for (const b of group.querySelectorAll("[data-wb]")) b.setAttribute("aria-pressed", String(b.dataset.wb === wb));
    element.dataset.workbench = wb;
  }
  /** Switch to a workbench: show its tabs and open the tab last used there (the first one the first time). */
  function choose(wb) {
    if (wb === current) return;
    show(wb);
    if (!WORKBENCHES[wb].includes(selected())) tool.command(`view${last[wb] ?? tabsOf(wb, all().map((t) => t.dataset.tab))[0]}`);
  }
  const follow = () => {
    const now = selected();
    if (!now) return;
    if (current && WORKBENCHES[current].includes(now)) { last[current] = now; return; }   // a tab both sets list stays where it is
    last[workbenchOf(now)] = now;
    show(workbenchOf(now));
  };
  group.addEventListener("click", (e) => { const b = e.target.closest("[data-wb]"); if (b) choose(b.dataset.wb); });
  life.observe(new MutationObserver(follow), list, { subtree: true, attributeFilter: ["aria-selected"] });
  show(workbenchOf(selected() ?? "figure"));
  follow();
  return { choose, show, current: () => current };
}

