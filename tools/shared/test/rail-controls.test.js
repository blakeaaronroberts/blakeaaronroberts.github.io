// SHELL3: the rail's shared Undo, Redo and Open control, on the shell's DOM stand-in.
import { createShell } from "../src/editor/shell/index.js";
import { normalizeRail } from "../src/editor/shell/rail.js";
import { bindRailControls, railControlsHtml } from "../src/editor/shell/rail-controls.js";
import { fakeEnv, element } from "./shell-dom.js";
import { demoSpec } from "./form-config.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
globalThis.MutationObserver ??= class { observe() {} disconnect() {} };
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };
globalThis.requestAnimationFrame ??= (f) => f();

function mount(spec = {}) {
  const env = fakeEnv(), root = element("div", env.doc);
  const shell = createShell(root, { ...demoSpec(), ...spec }, { win: env.win, doc: env.doc });
  shell.mountPanes({ rail: normalizeRail(undefined), getView: () => "form", sheet: false, save: () => {} }).railShow();
  return { root, shell };
}

Deno.test("rail control: Undo, Redo and Open sit in the rail, not the toolbar, disabled until a tool has them", () => {
  const { root, shell } = mount();
  eq(root.querySelectorAll(".fe-rail [data-cmd]").map((b) => b.dataset.cmd), ["undo", "redo", "open"]);
  eq(shell.toolbar.querySelectorAll("[data-cmd]").map((b) => b.dataset.cmd).filter((c) => ["undo", "redo", "open"].includes(c)), []);
  assert(root.querySelectorAll(".fe-rail-ctl [data-cmd]").every((b) => b.disabled), "all three disabled by default");
  eq(root.querySelector(".fe-rail").hidden, false, "the rail shows");
});

Deno.test("rail control: openable turns Open on", () => {
  const { root } = mount({ openable: true });
  eq(root.querySelectorAll(".fe-rail-ctl [data-cmd]").map((b) => b.disabled), [true, true, false]);
});

Deno.test("rail control: bound to a tool-interface it runs the tool's commands and disables what is missing", () => {
  const env = fakeEnv(), el = element("div", env.doc);
  el.innerHTML = railControlsHtml();
  const calls = []; let can = true;
  const rc = bindRailControls(el, { undo: () => calls.push("undo"), canUndo: () => can });   // no redo, no open
  eq(el.querySelectorAll("[data-cmd]").map((b) => b.disabled), [false, true, true]);
  const b = el.querySelector('[data-cmd="undo"]'); for (const f of el.listeners.click) f({ target: b, stopPropagation() {} });
  eq(calls, ["undo"]);
  can = false; rc.sync();
  eq(el.querySelector('[data-cmd="undo"]').disabled, true, "follows canUndo");
});

Deno.test("BUG38: the rail's Undo and Redo show the history the click goes to", async () => {
  const { railHistoryState } = await import("../src/editor/shell/rail-controls.js");
  const schematic = { canUndo: true, canRedo: true };
  eq(railHistoryState({ canUndo: false, canRedo: false }, schematic), { canUndo: false, canRedo: false }, "Timing active, no history: disabled");
  eq(railHistoryState({ canUndo: true, canRedo: false }, schematic), { canUndo: true, canRedo: false }, "Timing's own state");
  eq(railHistoryState(null, schematic), { canUndo: true, canRedo: true }, "no routed history: the document's");
  eq(railHistoryState(null, undefined), { canUndo: false, canRedo: false });
});

Deno.test("BUG40: Undo and Redo route to the active tab's own history; a tab without one gets none", async () => {
  const { historyFor } = await import("../src/editor/shell/rail-controls.js");
  const calls = [], mk = (n, can = true) => ({ undo: () => calls.push(`${n}.undo`), redo: () => calls.push(`${n}.redo`), canUndo: () => can, canRedo: () => !can });
  const ctx = { doc: mk("doc"), tabs: { blocks: mk("blocks"), interface: mk("interface", false), fsm: { undo() { calls.push("fsm.undo"); }, redo() {} }, requirements: mk("req"), docgen: mk("docgen"), sim: undefined } };
  for (const v of ["figure", "function", "sv", "slide"]) { historyFor(v, ctx).undo(); }
  eq(calls, ["doc.undo", "doc.undo", "doc.undo", "doc.undo"], "schematic views use the document");
  calls.length = 0;
  for (const v of ["blocks", "interface", "fsm", "requirements", "docgen"]) historyFor(v, ctx).undo();
  eq(calls, ["blocks.undo", "interface.undo", "fsm.undo", "req.undo", "docgen.undo"], "each tab its own");
  eq(historyFor("interface", ctx).canUndo, false, "enabled state follows the tab");
  eq(historyFor("interface", ctx).canRedo, true);
  eq(historyFor("fsm", ctx).canUndo, true, "no canUndo given: on");
  eq(historyFor("sim", ctx), null, "simulator: no history");
  eq(historyFor("timing", ctx), null, "timing is routed by BUG38");
  eq(historyFor("nowhere", {}), null);
});

Deno.test("BUG41: a tab that exposes getters (not functions) gives exact enabled state", async () => {
  const { historyFor } = await import("../src/editor/shell/rail-controls.js");
  const ed = { undo() {}, redo() {}, canUndo: false, canRedo: true };
  const h = historyFor("fsm", { tabs: { fsm: ed } });
  eq([h.canUndo, h.canRedo], [false, true]);
  ed.canUndo = true; eq(h.canUndo, true, "live");
});

Deno.test("BUG42: Open is hidden unless the tool can open", () => {
  const open = (r) => r.querySelector('.fe-rail-ctl [data-cmd="open"]');
  eq(open(mount().root).hidden, true, "form tool without open: hidden");
  eq(open(mount({ openable: true }).root).hidden, false, "openable: shown");
  eq(open(mount({ openable: true }).root).disabled, false);
  const env = fakeEnv(), el = element("div", env.doc);
  el.innerHTML = railControlsHtml();
  bindRailControls(el, { undo() {}, open() {} });
  eq(el.querySelector('[data-cmd="open"]').hidden, false, "tool.open: shown");
  const el2 = element("div", env.doc); el2.innerHTML = railControlsHtml();
  bindRailControls(el2, { undo() {} });
  eq(el2.querySelector('[data-cmd="open"]').hidden, true, "no open handler: hidden");
});
