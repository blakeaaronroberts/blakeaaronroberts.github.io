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
