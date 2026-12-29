// SHELL1.2: createShell on a DOM stand-in (shell-dom.js): toolbar groups, data-driven panes and the rail, data-fit, the Keys panel, destroy.
import { createShell } from "../src/editor/shell/index.js";
import { normalizeRail } from "../src/editor/shell/rail.js";
import { fakeEnv, element } from "./shell-dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

const observed = [];
globalThis.MutationObserver ??= class { constructor(f) { this.f = f; } observe() { observed.push(this); } disconnect() { this.gone = true; } };
globalThis.ResizeObserver ??= class { constructor(f) { this.f = f; } observe() { observed.push(this); } disconnect() { this.gone = true; } };
globalThis.requestAnimationFrame ??= (f) => f();

const PANES = [
  { title: "Elements", cls: "fe-palette fe-pane", views: ["figure"], html: `<div class="fe-cats"></div>` },
  { title: "Selection", cls: "fe-pane fe-selection-pane", views: ["figure"], html: `<section class="fe-props"></section>` },
  { title: "Theme", cls: "fe-pane fe-theme", views: ["figure"], name: "fe-doc", html: "<p>t</p>" },
  { title: "Export", cls: "fe-pane fe-export", views: ["figure"], name: "fe-doc", tip: "Export options", html: "<p>e</p>" },
  { title: "Warnings", cls: "fe-pane fe-warnings", html: "<ul></ul>" },
];
const spec = (extra = {}) => ({
  label: "Test Editor",
  groups: [{ raw: `<div class="fe-name">Name</div>` }, { label: "Tool", html: `<button data-cmd="select">Select</button>` }, { label: "Edit", html: "<button data-cmd=\"rotate\">R</button>" },
    { label: "Frames", role: "navigation", end: true, html: `<button data-cmd="frameprev">p</button>` }, { label: "Help", html: `<button data-cmd="help">Keys</button>` }],
  inputs: `<input type="file" class="fe-file" hidden>`,
  panes: PANES,
  sections: [{ name: "figure", html: `<svg class="fe-canvas"></svg>` }],
  status: { leading: `<button class="fe-tourbtn">Tour</button>`, cells: [{ cls: "fe-sb-match", hidden: true }, { cls: "fe-sb-grid", text: "Grid ½" }, { cls: "fe-sb-zoom", text: "100%" }], keys: [["W", "Wire tool"], ["Ctrl+Z, Ctrl+Y", "Undo, redo"]] },
  ...extra,
});
function mount(extra, view = "figure") {
  const env = fakeEnv(), root = element("div", env.doc);
  const shell = createShell(root, spec(extra), { win: env.win, doc: env.doc });
  const rail = normalizeRail(undefined, { slide: true }), saved = [];
  const ctl = shell.mountPanes({ rail, getView: () => view, sheet: false, save: () => saved.push(JSON.stringify(rail.open)), selectionPane: root.querySelector(".fe-selection-pane") });
  return { env, root, shell, rail, saved, ctl };
}

Deno.test("createShell: the toolbar has the groups in order, the end group pushed right, the inputs last", () => {
  const { root, shell } = mount();
  const bar = shell.toolbar;
  eq(bar.getAttribute("role"), "toolbar"); eq(bar.getAttribute("aria-label"), "Test Editor");
  const groups = bar.querySelectorAll(".fe-group");
  eq(groups.map((g) => g.getAttribute("aria-label")), ["Frames", "Tool", "Edit", "Help", "Open, save and export"]);   // RAIL1: selector first, the file group last
  eq(groups.map((g) => g.getAttribute("role")), ["navigation", "group", "group", "group", "group"]);
  assert(groups[4].className.includes("fe-group-end") && !groups[0].className.includes("fe-group-end"), "end group");
  assert(bar.children[0].dataset.wrench !== undefined, "RAIL1: the wrench is the leftmost control"); assert(bar.children[3].className === "fe-name", "name block after the frame selector");
  assert(bar.children[bar.children.length - 1].className === "fe-file", "inputs last");
  eq(root.querySelector(".fe-stack").getAttribute("aria-label"), "Test Editor");
  assert(root.querySelector('.fe-sec[data-sec="figure"] .fe-canvas'), "the figure section");
});

Deno.test("createShell: status cells and the status line", () => {
  const { root, shell } = mount();
  assert(shell.statusEl.getAttribute("role") === "status", "status line");
  const cells = root.querySelectorAll(".fe-sbar-right span");
  eq(cells.map((c) => c.className), ["fe-sb-match", "fe-sb-grid", "fe-sb-zoom"]);
  assert(cells[0].hidden, "the match cell starts hidden"); eq(cells[2].textContent, "100%");
});

Deno.test("panes: the flyout's panes come from the list, and a new pane needs no shell change", () => {
  const { root, ctl } = mount({ panes: [...PANES, { title: "Transitions", cls: "fe-pane fe-tr", views: ["figure"], html: "<p>x</p>" }, { title: "Other module", cls: "fe-pane", views: ["timing"], html: "" }] });
  const titles = root.querySelectorAll(".fe-left > details").map((d) => d.querySelector("summary").textContent);
  eq(titles, ["Elements", "Selection", "Theme", "Export", "Warnings", "Transitions", "Other module"]);
  eq(root.querySelector(".fe-export summary").getAttribute("data-tip"), "Export options");
  ctl.railSync();
  eq(root.querySelectorAll(".fe-rail [data-pane]").map((b) => b.dataset.pane), ["elements", "selection", "theme", "export", "transitions", "warnings"]);   // the other module's pane is not listed
});

Deno.test("rail: a button opens its pane, one pane at a time (WBFX2), a second click closes", () => {
  const { root, rail, saved, ctl } = mount();
  rail.float.slide = true;   // RAIL1: the wrench has slid the rail down
  ctl.railShow();
  const btn = (k) => root.querySelector(`.fe-rail [data-pane="${k}"]`), open = (k) => root.querySelector(`.fe-${k}`).open;
  eq(root.querySelector(".fe-rail").hidden, false);
  assert(!open("palette") && btn("elements").getAttribute("aria-pressed") === "false", "DOCK2: a first visit has the pane closed, the rail shown");
  btn("elements").fire("click", { detail: 1 });
  assert(open("palette") && btn("elements").getAttribute("aria-pressed") === "true", "elements opens");
  btn("theme").fire("click", { detail: 1 });
  assert(open("theme") && !open("palette") && btn("elements").getAttribute("aria-pressed") === "false", "B opens, A closed and unhighlighted");
  btn("export").fire("click", { detail: 1 });
  assert(!open("theme") && open("export") && btn("theme").getAttribute("aria-pressed") === "false", "one at a time");
  for (const k of ["elements", "selection", "export", "theme", "elements"]) btn(k).fire("click", { detail: 1 });   // rapid switching
  eq(root.querySelectorAll(".fe-rail [data-pane]").filter((b) => b.getAttribute("aria-pressed") === "true").length, 1, "exactly one active"); assert(open("palette"), "the last one");
  btn("export").fire("click", { detail: 1 }); btn("export").fire("click", { detail: 1 });
  assert(!open("export") && btn("export").getAttribute("aria-pressed") === "false", "second click closes");
  eq(rail.open.figure, []); assert(saved.length > 0, "the choice is saved");
  eq(root.querySelector(".fe").dataset.fly, "closed");
});

Deno.test("rail keys: Up and Down move along the rail, Escape closes the flyout, Ctrl+B hides and restores", () => {
  const { env, root, shell, ctl, rail: railOpt } = mount();
  railOpt.float.slide = true;
  ctl.railShow();
  root.querySelector('.fe-rail [data-pane="elements"]').fire("click", { detail: 1 });   // DOCK2: closed by default; a rail icon opens it
  const rail = root.querySelector(".fe-rail"), buttons = rail.querySelectorAll("button");
  buttons[0].focus(); rail.fire("keydown", { key: "ArrowDown", target: buttons[0] });
  assert(env.doc.activeElement === buttons[1], "ArrowDown moves");
  buttons[1].fire("keydown", { key: "ArrowUp" }); assert(env.doc.activeElement === buttons[0], "ArrowUp moves back");
  buttons[0].fire("keydown", { key: "End" }); assert(env.doc.activeElement === buttons[buttons.length - 1], "End");
  assert(root.querySelector(".fe-palette").open && shell.el.dataset.fly === "open", "palette open in the flyout");
  shell.left.fire("keydown", { key: "Escape" });
  assert(!root.querySelector(".fe-palette").open && shell.el.dataset.fly === "closed", "Escape closes");
  root.querySelector(".fe-palette").open = true; ctl.railSync();
  root.fire("keydown", { key: "b", ctrlKey: true });
  assert(!root.querySelector(".fe-palette").open, "Ctrl+B hides");
  root.fire("keydown", { key: "b", ctrlKey: true });
  assert(root.querySelector(".fe-palette").open, "Ctrl+B brings it back");
});

Deno.test("Ctrl+B in a text field is left to the field (UXFIX-A)", () => {
  const { root, ctl } = mount(); ctl.railShow();
  root.querySelector(".fe-palette").open = true; ctl.railSync();
  const field = { closest: (sel) => (/input/.test(sel) ? field : null) };
  const ev = root.fire("keydown", { key: "b", ctrlKey: true, target: field });
  assert(!ev.prevented && root.querySelector(".fe-palette").open, "text field keeps Ctrl+B");
});

Deno.test("data-fit follows the editor's own width, not the window's", () => {
  const { root, shell, ctl, rail: railOpt } = mount(); railOpt.float.slide = true; railOpt.float.dock = "left"; ctl.railShow(); root.querySelector('.fe-rail [data-pane="elements"]').fire("click", { detail: 1 });
  for (const [w, fit] of [[500, "narrow"], [800, "compact"], [1000, "medium"], [1400, "wide"]]) { shell.el.clientWidth = w; ctl.railSync(); eq(shell.el.dataset.fit, fit, `${w}`); }
  shell.el.clientWidth = 1400; ctl.railSync();
  eq(shell.el.dataset.push, "yes"); shell.el.clientWidth = 700; ctl.railSync(); eq(shell.el.dataset.push, "no");
});

Deno.test("Keys panel: opens, closes, toggles, closes on a click on the scrim; the table is the tool's", () => {
  const { root, shell } = mount();
  const dlg = root.querySelector(".fe-help");
  assert(dlg === shell.keys.el && !shell.keys.isOpen(), "starts closed");
  eq(dlg.querySelectorAll("tbody tr").length, 2); eq(dlg.querySelector("td").textContent, "Wire tool");
  assert(dlg.querySelectorAll("tbody tr")[1].querySelectorAll("kbd").length >= 2, "a key combination is drawn as chips");
  shell.keys.open(); assert(shell.keys.isOpen() && dlg.open, "open");
  shell.keys.close(); assert(!dlg.open, "close");
  shell.keys.toggle(); assert(dlg.open, "toggle opens"); shell.keys.toggle(); assert(!dlg.open, "toggle closes");
  shell.keys.open(); dlg.fire("click"); assert(!dlg.open, "scrim click closes");
  shell.keys.open(); dlg.querySelector("h2").fire("click"); assert(dlg.open, "a click inside stays open");
});

Deno.test("destroy gives back every listener the shell put on window and document, once", () => {
  const before = observed.length, { env, shell } = mount(), mine = [...new Set(observed.slice(before))];   // one observer may watch several elements
  assert(mine.length === 3, "three observers (UX1g: the phone strip mirrors the rail control)");
  assert(env.count() >= 2, `registered ${env.count()}`);
  assert(mine.every((o) => !o.gone), "observers watching");
  shell.destroy();
  eq(env.count(), 0); assert(mine.every((o) => o.gone), "observers disconnected");
  shell.destroy();   // safe twice
  eq(env.count(), 0);
});

// RAIL1, BUG53: wrench slide, docked pane, dock side, phone sheet, layout in the saved options. No floating pane.
Deno.test("RAIL1: the wrench slides the rail; the pane docks left or right; layout is saved", () => {
  const { root, shell, rail, saved, ctl } = mount();
  ctl.railShow();
  const wrench = shell.toolbar.children[0], railEl = root.querySelector(".fe-rail");
  eq(wrench.getAttribute("aria-label"), "Workspace");
  assert(!railEl.hidden && shell.el.dataset.slide === "down", "BUG47: rail down at first");
  wrench.fire("click", { detail: 1 });
  assert(railEl.hidden && shell.el.dataset.slide === "up", "wrench slides it up");
  wrench.fire("click", { detail: 1 });
  assert(!railEl.hidden && wrench.getAttribute("aria-pressed") === "true" && wrench.getAttribute("aria-expanded") === "true" && rail.float.slide, "wrench slides it down");
  eq(shell.el.dataset.float, "docked", "BUG53: the pane is docked by default"); eq(shell.el.dataset.dock, "left");
  assert(!shell.left.querySelector('[data-fly="move"], [data-fly="resize"], [data-fly="lock"]'), "no move, resize or lock control");
  assert(!shell.left.querySelector(".fe-fly-resize"), "no resize corner");
  shell.left.fire("keydown", { key: "ArrowRight", altKey: true });
  assert(!("rect" in rail.float), "Alt+arrow no longer moves a pane");
  shell.left.querySelector('[data-fly="dock-right"]').fire("click");
  eq(rail.float.dock, "right"); eq(rail.dock, "right"); eq(shell.left.dataset.float, "docked"); eq(shell.el.dataset.dock, "right", "BUG53: the editor knows the dock side, so the rail goes left");
  shell.left.querySelector('[data-fly="dock-right"]').fire("click");
  eq(rail.float.dock, "right", "the active side stays; the pane never floats");
  assert(saved.length > 0 && JSON.parse(JSON.stringify(normalizeRail(JSON.parse(JSON.stringify(rail))))).float.dock === "right", "layout survives a save and load");
  shell.left.fire("keydown", { key: "Escape" });
  eq(shell.el.dataset.fly, "closed");
  shell.el.clientWidth = 400; ctl.railSync();
  eq(shell.left.dataset.float, "sheet", "phone: full-width sheet");
  wrench.fire("click", { detail: 1 });
  assert(!rail.float.slide, "wrench slides it back up");
});

Deno.test("a click whose closest() match has no data-fly is ignored, not a TypeError (UX2X)", () => {
  const { shell } = mount();
  shell.left.fire("click", { target: { closest: () => ({ dataset: { action: "x" } }) } });
});

Deno.test("BUG53: a docked pane stays open when the selection clears (only a floating pane hid)", () => {
  const { rail, ctl } = mount(); rail.float.slide = true; ctl.railShow();
  const open = () => ctl.listedNow().filter((p) => ctl.isOpen(p.el)).length;
  if (!open()) ctl.railToggle(ctl.listedNow()[0].key); ctl.selectionChanged(1);
  assert(open() === 1, "open on selection");
  ctl.selectionChanged(0); assert(open() === 1, "still open on deselect");
});

Deno.test("SHELL5 step 4: a spec with props puts the Selection pane under .fe-right, not in the flyout", () => {
  const { root, shell } = mount({ props: { title: "Selection", cls: "fe-pane fe-selection-pane", views: ["figure"], html: `<section class="fe-props"><div class="fe-props-body"></div></section>` }, panes: PANES.filter((p) => p.title !== "Selection") });
  assert(root.querySelector(".fe-right .fe-selection-pane"), "selection under .fe-right");
  assert(!shell.left.querySelector(".fe-selection-pane"), "not in the flyout");
  assert(root.querySelector('[data-resize="right"]'), "right grip");
});
