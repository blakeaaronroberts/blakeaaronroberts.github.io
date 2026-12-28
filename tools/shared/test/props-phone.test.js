// SHELL5 step 6: the properties pane on a phone. A tool with no sheet: rail or strip button opens a bottom overlay, Escape or the button closes it.
// A host with a sheet (the Workbench): the pane is a second tab in the sheet. DOM stand-in and CSS text only.
import { createShell } from "../src/editor/shell/index.js";
import { mountPanes } from "../src/editor/shell/panes.js";
import { normalizeRail } from "../src/editor/shell/rail.js";
import { fakeEnv, element } from "./shell-dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
globalThis.MutationObserver ??= class { constructor(f) { this.f = f; } observe() {} disconnect() {} };
globalThis.ResizeObserver ??= class { constructor(f) { this.f = f; } observe() {} disconnect() {} };
globalThis.requestAnimationFrame ??= (f) => f();

const PANES = [{ title: "Elements", cls: "fe-palette fe-pane", views: ["figure"], html: `<div></div>` }];
const PROPS = { title: "Selection", cls: "fe-pane fe-selection-pane", views: ["figure"], html: `<section class="fe-props"><button>b</button></section>` };
function mount({ sheet, width = 400, view = () => "figure" }) {
  const env = fakeEnv(), root = element("div", env.doc);
  const shell = createShell(root, { label: "T", groups: [], panes: PANES, props: PROPS, sections: [{ name: "figure", html: "" }], status: { cells: [] } }, { win: env.win, doc: env.doc });
  shell.el.style.setProperty = (k, v) => { shell.el.style[k] = v; };
  shell.el.clientWidth = width;
  const rail = normalizeRail(undefined, { slide: true });
  const ctl = mountPanes({ root, editor: shell.el, leftEl: shell.left, rail, getView: view, sheet, life: shell.life, win: env.win, doc: env.doc, save: () => {}, selectionPane: root.querySelector(".fe-selection-pane") });
  ctl.railShow();
  return { env, root, shell, rail, ctl };
}

Deno.test("SHELL5 phone, no sheet: the strip has a Selection button that opens and closes the pane", () => {
  const { root, shell, ctl } = mount({ sheet: false });
  const b = root.querySelector(".fe-strip-props");
  assert(b && !b.hidden, "strip button shown");
  eq(b.getAttribute("aria-label"), "Selection");
  b.fire("click", { detail: 1 });
  assert(ctl.props.isOpen(), "open");
  eq(shell.el.dataset.props, "open"); eq(shell.el.dataset.float, "sheet"); eq(b.getAttribute("aria-pressed"), "true");
  b.fire("click", { detail: 1 });
  assert(!ctl.props.isOpen(), "closed");
  eq(b.getAttribute("aria-pressed"), "false");
});
Deno.test("SHELL5 phone, no sheet: opens with the rail slid up; Escape closes and returns to the strip button", () => {
  const { env, root, shell, ctl, rail } = mount({ sheet: false });
  rail.float.slide = false;
  const b = root.querySelector(".fe-strip-props");
  b.fire("click", { detail: 0 });
  eq(shell.el.dataset.props, "open");
  assert(shell.right.contains(env.doc.activeElement), "keyboard open puts focus in the pane");
  env.doc.activeElement.fire("keydown", { key: "Escape" });
  assert(!ctl.props.isOpen(), "closed");
  assert(env.doc.activeElement === b, "focus back on the strip button");
});
Deno.test("SHELL5 phone: a module that lists no properties pane hides it and the button", () => {
  let v = "figure";
  const { root, shell, ctl } = mount({ sheet: false, view: () => v });
  ctl.props.toggle(true); v = "other"; ctl.railShow();
  eq(shell.el.dataset.props, "closed");
  assert(root.querySelector(".fe-strip-props").hidden, "button hidden");
});
Deno.test("SHELL5 phone, sheet host: the sheet has two tabs and no strip button", () => {
  const { root, shell } = mount({ sheet: true });
  assert(shell.el.hasAttribute("data-sheet"), "sheet mode");
  assert(root.querySelector(".fe-strip-props").hidden, "no strip button");
  const bar = root.querySelector(".fe-sheet-tabs");
  assert(bar && !bar.hidden, "tab bar");
  const [a, b] = bar.querySelectorAll("[data-sheet-tab]");
  eq([a.textContent, b.textContent], ["Tools", "Selection"]);
  eq(shell.el.dataset.sheetTab, "controls");
  assert(shell.left.contains(bar), "bar heads the controls");
  b.fire("click");
  eq(shell.el.dataset.sheetTab, "selection"); eq(b.getAttribute("aria-selected"), "true"); eq(a.getAttribute("aria-selected"), "false");
  assert(shell.right.contains(bar), "bar heads the selection");
  a.fire("click");
  assert(shell.left.contains(bar), "back");
});
Deno.test("SHELL5 phone, sheet host: Escape in the pane is left to the host's sheet; widening resets the tab", () => {
  const { root, shell, ctl } = mount({ sheet: true });
  ctl.props.toggle(true);
  root.querySelector('[data-sheet-tab="selection"]').fire("click");
  const e = shell.right.fire("keydown", { key: "Escape" });
  assert(!e.stopped && ctl.props.isOpen(), "not taken");
  shell.el.clientWidth = 1280; ctl.railSync();
  eq(shell.el.dataset.sheetTab, "controls");
  assert(root.querySelector(".fe-sheet-tabs").hidden, "no tabs on a wide page");
});

const css = await Deno.readTextFile(new URL("../editor-shell.css", import.meta.url));
const rule = (sel) => css.split("\n").find((l) => l.startsWith(sel)) ?? "";
Deno.test("SHELL5 phone css: bottom overlay, full width, 45% high, above the strip, no grip", () => {
  const r = rule('.fe:not([data-sheet])[data-rail][data-float="sheet"][data-props="open"] .fe-right[data-open]');
  for (const d of ["position: absolute", "grid-area: auto", "left: 0", "right: 0", "height: 45%"]) assert(r.includes(d), d);
  assert(css.includes('[data-float="sheet"] .fe-resizer[data-resize="right"] { display: none; }'), "no grip");
});
Deno.test("SHELL5 phone css: the sheet shows one tab at a time", () => {
  assert(css.includes(".fe[data-sheet] .fe-right, .fe .fe-sheet-tabs { display: none; }"), "hidden until the sheet opens");
  assert(rule('.fe[data-sheet].fe-more-open[data-sheet-tab="selection"] > .fe-left').includes("display: none"));
  assert(rule('.fe[data-sheet].fe-more-open[data-sheet-tab="selection"] > .fe-right').includes("display: block"));
});
