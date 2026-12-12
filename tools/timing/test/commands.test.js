// E3.1: intents. A pointer target or a key becomes an intent {op, ...}; apply() turns an intent into the next value and
// a status line; perform() adds the history, one entry per intent. Blake's click rule (2026-12-03): a left click cycles a
// step's level (0, 1, X, Z, data), a right click opens a menu where any level can be picked.

import { apply, intentForKey, intentForPointer, KEYMAP, LEVEL_MENU, perform } from "../src/commands.js";
import { WAVE } from "../src/model.js";
import { createHistory, linkHistory } from "../../shared/src/history.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const D = (wave, extra = {}) => ({ signal: [{ name: "D", wave, ...extra }, { name: "Q", wave: "0..1" }] });
const cell = (step, lane = 0) => ({ kind: "cell", lane, step, value: "0", held: true, data: null });

Deno.test("left click cycles the step's level; right click opens the level menu with every WaveDrom character", () => {
  eq(intentForPointer(cell(3), { button: 0 }), { op: "cycle", lane: 0, step: 3 });
  const menu = intentForPointer(cell(3), { button: 2 });
  eq([menu.op, menu.lane, menu.step, menu.items.length], ["menu", 0, 3, WAVE.length]);
  eq(LEVEL_MENU.map((m) => m.value).join(""), "01xzhlud=3456789pnPN|.");
  eq(intentForPointer({ kind: "cell", lane: 0, step: 2, data: { index: 0 } }, { button: 0, detail: 2 }), { op: "label-start", lane: 0, step: 2 });
  eq(intentForPointer({ kind: "name", lane: 1 }, { detail: 2 }), { op: "rename-start", lane: 1 });
  eq(intentForPointer({ kind: "transition", lane: 0, step: 2 }), { op: "select", target: { kind: "transition", lane: 0, step: 2 } });
  eq(intentForPointer({ kind: "name", lane: 1 }, { button: 2 }), { op: "menu", target: { kind: "name", lane: 1 }, items: [] }, "other menus come with their batches");
  eq([intentForPointer(null), intentForPointer(cell(1), { button: 1 })], [null, null]);
});

Deno.test("keys: levels on the focused step, undo and redo, and the rest of the plan's key table", () => {
  const k = (key, mods = {}) => intentForKey({ key, ...mods });
  eq([k("1"), k("x"), k("X", { shiftKey: true }), k("P", { shiftKey: true }), k("p"), k("="), k("7"), k("."), k("|", { shiftKey: true })].map((i) => i.value), ["1", "x", "x", "P", "p", "=", "7", ".", "|"]);
  eq(k("{", { shiftKey: true }), null);
  eq([k("z", { ctrlKey: true }), k("y", { ctrlKey: true }), k("Z", { ctrlKey: true, shiftKey: true }), k("z", { metaKey: true })].map((i) => i.op), ["undo", "redo", "redo", "undo"]);
  eq([k(" "), k("F10", { shiftKey: true }), k("ContextMenu"), k("F2"), k("Enter"), k("Escape"), k("a")].map((i) => i.op), ["cycle", "menu", "menu", "rename-start", "label-start", "cancel", "arrow-start"]);
  eq([k("["), k("]")], [{ op: "move", by: -1 }, { op: "move", by: 1 }]);
  eq([k("Insert", { ctrlKey: true }), k("Delete", { ctrlKey: true })], [{ op: "insert", count: 1 }, { op: "delete", count: 1 }]);
  eq([k("ArrowUp", { altKey: true }), k("ArrowRight", { altKey: true, shiftKey: true })], [{ op: "reorder", by: -1 }, { op: "delay", by: 0.05 }]);
  eq([k("ArrowLeft"), k("ArrowRight", { ctrlKey: true }), k("ArrowDown", { shiftKey: true })], [{ op: "focus", dx: -1, dy: 0 }, { op: "focus", dx: 1, dy: 0, jump: true }, { op: "focus", dx: 0, dy: 1, extend: true }]);
  eq([k("q"), k("1", { ctrlKey: true }), k("2")], [null, null, null], "2 is data too, but the plan's keys are = and 3 to 9");
  assert(KEYMAP.every((row) => row.keys && row.intent), "every row says its keys (for the Keys panel) and its intent");
});

Deno.test("apply: each edit with its status line (steps counted from 1, as the step editor shows them)", () => {
  let r = apply(D("0......."), { op: "cycle", lane: 0, step: 3 });
  eq([r.value.signal[0].wave, r.status], ["0..10...", "Set D to 1 at step 4."]);
  r = apply(r.value, { op: "cycle", lane: 0, step: 3 });
  eq([r.value.signal[0].wave, r.status], ["0..x0...", "Set D to X at step 4."]);
  eq(apply(D("0..="), { op: "cycle", lane: 0, step: 3 }).value.signal[0].wave, "0...", "data cycles back to 0, compact");
  eq(apply(D("0.h."), { op: "cycle", lane: 0, step: 2 }).value.signal[0].wave, "0..h", "a level outside the cycle goes to 0; step 4 keeps its H");
  r = apply(D("0......."), { op: "set", lane: 0, step: 3, value: "z" });
  eq([r.value.signal[0].wave, r.status], ["0..z0...", "Set D to Z at step 4."]);
  r = apply(D("1......."), { op: "paint", lane: 0, from: 1, to: 4, value: "0" });
  eq([r.value.signal[0].wave, r.status], ["10...1..", "Painted D low over steps 2 to 5."]);
  r = apply(D("0.1..0.."), { op: "move", lane: 0, step: 2, to: 4 });
  eq([r.value.signal[0].wave, r.status], ["0...10..", "Moved the change on D to step 5."]);
  eq(apply(D("0.1..0.."), { op: "move", lane: 0, step: 2, by: 9 }).status, "Moved the change on D to step 5.", "kept before the next change");
  r = apply(D("0.1."), { op: "insert", at: 2, count: 1 });
  eq([r.value.signal[0].wave, r.status], ["0..1.", "Added 1 step at step 3."]);
  r = apply(D("0.1."), { op: "delete", at: 2, count: 2 });
  eq([r.value.signal[0].wave, r.status], ["0.", "Removed 2 steps at step 3."]);
  r = apply(D("0.1."), { op: "rename", lane: 0, name: "Din" });
  eq([r.value.signal[0].name, r.status], ["Din", "Renamed D to Din."]);
  r = apply(D("0.1."), { op: "rename", lane: 0, name: "Q" });
  eq([r.value.signal[0].name, r.status], ["D", "Q is already a signal name."]);
  r = apply(D("x=.x", { data: ["A"] }), { op: "label", lane: 0, step: 2, label: "B" });
  eq([r.value.signal[0].data, r.status], [["B"], "Labelled the value on D at step 2."]);
  r = apply(D("01.."), { op: "connect", from: { lane: 0, step: 1 }, to: { lane: 1, step: 3 } });
  eq([r.value.edge, r.status], [["a->b"], "Added an arrow from D to Q."]);
  r = apply(D("0..."), { op: "reorder", lane: 0, by: 1 });
  eq([r.value.signal.map((s) => s.name), r.status], [["Q", "D"], "Moved D down."]);
  r = apply(D("0..."), { op: "delay", lane: 0, by: 0.05 });
  eq([r.value.signal[0].delay, r.status], [0.05, "Delay of D: 0.05 steps."]);
  const v = D("0...");
  for (const op of ["focus", "select", "menu", "cancel", "rename-start", "label-start", "arrow-start", "no-such-op"]) assert(apply(v, { op }).value === v, `${op} changes nothing`);
});

Deno.test("apply: no node letters left is reported; an edit that changes nothing returns the same value and no status", () => {
  const letters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const full = { signal: [{ name: "A", wave: "0" + ".".repeat(55), node: letters }] };
  const r = apply(full, { op: "connect", from: { lane: 0, step: 52 }, to: { lane: 0, step: 53 } });
  eq([r.value === full, r.status], [true, "No node letters left (52 in use)."]);
  const v = D("0...");
  const same = apply(v, { op: "set", lane: 0, step: 2, value: "0" });
  eq([same.value === v, same.status], [true, ""]);
});

Deno.test("perform: one history entry per intent; undo and redo; nothing to undo or redo", () => {
  const h = createHistory();
  let v = D("0.......");
  eq(perform(h, v, { op: "undo" }), { value: v, status: "Nothing to undo." });
  eq(perform(h, v, { op: "redo" }).status, "Nothing to redo.");
  const a = perform(h, v, { op: "cycle", lane: 0, step: 3 });
  const b = perform(h, a.value, { op: "cycle", lane: 0, step: 5 });
  eq([h.size, b.value.signal[0].wave], [2, "0..1010."]);
  eq(perform(h, b.value, { op: "set", lane: 0, step: 0, value: "0" }).value === b.value && h.size === 2, true, "no change, no entry");
  const u = perform(h, b.value, { op: "undo" });
  eq([u.value === a.value, u.status], [true, "Undid the last change."]);
  const r = perform(h, u.value, { op: "redo" });
  eq([r.value === b.value, r.status], [true, "Redid the change."]);
  eq(perform(h, perform(h, r.value, { op: "undo" }).value, { op: "undo" }).value === v, true, "back to the loaded value itself, so it saves byte-identical");
});

Deno.test("a paint drag is one gesture: previews from the start value, one entry at the end", () => {
  const h = createHistory(), v0 = D("0.......");
  h.begin(v0);
  let shown = v0;
  for (const to of [2, 3, 5, 4]) shown = apply(v0, { op: "paint", lane: 0, from: 1, to, value: "1" }).value;
  h.end(shown);
  eq([h.size, shown.signal[0].wave], [1, "01...0.."]);
  eq(perform(h, shown, { op: "undo" }).value === v0, true);
});

Deno.test("FX3 perform: a lane rename that went through the circuit is one Undo and one Redo for both; a plain edit or a refused rename does not touch the circuit", () => {
  const h = createHistory({ same: (a, b) => JSON.stringify(a) === JSON.stringify(b) }), calls = [];
  const linked = linkHistory(h, { undo: () => calls.push("u"), redo: () => calls.push("r") });
  const net = { nodes: ["D"], rename: () => ({ ok: true }) };
  let v = D("0.1.");
  const step = (intent, link = null) => { const r = perform(h, v, intent, link, linked); v = r.value; return r; };
  step({ op: "rename", lane: 0, name: "Data" }, net);
  eq([v.signal[0].name, h.size], ["Data", 1]);
  step({ op: "undo" });
  eq([v.signal[0].name, calls], ["D", ["u"]], "Undo: the lane name and the circuit");
  step({ op: "redo" });
  eq([v.signal[0].name, calls], ["Data", ["u", "r"]], "Redo: both again");
  step({ op: "undo" }); calls.length = 0;
  step({ op: "rename", lane: 0, name: "E" });   // a lane that is not a node: no circuit link
  step({ op: "undo" });
  eq([v.signal[0].name, calls], ["D", []], "a plain rename never calls the circuit");
  const refuse = { nodes: ["D"], rename: () => ({ error: "in use" }) };
  eq([step({ op: "rename", lane: 0, name: "Z" }, refuse).status, h.size, calls], ["in use", 0, []]);
});

Deno.test("TM5.3: + Spacer is one Undo step and Undo restores the diagram exactly", () => {
  const history = createHistory({ same: (a, b) => JSON.stringify(a) === JSON.stringify(b) });
  const v = { signal: [{ name: "a", wave: "01" }] };
  const r = perform(history, v, { op: "add-spacer" });
  if (r.value.signal.length !== 2 || Object.keys(r.value.signal[1]).length) throw new Error("no spacer lane");
  const back = perform(history, r.value, { op: "undo" });
  if (JSON.stringify(back.value) !== JSON.stringify(v)) throw new Error("undo did not restore");
});
