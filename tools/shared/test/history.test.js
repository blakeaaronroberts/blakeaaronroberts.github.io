// E3.1 (Blake's decision 4, 2026-12-03): one shared Undo and Redo of whole values, bounded, one entry per gesture.

import { createHistory, linkHistory } from "../src/history.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("push, undo, redo; a new edit clears redo; nothing to undo or redo gives null", () => {
  const h = createHistory();
  eq([h.undo("a"), h.redo("a"), h.canUndo, h.canRedo], [null, null, false, false]);
  h.push("a"); h.push("b");   // a -> b -> c
  eq([h.size, h.undo("c"), h.undo("b"), h.undo("a")], [2, "b", "a", null]);
  eq([h.redo("a"), h.redo("b"), h.redo("c")], ["b", "c", null]);
  h.undo("c");
  h.push("b");
  eq([h.canRedo, h.redoSize], [false, 0], "an edit after undo drops what could be redone");
});

Deno.test("bounded: the oldest entries go first; a number argument is the limit, as the simulator's copy took", () => {
  const h = createHistory({ limit: 3 });
  for (const v of ["a", "b", "c", "d", "e"]) h.push(v);
  eq([h.size, h.undo("f"), h.undo("e"), h.undo("d"), h.undo("c")], [3, "e", "d", "c", null]);
  const n = createHistory(2);
  n.push(1); n.push(2); n.push(3);
  eq([n.size, n.undo(4), n.undo(3), n.undo(2)], [2, 3, 2, null]);
  eq(createHistory({ limit: 0 }).limit, 1, "at least one");
});

Deno.test("record: an entry only when the value changed (the same object, or `same` says so)", () => {
  const h = createHistory(), a = { x: 1 };
  eq([h.record(a, a), h.size], [false, 0]);
  eq([h.record(a, { x: 2 }), h.size], [true, 1]);
  const j = createHistory({ same: (p, q) => JSON.stringify(p) === JSON.stringify(q) });
  eq([j.record({ x: 1 }, { x: 1 }), j.size], [false, 0]);
});

Deno.test("a gesture (a drag with many previews) is one entry; cancel or undo during it goes back to its start", () => {
  const h = createHistory();
  h.begin("v0");
  h.begin("v1");   // a second begin inside the gesture keeps the first value
  assert(h.inGesture);
  eq([h.end("v3"), h.size, h.inGesture], [true, 1, false]);
  eq(h.undo("v3"), "v0");
  h.begin("v0");
  eq([h.end("v0"), h.size], [false, 0], "a drag that changed nothing adds nothing");
  h.begin("v0");
  eq([h.cancel(), h.inGesture, h.end("v9")], ["v0", false, false], "Escape: the value to restore");
  h.begin("v0");
  eq([h.undo("v2"), h.inGesture, h.redoSize], ["v0", false, 1], "Ctrl+Z in a drag drops the drag; redo keeps only the earlier undo");
  eq(h.cancel(), undefined);
});

Deno.test("clear (load) empties both stacks and any gesture", () => {
  const h = createHistory();
  h.push(1); h.undo(2); h.begin(3);
  h.clear();
  eq([h.canUndo, h.canRedo, h.inGesture], [false, false, false]);
});

Deno.test("FX3 linkHistory: undo and redo of a marked step also move the other tool, once; other steps do not", () => {
  const h = createHistory(), calls = [], link = linkHistory(h, { undo: () => calls.push("u"), redo: () => calls.push("r") });
  const v0 = { n: 0 }, v1 = { n: 1 }, v2 = { n: 2 };
  h.record(v0, v1); link.mark(v0, v1);   // the linked edit
  h.record(v1, v2);                      // an ordinary edit after it
  eq([link.undo(v2) === v1, calls], [true, []], "undoing the ordinary edit leaves the other tool alone");
  eq([link.undo(v1) === v0, calls], [true, ["u"]], "undoing the marked step undoes the other tool once");
  eq([link.redo(v0) === v1, calls], [true, ["u", "r"]], "redo of the marked step redoes the other tool once");
  eq([link.redo(v1) === v2, calls], [true, ["u", "r"]], "redo of the ordinary edit does not");
  eq([link.undo(v2) === v1, calls.length], [true, 2], "and undoing the ordinary edit again is still not linked");
  const e = createHistory(), l2 = linkHistory(e);
  eq([l2.undo(v0), l2.redo(v0)], [null, null], "nothing to undo or redo: null, no call");
});

Deno.test("FX3 linkHistory: a gesture's undo is not linked, and a step whose after value differs is not linked", () => {
  const h = createHistory(), calls = [], link = linkHistory(h, { undo: () => calls.push("u") });
  const a = { n: 1 }, b = { n: 2 };
  h.record(a, b); link.mark(a, b);
  h.begin(b);                       // a drag starts from the marked value
  eq([link.undo({ n: 3 }) === b, calls], [true, []], "undo inside a gesture drops the gesture only");
  eq([link.undo({ n: 9 }) === a, calls], [true, []], "the step's after value was replaced, so no link");
});

// EC1.2: the schematic editor's snapshot undo runs on this history (encode/decode, stash/restore, depth).
const json = () => createHistory({ encode: JSON.stringify, decode: JSON.parse });

Deno.test("EC1.2 encode/decode: snapshots are frozen strings, so a later change to the value is not undone", () => {
  const h = json(), d0 = { els: [] };
  h.push(d0);
  d0.els.push("x");
  eq(h.undo({ els: ["y"] }), { els: [] }, "the snapshot was taken at push");
  eq(h.redo({ els: [] }), { els: ["y"] }, "redo decodes too");
  assert(h.redo({}) === null && h.undo({ els: [] }) !== null);
});

Deno.test("EC1.2 encode/decode with a gesture: the start value is frozen, end and cancel decode it", () => {
  const h = json(), s = { n: 1 };
  h.begin(s); s.n = 5;
  eq(h.cancel(), { n: 1 });
  const j = createHistory({ encode: JSON.stringify, decode: JSON.parse, same: (a, b) => JSON.stringify(a) === JSON.stringify(b) });
  j.begin({ n: 1 });
  eq([j.end({ n: 1 }), j.depth], [false, 0], "same sees the decoded start value");
  h.begin({ n: 1 });
  eq([h.end({ n: 2 }), h.depth, h.undo({ n: 2 })], [true, 1, { n: 1 }]);
});

Deno.test("EC1.2 depth across a drag: previews add nothing, the end adds one step", () => {
  const h = json();
  h.push({ v: 0 });
  const base = { v: 1 };
  h.begin(base);
  for (let i = 2; i < 10; i++) { h.begin({ v: i }); eq(h.depth, 1, "no step while dragging"); }
  h.end({ v: 9 });
  eq([h.depth, h.undo({ v: 9 }), h.depth], [2, { v: 1 }, 1]);
});

Deno.test("EC1.2 stash/restore: a round trip keeps both stacks; stash is a copy", () => {
  const h = json();
  h.push({ a: 1 }); h.push({ a: 2 }); h.undo({ a: 3 });   // past [1], future [3]
  const saved = h.stash();
  h.clear();
  eq([h.depth, h.redoSize], [0, 0]);
  h.push({ b: 1 });
  eq([saved.past.length, saved.future.length], [1, 1], "later edits do not reach the stash");
  h.restore(saved);
  eq([h.depth, h.redoSize, h.redo({ a: 2 }), h.undo({ a: 3 }), h.undo({ a: 2 })], [1, 1, { a: 3 }, { a: 2 }, { a: 1 }]);
  h.restore(null);
  eq([h.depth, h.redoSize], [0, 0], "restore of nothing empties");
});

Deno.test("EC1.2 linked undo by depth: a rename and its sync fold to one step; settling restores the stacks", () => {
  const h = json();
  h.push({ name: "a", frame: 0 });                         // an earlier edit
  h.push({ name: "a", frame: 1 });                         // the rename (net label)
  const steps = h.depth, before = h.stash();
  h.push({ name: "b", frame: 1 });                         // the timing sync recorded right after
  if (h.depth === steps + 1) h.restore(before);            // FX2 fold
  const linkedDepth = h.depth;
  eq(linkedDepth, 2, "one step for the rename and its sync");
  eq(h.undo({ name: "b", frame: 1 }), { name: "a", frame: 1 });
  const keep = h.stash();
  h.push({ name: "x" });                                    // settling after the linked undo
  h.restore(keep);                                          // FX3: not a step
  eq([h.depth, h.redoSize, h.depth === linkedDepth - 1], [1, 1, true], "redo is still the linked one");
  eq(h.redo({ name: "a", frame: 1 }), { name: "b", frame: 1 });
});
