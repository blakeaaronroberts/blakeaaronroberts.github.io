// E3.2: the canvas's DOM-free rules (commands.js): which lanes the grid has, how the focus moves, what a key does at
// the focus, what a press-and-drag along a lane does, and each step's accessible name. Hand-worked from the waves.

import { apply, atFocus, cellName, clickLevel, dragIntent, editableLanes, intentForKey, LEVEL_MENU, moveFocus, perform } from "../src/commands.js";
import { createHistory } from "../../shared/src/history.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
// Lanes: 0 D, 1 a spacer, 2 Q (hidden wave), 3 C (a clock), 4 B (data).
const V = () => ({ signal: [
  { name: "D", wave: "0.1..0.." },
  {},
  { name: "Q", wave: "0..1....", hidden: true },
  { name: "C", wave: "p......." },
  { name: "B", wave: "x=.=..x.", data: ["A", "B"] },
] });

Deno.test("the grid's rows are the lanes with a wave to edit: no spacers, no hidden waves", () => {
  eq(editableLanes(V()), [0, 3, 4]);
  eq(editableLanes({ signal: [] }), []);
  eq(editableLanes(null), []);
});

Deno.test("arrows move the focus one step or one row; rows skip spacers and hidden waves; the ends hold", () => {
  const v = V(), at = (lane, step, anchor = null) => ({ lane, step, anchor });
  eq(moveFocus(v, at(0, 3), intentForKey({ key: "ArrowRight" })), at(0, 4));
  eq(moveFocus(v, at(0, 0), intentForKey({ key: "ArrowLeft" })), at(0, 0), "the first step holds");
  eq(moveFocus(v, at(0, 7), intentForKey({ key: "ArrowRight" })), at(0, 7), "the last step holds");
  eq(moveFocus(v, at(0, 2), intentForKey({ key: "ArrowDown" })), at(3, 2), "the spacer and the hidden Q are skipped");
  eq(moveFocus(v, at(3, 2), intentForKey({ key: "ArrowUp" })), at(0, 2));
  eq(moveFocus(v, at(4, 2), intentForKey({ key: "ArrowDown" })), at(4, 2), "the last row holds");
  eq(moveFocus(v, at(0, 2), intentForKey({ key: "ArrowDown", ctrlKey: true })), at(4, 2), "Ctrl+Down: the last row");
});

Deno.test("Ctrl+Left and Ctrl+Right jump to the next change on the lane, else to the end", () => {
  const v = V(), at = (lane, step) => ({ lane, step, anchor: null });
  const right = intentForKey({ key: "ArrowRight", ctrlKey: true }), left = intentForKey({ key: "ArrowLeft", ctrlKey: true });
  eq(moveFocus(v, at(0, 0), right), at(0, 2), "D changes at steps 2 and 5");
  eq(moveFocus(v, at(0, 2), right), at(0, 5));
  eq(moveFocus(v, at(0, 5), right), at(0, 7), "no change after 5: the last step");
  eq(moveFocus(v, at(0, 6), left), at(0, 5));
  eq(moveFocus(v, at(0, 2), left), at(0, 0), "no change before 2: the first step");
  eq(moveFocus(v, at(3, 1), right), at(3, 7), "a clock's ticks are not changes");
  eq(moveFocus(v, at(4, 2), right), at(4, 3), "a new data value is a change");
});

Deno.test("Shift+arrows extend a range from where it started; a plain arrow drops it", () => {
  const v = V();
  let f = { lane: 0, step: 2, anchor: null };
  f = moveFocus(v, f, intentForKey({ key: "ArrowRight", shiftKey: true }));
  f = moveFocus(v, f, intentForKey({ key: "ArrowRight", shiftKey: true }));
  eq(f, { lane: 0, step: 4, anchor: 2 });
  eq(moveFocus(v, f, intentForKey({ key: "ArrowDown", shiftKey: true })), { lane: 3, step: 4, anchor: 2 }, "the range moves to the next row");
  eq(moveFocus(v, f, intentForKey({ key: "ArrowLeft" })), { lane: 0, step: 3, anchor: null });
  eq(moveFocus(v, f), f, "no intent: the focus is only checked against the value");
});

Deno.test("a focus left over from another value is brought back onto the grid", () => {
  const v = V();
  eq(moveFocus(v, { lane: 1, step: 3, anchor: null }), { lane: 3, step: 3, anchor: null }, "the spacer row: the next row with a wave");
  eq(moveFocus(v, { lane: 9, step: 30, anchor: 40 }), { lane: 4, step: 7, anchor: 7 }, "past the end: the last row and step");
  eq(moveFocus(v, null), { lane: 0, step: 0, anchor: null });
  eq(moveFocus({ signal: [{}] }, { lane: 0, step: 0 }), null, "nothing to edit: no focus");
});

Deno.test("keys at the focus: a level sets the focused step, or paints the Shift range; Space cycles; the menu key opens the level menu", () => {
  const f = { lane: 0, step: 4, anchor: null }, r = { lane: 0, step: 4, anchor: 1 };
  eq(atFocus(intentForKey({ key: "1" }), f), { op: "set", lane: 0, step: 4, value: "1" });
  eq(atFocus(intentForKey({ key: "0" }), r), { op: "paint", lane: 0, from: 1, to: 4, value: "0" });
  eq(atFocus(intentForKey({ key: "0" }), { ...r, anchor: 4 }), { op: "set", lane: 0, step: 4, value: "0" }, "a range of one step is a set");
  eq(atFocus(intentForKey({ key: " " }), r), { op: "cycle", lane: 0, step: 4 });
  const menu = atFocus(intentForKey({ key: "F10", shiftKey: true }), f);
  eq([menu.op, menu.lane, menu.step, menu.items === LEVEL_MENU], ["menu", 0, 4, true]);
  eq(atFocus(intentForKey({ key: "z", ctrlKey: true }), f), { op: "undo" }, "undo and redo need no focus");
  eq(atFocus(intentForKey({ key: "1" }), null), { op: "set", value: "1" });
});

Deno.test("a level key at the focus edits through apply, with the status line", () => {
  const v = V();
  const one = apply(v, atFocus(intentForKey({ key: "1" }), { lane: 0, step: 0, anchor: null }));
  eq([one.value.signal[0].wave, one.status], ["101..0..", "Set D to 1 at step 1."]);
  const range = apply(v, atFocus(intentForKey({ key: "z" }), { lane: 0, step: 6, anchor: 3 }));
  eq([range.value.signal[0].wave, range.status], ["0.1z...0", "Painted D high impedance over steps 4 to 7."]);
});

Deno.test("a click cycles the clicked step only; a drag paints the level that click would set over the steps passed", () => {
  const v = V();
  eq([clickLevel(v, 0, 0), clickLevel(v, 0, 3), clickLevel(v, 4, 2), clickLevel(v, 4, 0), clickLevel(v, 9, 0)], ["1", "x", "0", "z", null], "0 to 1, 1 to X, data to 0, X to Z");
  eq(dragIntent(v, 0, 3, 3), { op: "cycle", lane: 0, step: 3 }, "no drag: the click");
  eq(dragIntent(v, 0, 0, 3), { op: "paint", lane: 0, from: 0, to: 3, value: "1" });
  eq(dragIntent(v, 0, 6, 4), { op: "paint", lane: 0, from: 6, to: 4, value: "1" }, "dragged leftwards");
  const click = apply(v, dragIntent(v, 0, 3, 3));
  eq([click.value.signal[0].wave, click.status], ["0.1x10..", "Set D to X at step 4."], "the step after keeps its value (Blake, 2026-12-03)");
  const drag = apply(v, dragIntent(v, 0, 0, 3));
  eq([drag.value.signal[0].wave, drag.status], ["1....0..", "Painted D high over steps 1 to 4."], "step 5 was already high: it holds");
  eq(apply(v, dragIntent(v, 0, 6, 4)).value.signal[0].wave, "0.1....0", "leftwards: steps 5 to 7 high; step 8 keeps its low");
});

Deno.test("a drag is one Undo step whatever it passed over; a click is one too", () => {
  const h = createHistory(), v0 = V();
  h.begin(v0);
  let shown = v0;
  for (const to of [1, 2, 3, 5, 4]) shown = apply(v0, dragIntent(v0, 0, 0, to)).value;
  h.end(shown);
  eq([h.size, shown.signal[0].wave], [1, "1....0.."]);
  const c = perform(h, shown, dragIntent(shown, 0, 7, 7));
  eq([h.size, c.value.signal[0].wave], [2, "1....0.1"]);
  const u1 = perform(h, c.value, { op: "undo" }), u2 = perform(h, u1.value, { op: "undo" });
  eq([u1.value === shown, u2.value === v0, u2.status], [true, true, "Undid the last change."]);
  const r = perform(h, u2.value, { op: "redo" });
  eq([r.value === shown, r.status], [true, "Redid the change."]);
});

Deno.test("each step has a name for a screen reader: signal, step from 1, level, data label, held", () => {
  const v = V();
  eq(cellName(v, 0, 3), "D, step 4, high, held");
  eq(cellName(v, 0, 2), "D, step 3, high");
  eq(cellName(v, 4, 4), "B, step 5, data B, held");
  eq(cellName(v, 3, 0), "C, step 1, clock, rising first");
  eq(cellName(v, 0, 12), "D, step 13, low, held", "past the end of a short wave: the last value holds");
  eq(cellName(v, 9, 0), "");
});
