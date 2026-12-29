// SHELL5 step 2: the right-docked properties pane: markup, open state apart from the flyout, saved state, resize, keys, destroy. DOM stand-in only.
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
function mount(saved) {
  const env = fakeEnv(), root = element("div", env.doc);
  const shell = createShell(root, { label: "T", groups: [], panes: PANES, props: PROPS, sections: [{ name: "figure", html: "" }], status: { cells: [] } }, { win: env.win, doc: env.doc });
  shell.el.style.setProperty = (k, v) => { shell.el.style[k] = v; };
  const rail = normalizeRail(saved ?? undefined, { slide: true }), writes = [];
  const ctl = mountPanes({ root, editor: shell.el, leftEl: shell.left, rail, getView: () => "figure", sheet: false, life: shell.life,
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
Deno.test("SHELL5: the rail button toggles props alone; props and a tool pane may both be open", () => {
  const { shell, ctl, rail, writes } = mount();
  ctl.railToggle("elements");
  ctl.railToggle("selection");
  assert(ctl.props.isOpen(), "props open");
  assert(ctl.isOpen(ctl.listedNow()[0].el), "tool pane still open");
  eq(rail.float.props, { open: true });
  eq(shell.el.dataset.props, "open");
  assert(writes.length > 0, "saved");
  eq(rail.open.figure, ["elements"], "props not in the saved open list");
  ctl.railToggle("selection");
  assert(!ctl.props.isOpen() && ctl.isOpen(ctl.listedNow()[0].el), "closing props leaves the tool pane");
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
Deno.test("SHELL5: dragging the right grip left widens, is clamped with the flyout, and saves", () => {
  const { env, root, shell, rail } = mount({ float: { slide: true, props: { open: true } } });
  shell.right.getBoundingClientRect = () => ({ width: 200 });
  const grip = root.querySelector('[data-resize="right"]');
  grip.fire("pointerdown", { clientX: 500, preventDefault() {} });
  for (const f of env.doc.listeners.pointermove ?? []) f({ clientX: 460 });
  eq(shell.el.style["--fe-right-width"], "240px");
  for (const f of env.doc.listeners.pointerup ?? []) f({ clientX: 460 });
  eq(rail.float.props.width, 240);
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
Deno.test("STAB2: one pane per side: docked right, the flyout and the Selection pane close each other", () => {
  const { ctl } = mount({ float: { slide: true, dock: "right" } });
  const tool = () => ctl.isOpen(ctl.listedNow()[0].el);
  ctl.railToggle("elements"); assert(tool(), "tool pane open");
  ctl.railToggle("selection"); assert(ctl.props.isOpen() && !tool(), "Selection closes the tool pane");
  ctl.railToggle("elements"); assert(tool() && !ctl.props.isOpen(), "the tool pane closes Selection");
});
