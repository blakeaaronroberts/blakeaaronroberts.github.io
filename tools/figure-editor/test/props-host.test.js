// SHELL5 step 7: the Workbench host. One properties slot for all tabs; a tab that lists no properties pane takes no room for it,
// and coming back shows the same pane again. DOM stand-in only.
import { shell } from "../src/index.js";
import { createShell } from "../../shared/src/editor/shell/index.js";
import { normalizeRail } from "../../shared/src/editor/shell/rail.js";
import { element, fakeEnv } from "../../shared/test/shell-dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
globalThis.MutationObserver ??= class { constructor(f) { this.f = f; } observe() {} disconnect() {} };
globalThis.ResizeObserver ??= class { constructor(f) { this.f = f; } observe() {} disconnect() {} };
globalThis.requestAnimationFrame ??= (f) => f();

Deno.test("SHELL5 host: tab swap keeps one props pane in the host's right slot", () => {
  const env = fakeEnv(), root = element("div", env.doc);
  root.innerHTML = shell(new Proxy({}, { get: () => "" })) + '<div class="fe-help"></div>';
  const props = { title: "Selection", cls: "fe-pane fe-selection-pane", views: ["figure"], html: '<section class="fe-props"></section>' };
  const sh = createShell(root, { label: "Workbench", groups: [], panes: [], props, sections: [], status: { cells: [], keys: [] } }, { host: true, win: env.win, doc: env.doc });
  sh.el.style.setProperty = (k, v) => { sh.el.style[k] = v; };
  let view = "figure";
  const rail = normalizeRail(undefined, { slide: true });
  const ctl = sh.mountPanes({ rail, getView: () => view, sheet: true, save: () => {}, selectionPane: root.querySelector(".fe-selection-pane") });
  ctl.railShow();
  ctl.props.toggle(true);
  const pane = root.querySelector(".fe-right");
  assert(sh.el.dataset.props === "open", "open on the figure tab");
  view = "function"; ctl.railShow();
  assert(sh.el.dataset.props === "closed", "no room taken on another tab");
  assert(rail.float.props.open === true, "the saved state is the reader's, not the tab's");
  view = "figure"; ctl.railShow();
  assert(sh.el.dataset.props === "open", "back");
  assert(root.querySelectorAll(".fe-right").length === 1 && root.querySelector(".fe-right") === pane, "one pane, the same one");
  assert(root.querySelectorAll('[data-resize="right"]').length === 1, "one grip");
});
