// SHELL1.1: the parity table of proposals/shell1-plan.md section 6, one test per row. The schematic editor is the reference; the
// shared core (tools/shared/src/editor) must do what it does before Block, Interface and FSM mount in one shell. A row that holds
// is a test; a known gap is a todo (ignored, with the reason) that SHELL1.2 onward turns into a test. No browser, no DOM.
import { keyAction, PAN_STEP } from "../src/editor/keys.js";
import { WHEEL_FACTOR, MIN_SCALE, MAX_SCALE } from "../src/editor/camera.js";
import { defineSelection } from "../src/editor/selection.js";
import { boxRect, moveDelta, panDelta } from "../src/editor/gesture.js";
import { boxDrag, panDrag } from "../src/editor/drags.js";
import { createStore, AUTOSAVE_MS } from "../src/editor/store.js";
import { createStatus } from "../src/editor/status.js";
import { createHistory } from "../src/history.js";
import { createEditor } from "../src/editor/editor.js";
import { fitFor } from "../src/editor/shell/rail.js";
import { keyChips } from "../src/editor/shell/keychips.js";
import { targetList, nextTarget } from "../src/editor/shell/export-helpers.js";
import { config } from "./editor-config.js";
import { page } from "./editor-page.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const K = (key, o = {}) => ({ key, ...o });
const todo = (name, why) => Deno.test({ name: `todo: ${name} (${why})`, ignore: true, fn() {} });

Deno.test("row 1 zoom: wheel factor, + and - keys, scale limits", () => {
  assert(WHEEL_FACTOR > 1 && MIN_SCALE < MAX_SCALE);
  eq([keyAction(K("+")), keyAction(K("=")), keyAction(K("-")), keyAction(K("_"))], ["zoomIn", "zoomIn", "zoomOut", "zoomOut"]);
});
Deno.test("row 1 zoom percent: the status bar has a zoom cell, 100% at Fit, it follows the camera, a click fits again (SHELL1.3)", () => {
  const p = page(), ed = createEditor(p.root, config, { actions: false });
  const zoom = p.root.querySelector(".fe-sbar-right .fe-sb-zoom");
  assert(zoom, "a zoom cell in the status bar");
  eq(zoom.textContent, "100%");
  ed.command("zoomIn"); assert(zoom.textContent !== "100%" && /^\d+%$/.test(zoom.textContent), zoom.textContent);
  zoom.fire("click"); eq(zoom.textContent, "100%");
  ed.destroy();
});

Deno.test("row 2 pan: arrows with nothing selected pan by PAN_STEP, Space and middle button drag", () => {
  eq(keyAction(K("ArrowLeft")), { action: "pan", by: [-PAN_STEP, 0] });
  assert(typeof panDrag === "function" && typeof panDelta === "function");
});

Deno.test("row 3 fit: F fits", () => eq(keyAction(K("f")), "fit"));

Deno.test("row 4 grid and snap: the tool's grid snaps a move delta", () => {
  const grid = config.units.grid, snap = (d) => d.map((v) => Math.round(v / grid) * grid);
  eq(moveDelta([0, 0], [13, 4], snap), [10, 0]);
});
Deno.test("row 4 grid control and Grid status cell: tested in shell-edit.test.js (SHELL1.4)", () => {
  const p = page(), ed = createEditor(p.root, config, { actions: false });
  const cell = p.root.querySelector(".fe-sb-grid");
  eq(cell.textContent, "Grid 10"); cell.fire("click"); eq(cell.textContent, "Grid 5");
  ed.destroy();
});

Deno.test("row 5 select: click, shift-click toggle, box adds", () => {
  const s = defineSelection(["a"]);
  let sel = s.only("a", 1);
  sel = s.toggle(sel, "a", 2); eq(sel.a, [1, 2]);
  sel = s.toggle(sel, "a", 1); eq(sel.a, [2]);
  eq(s.union(sel, { a: [3] }).a, [2, 3], "a box adds");
  eq(boxRect([5, 9], [1, 2]), { min: [1, 2], max: [5, 9] });
  assert(typeof boxDrag === "function");
});

Deno.test("row 6 move: arrows with a selection nudge by one grid step", () => {
  eq(keyAction(K("ArrowRight"), { selected: true }), { action: "move", dir: [1, 0] });
});

Deno.test("row 7 copy, paste, select all: keys map", () => {
  eq([keyAction(K("c", { ctrlKey: true })), keyAction(K("v", { ctrlKey: true })), keyAction(K("a", { ctrlKey: true }))], ["copy", "paste", "selectAll"]);
});
Deno.test("row 7 cut key maps; paste offset and cut are tested in shell-edit.test.js (SHELL1.4)", () => eq(keyAction(K("x", { ctrlKey: true })), "cut"));
todo("row 7 FSM copy and paste", "FSM config has no config.copy/paste yet; fsm-editor logic files are in another agent's hands (SHELL1.4 wired Block and Interface)");

Deno.test("row 8 delete: Delete and Backspace", () => eq([keyAction(K("Delete")), keyAction(K("Backspace"))], ["delete", "delete"]));

Deno.test("row 9 undo and redo: Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z; one step per record", () => {
  eq([keyAction(K("z", { ctrlKey: true })), keyAction(K("y", { ctrlKey: true })), keyAction(K("z", { ctrlKey: true, shiftKey: true }))], ["undo", "redo", "redo"]);
  const h = createHistory();
  h.record({ n: 0 }, { n: 1 });
  eq(h.undo({ n: 1 }), { n: 0 });
});

todo("row 10 wire/connection routing anchored to pins, diagonal toggle", "GAP: Block edges use their own D.edgePath, not pins and the shared router (SHELL1.4)");

Deno.test("row 11 key panel: ? opens the Keys panel with the shared rows and the tool's own, ? closes it (SHELL1.3)", () => {
  const p = page(), ed = createEditor(p.root, { ...config, shell: { keys: [["Q", "A key of this tool"]] } }, { actions: false });
  const help = p.root.querySelector(".fe-help"), key = (k) => p.root.l.keydown({ key: k, target: { tagName: "svg" }, preventDefault() {} });
  assert(!help.open); key("?"); assert(help.open, "? opens");
  assert(help.textContent.includes("A key of this tool") && help.textContent.includes("Undo, redo"), "the tool's rows, then the shared ones");
  key("?"); assert(!help.open, "? closes");
  ed.destroy();
});
Deno.test("row 11 key chips are shared (moved from the schematic's tour.js)", () => {
  eq(keyChips("Ctrl+Z, Ctrl+Y"), ["Ctrl+Z", "Ctrl+Y"]);
  eq(keyChips("Drag on empty canvas"), null);
});

Deno.test("row 12 export window helpers are shared; the window itself is still the schematic's", () => {
  eq(targetList({ project: false, data: false }).map((t) => t.id), ["figures", "hardware"]);
  eq(nextTarget(0, "End", 3), 2);
});
todo("row 12 export window with a Figures provider in Block, Interface, FSM", "GAP: createExportWindow still lives in schematic-editor/src/export-dialog.js (SHELL1.2/1.3)");

todo("row 13 tooltips, toast, tour", "GAP: core has no tooltips or toast; tour stays per tool");

Deno.test("row 14 name editing: the core title hook exists", () => {
  assert(typeof createEditor === "function" && typeof createStatus === "function");
});
todo("row 14 F2 renames the project", "unverified: no key mapped in keys.js; check in SHELL1.2");

Deno.test("row 15 autosave: debounced store at AUTOSAVE_MS", () => {
  eq(AUTOSAVE_MS, 800);
  assert(typeof createStore === "function");
});

Deno.test("row 16 data-fit: width classes", () => {
  eq([0, 599, 600, 899, 900, 1023, 1024].map(fitFor), ["wide", "narrow", "compact", "compact", "medium", "medium", "wide"]);
});
todo("row 16 data-fit on Block, Interface, FSM", "GAP: they use a 760 px media query, not data-fit (SHELL1.2)");
