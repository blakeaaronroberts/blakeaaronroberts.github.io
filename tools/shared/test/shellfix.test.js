// SHELLFIX: the side pane resizes by its edge (DOCK, resizer), the tool sidebar docks left by default and a saved side wins, a saved pane
// list for any view survives a reload (UXREV3 1), Ctrl+B leaves text fields' own keys alone (UXREV3 4), and a keyboard open focuses a
// visible control (UXREV3 6). DOM stand-in only (shell-dom.js), no browser.
import { createShell } from "../src/editor/shell/index.js";
import { mountPanes } from "../src/editor/shell/panes.js";
import { normalizeRail, flyoutLayout, loadLayout } from "../src/editor/shell/rail.js";
import { DEFAULT_DOCK, DOCK_MIN_W, normalizeFloat, resizedWidth } from "../src/editor/shell/float.js";
import { fakeEnv, element } from "./shell-dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

globalThis.MutationObserver ??= class { constructor(f) { this.f = f; } observe() {} disconnect() {} };
globalThis.ResizeObserver ??= class { constructor(f) { this.f = f; } observe() {} disconnect() {} };
globalThis.requestAnimationFrame ??= (f) => f();

// ---- pure state ----

Deno.test("SHELLFIX 1: a saved pane for a view the rail list lacks (fsm, spice, waveforms, interface, document) survives a reload", () => {
  const r = normalizeRail({ open: { fsm: ["states"], spice: ["netlist"], waveforms: ["traces"], interface: ["ports"], document: ["doc"] } });
  eq(r.open.fsm, ["states"], "fsm");
  eq(r.open.spice, ["netlist"], "spice");
  eq(r.open.waveforms, ["traces"], "waveforms");
  eq(r.open.interface, ["ports"], "interface");
  eq(r.open.document, ["doc"], "document");
  eq(r.open.figure, [], "a listed view with nothing saved still gets its default");
});

Deno.test("SHELLFIX 1b: a saved legacy rail key `machine` maps to the `fsm` view, not dropped", () => {
  const r = normalizeRail({ open: { machine: ["states"] } });
  eq(r.open.fsm, ["states"], "machine is read as fsm");
  eq(r.open.machine, undefined, "the legacy key is not kept");
});

Deno.test("SHELLFIX 2: the tool sidebar docks left by default; a saved side wins; a tool may set its own default side", () => {
  eq(DEFAULT_DOCK, "left", "shell default");
  eq(normalizeFloat(undefined).dock, "left");
  eq(normalizeRail(undefined).dock, "left");
  eq(normalizeRail(undefined).float.dock, "left");
  eq(flyoutLayout({ width: 1200, keep: true, dock: undefined, panes: 2, open: 1 }).dock, "left", "layout with no dock");
  eq(normalizeFloat({ dock: "right" }).dock, "right", "saved right wins over the default");
  eq(normalizeFloat({ dock: "left" }, { dock: "right" }).dock, "left", "saved left wins over a tool's right");
  eq(normalizeFloat(undefined, { dock: "right" }).dock, "right", "a tool's explicit side is its default");
  eq(normalizeFloat({ dock: "middle" }, { dock: "right" }).dock, "right", "unknown saved side falls to the tool's default");
  eq(loadLayout(null, undefined, {}).dock, "left", "no saved layout");
  eq(loadLayout('{"dock":"right"}', undefined, {}).dock, "right", "saved layout text wins");
});

Deno.test("SHELLFIX resize: the docked pane follows its edge drag, clamped to DOCK_MIN_W and 70% of the editor", () => {
  eq(DOCK_MIN_W, 120);
  eq(resizedWidth(160, 40, "left", 1000), 200, "left dock: drag right widens");
  eq(resizedWidth(160, -40, "right", 1000), 200, "right dock: drag left widens");
  eq(resizedWidth(160, -40, "left", 1000), 120, "clamped to the minimum");
  eq(resizedWidth(160, 900, "left", 1000), 700, "clamped to 70% of the editor");
  eq(resizedWidth(160, -900, "left", 300), 120, "a narrow editor never goes under the minimum");
});

Deno.test("SHELLFIX resize: a saved pane width is kept in the layout; junk is dropped", () => {
  eq(normalizeFloat({ slide: true, dock: "left", width: 240 }), { slide: true, dock: "left", width: 240 });
  eq(normalizeFloat({ slide: true, dock: "left", width: 5 }), { slide: true, dock: "left" }, "under the minimum");
  eq(normalizeFloat({ slide: true, dock: "left", width: "wide" }), { slide: true, dock: "left" }, "not a number");
});

// ---- the mounted shell (DOM stand-in) ----

const PANES = [
  { title: "Elements", cls: "fe-palette fe-pane", views: ["figure"], html: `<div class="fe-cats"></div>` },
  { title: "Selection", cls: "fe-pane fe-selection-pane", views: ["figure"], html: `<section class="fe-props"></section>` },
  { title: "Inputs", cls: "fe-pane fe-inputs", views: ["figure"], tag: "div", html: `<div hidden><button>hidden</button></div><input class="fe-value">` },
];
function mount() {
  const env = fakeEnv(), root = element("div", env.doc);
  const spec = { label: "Test", groups: [{ label: "Tool", html: `<button data-cmd="select">Select</button>` }], panes: PANES,
    sections: [{ name: "figure", html: `<svg class="fe-canvas"></svg>` }], status: { cells: [] } };
  const shell = createShell(root, spec, { win: env.win, doc: env.doc });
  shell.el.style.setProperty = (k, v) => { shell.el.style[k] = v; };   // the stand-in has no CSSStyleDeclaration
  const rail = normalizeRail(undefined, { slide: true }), saved = [];
  const ctl = mountPanes({ root, editor: shell.el, leftEl: shell.left, rail, getView: () => "figure", sheet: false, life: shell.life,
    win: env.win, doc: env.doc, save: () => saved.push(JSON.stringify(rail.float)), selectionPane: root.querySelector(".fe-selection-pane") });
  return { env, root, shell, rail, saved, ctl };
}

Deno.test("SHELLFIX resize: dragging the pane's edge grip sets the pane width on the editor and saves it", () => {
  const { env, root, shell, rail, saved } = mount();
  shell.el.dataset.fly = "open";
  shell.left.getBoundingClientRect = () => ({ width: 160 });
  const grip = root.querySelector('[data-resize="left"]');
  assert(grip, "the resizer exists");
  grip.fire("pointerdown", { clientX: 100, preventDefault() {} });
  for (const f of env.doc.listeners.pointermove ?? []) f({ clientX: 140 });
  eq(shell.el.style["--fe-left-width"], "200px", "the width follows the drag");
  for (const f of env.doc.listeners.pointerup ?? []) f({ clientX: 140 });
  eq(rail.float.width, 200, "the new width is kept on the layout");
  assert(saved.length > 0, "the layout is saved");
  for (const f of env.doc.listeners.pointermove ?? []) f({ clientX: 300 });
  eq(shell.el.style["--fe-left-width"], "200px", "no move after the drag ends");
});

Deno.test("SHELLFIX resize: a saved width is applied when the shell mounts", () => {
  const env = fakeEnv(), root = element("div", env.doc);
  const shell = createShell(root, { label: "T", groups: [], panes: PANES, sections: [{ name: "figure", html: "" }], status: { cells: [] } }, { win: env.win, doc: env.doc });
  shell.el.style.setProperty = (k, v) => { shell.el.style[k] = v; };
  const rail = normalizeRail({ float: { slide: true, dock: "left", width: 240 } }, { slide: true });
  mountPanes({ root, editor: shell.el, leftEl: shell.left, rail, getView: () => "figure", sheet: false, life: shell.life, win: env.win, doc: env.doc, save() {} });
  eq(shell.el.style["--fe-left-width"], "240px", "saved width wins");
});

Deno.test("UXREV3 4: Ctrl+B inside a contenteditable field (any value but false) or a select keeps the field's own key", () => {
  const { root, shell } = mount();
  shell.left.insertAdjacentHTML("beforeend", `<div contenteditable="">text</div><select class="fe-sel"></select>`);
  const ce = root.querySelector("[contenteditable]"), sel = root.querySelector("select");
  assert(ce && sel, "the fields exist");
  const before = shell.el.dataset.fly;
  const onCe = root.fire("keydown", { key: "b", ctrlKey: true, target: ce });
  eq(onCe.prevented ?? false, false, "contenteditable='' keeps Ctrl+B");
  const onSel = root.fire("keydown", { key: "b", ctrlKey: true, target: sel });
  eq(onSel.prevented ?? false, false, "select keeps Ctrl+B");
  eq(shell.el.dataset.fly, before, "the flyout does not toggle mid-typing");
});

Deno.test("UXREV3 6: a keyboard open focuses a visible control, not one inside a hidden block", () => {
  const { env, root, ctl } = mount();
  ctl.railSync();   // draws the rail buttons for the module in view
  const btn = root.querySelector('[data-pane="inputs"]');
  assert(btn, "the rail button for the Inputs pane");
  root.querySelector(".fe-rail").fire("click", { target: btn, detail: 0 });
  eq(env.doc.activeElement?.tagName, "input", "focus lands on the visible input");
  assert(ctl, "mounted");
});
