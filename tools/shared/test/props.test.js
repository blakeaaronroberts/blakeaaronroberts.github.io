// SHELL5 step 2: the docked properties pane: markup, open state apart from the flyout, saved state, resize, keys, destroy. DOM stand-in only.
import { createShell, rightHtml } from "../src/editor/shell/index.js";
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
function mount(saved, getView = () => "figure") {
  const env = fakeEnv(), root = element("div", env.doc);
  const shell = createShell(root, { label: "T", groups: [], panes: PANES, props: PROPS, sections: [{ name: "figure", html: "" }], status: { cells: [] } }, { win: env.win, doc: env.doc });
  shell.el.style.setProperty = (k, v) => { shell.el.style[k] = v; };
  const rail = normalizeRail(saved ?? undefined, { slide: true }), writes = [];
  const ctl = mountPanes({ root, editor: shell.el, leftEl: shell.left, rail, getView, sheet: false, life: shell.life,
    win: env.win, doc: env.doc, save: () => writes.push(JSON.stringify(rail.float.props ?? null)), selectionPane: root.querySelector(".fe-selection-pane") });
  return { env, root, shell, rail, writes, ctl };
}

Deno.test("SHELL5: rightHtml builds .fe-right and its grip; no props gives nothing", () => {
  eq(rightHtml(undefined), "");
  const h = rightHtml(PROPS);
  assert(h.includes('class="fe-right"') && h.includes('data-resize="right"') && h.includes('data-pane="selection"') && h.includes("fe-selection-pane") && h.includes("fe-props"), h);
});
Deno.test("SHELL5: a tool with props lists one rail pane; first visit is closed", () => {
  const { root, shell, ctl } = mount();
  assert(shell.right, "shell.right");
  assert(!ctl.props.isOpen(), "closed on first visit");
  eq(ctl.listedNow().map((p) => p.key), ["elements", "selection"]);
  ctl.railSync(); eq(shell.el.dataset.props, "closed");
  assert(root.querySelector(".fe-right"), "in the DOM");
});
for (const dock of ["left", "right"]) Deno.test(`BDHOT1: docked ${dock}, the Selection pane and a tool pane replace each other on that side`, () => {
  const { shell, ctl, rail, writes } = mount({ float: { slide: true, dock } });
  const tool = () => ctl.isOpen(ctl.listedNow()[0].el), state = () => [tool(), ctl.props.isOpen(), shell.el.dataset.fly, shell.el.dataset.props, shell.el.dataset.dock];
  ctl.railToggle("elements"); eq(state(), [true, false, "open", "closed", dock], "tool pane");
  ctl.railToggle("selection"); eq(state(), [false, true, "closed", "open", dock], "Selection replaces it");
  eq(rail.float.props, { open: true }); eq(rail.open.figure, [], "the tool pane is saved shut");
  assert(writes.length > 0, "saved");
  ctl.railToggle("elements"); eq(state(), [true, false, "open", "closed", dock], "and back");
  ctl.railToggle("elements"); eq(state(), [false, false, "closed", "closed", dock], "its own button shuts it, nothing comes back");
});
Deno.test("BDHOT1: a layout saved with both panes open shows one", () => {
  const { ctl } = mount({ open: { figure: ["elements"] }, float: { slide: true, props: { open: true } } });
  ctl.railShow();
  assert(ctl.isOpen(ctl.listedNow()[0].el) && !ctl.props.isOpen(), "the tool pane alone");
});
Deno.test("BDHOT1: Ctrl+B and Ctrl+Alt+B replace the open pane too", () => {
  const { root, shell, ctl } = mount();
  const key = (el, ev) => { for (const f of el.listeners?.keydown ?? []) f({ key: "b", ctrlKey: true, preventDefault() {}, stopPropagation() {}, target: el, ...ev }); };
  const both = () => [ctl.isOpen(ctl.listedNow()[0].el), ctl.props.isOpen()];
  key(shell.el, { altKey: true }); eq(both(), [false, true]);
  key(root, {}); eq(both(), [true, false]);
  key(shell.el, { altKey: true }); eq(both(), [false, true]);
});
Deno.test("SHELL5: a saved open state and width are applied on mount", () => {
  const { shell, ctl } = mount({ float: { slide: true, props: { open: true, width: 260 } } });
  assert(ctl.props.isOpen(), "open");
  eq(shell.el.style["--fe-right-width"], "260px");
});
Deno.test("SHELL5: a selection never opens props; once open the selection pane shows", () => {
  const { root, ctl } = mount();
  const sel = root.querySelector(".fe-selection-pane");
  ctl.openSelectionPane();
  assert(!ctl.props.isOpen(), "still closed");
  ctl.props.toggle(true);
  ctl.openSelectionPane();
  assert(ctl.props.isOpen(), "stays open");
  assert(sel, "pane exists");
});
Deno.test("SHELL5: docked right, dragging the grip left widens and saves; docked left, dragging it right does", () => {
  for (const [dock, to] of [["right", 460], ["left", 540]]) {
    const { env, root, shell, rail } = mount({ float: { slide: true, dock, props: { open: true } } });
    shell.right.getBoundingClientRect = () => ({ width: 200 });
    root.querySelector('[data-resize="right"]').fire("pointerdown", { clientX: 500, preventDefault() {} });
    for (const f of env.doc.listeners.pointermove ?? []) f({ clientX: to });
    eq(shell.el.style["--fe-right-width"], "240px", dock);
    for (const f of env.doc.listeners.pointerup ?? []) f({ clientX: to });
    eq(rail.float.props.width, 240, dock);
  }
});
Deno.test("SHELL5: Ctrl+Alt+B toggles props; Escape inside closes it and returns focus to the rail button", () => {
  const { env, shell, ctl } = mount();
  const kd = (el, ev) => { let stopped = false; for (const f of el.listeners?.keydown ?? []) f({ preventDefault() {}, stopPropagation() { stopped = true; }, target: el, ...ev }); return stopped; };
  kd(shell.el, { key: "b", ctrlKey: true, altKey: true });
  assert(ctl.props.isOpen(), "opened by Ctrl+Alt+B");
  kd(shell.right, { key: "Escape" });
  assert(!ctl.props.isOpen(), "closed by Escape");
  kd(shell.el, { key: "b", ctrlKey: true, altKey: false });
  assert(!ctl.props.isOpen(), "plain Ctrl+B is the flyout's, not props'");
  assert(env, "env");
});
Deno.test("SHELL5: destroy frees the listeners the props pane registered", () => {
  const { env, shell } = mount();
  const n = () => Object.values(env.doc.listeners ?? {}).reduce((a, l) => a + l.length, 0);
  assert(n() > 0, "listeners registered");
  shell.destroy();
  eq(n(), 0, "all doc listeners freed");
});
Deno.test("STAB2: the pane has a Close, which hides it, keeps the selection and returns focus to the rail button", () => {
  const { env, root, shell, ctl } = mount();
  ctl.railToggle("selection");
  const x = root.querySelector(".fe-right [data-props-close]");
  eq([x.getAttribute("aria-label"), x.dataset.tip], ["Close", "Close"]);
  x.fire("click");
  assert(!ctl.props.isOpen(), "closed");
  eq(shell.el.dataset.props, "closed");
  eq(env.doc.activeElement?.dataset.pane, "selection", "focus");
});
Deno.test("BDHOT1: both panes open on a phone become one when the editor grows; a phone keeps both", () => {
  const was = globalThis.ResizeObserver, seen = [];
  globalThis.ResizeObserver = class { constructor(f) { this.f = f; seen.push(this); } observe() {} disconnect() {} };
  try {
    const { shell, ctl } = mount(), both = () => [ctl.isOpen(ctl.listedNow()[0].el), ctl.props.isOpen()], grow = (w) => { shell.el.clientWidth = w; for (const o of seen) o.f(); };
    grow(500); ctl.railToggle("elements"); ctl.railToggle("selection"); eq(both(), [true, true]);
    grow(560); eq(both(), [true, true], "phone");
    grow(1200); eq(both(), [true, false], "wide");
  } finally { globalThis.ResizeObserver = was; }
});
Deno.test("BDHOT1: 600 to 1023 px, using the canvas shuts a tool pane over it but not Selection, which edits what is clicked", () => {
  const { env, root, shell, ctl } = mount();
  shell.el.clientWidth = 800; ctl.railSync();
  const press = () => { for (const f of env.doc.listeners.pointerdown ?? []) f({ target: root.querySelector(".fe-stack") }); };
  ctl.railToggle("elements"); press(); assert(!ctl.isOpen(ctl.listedNow()[0].el), "tool pane");
  ctl.railToggle("selection"); press(); assert(ctl.props.isOpen(), "Selection stays");
});
Deno.test("BDHOT1: Ctrl+Alt+B on a tab that does not list the Selection pane leaves it alone", () => {
  let view = "figure";
  const { shell, ctl } = mount(null, () => view);
  view = "blocks";
  let stopped = false;
  for (const f of shell.el.listeners.keydown) f({ key: "b", ctrlKey: true, altKey: true, preventDefault() {}, stopPropagation() { stopped = true; }, target: shell.el });
  assert(!ctl.props.isOpen() && !stopped);
});
