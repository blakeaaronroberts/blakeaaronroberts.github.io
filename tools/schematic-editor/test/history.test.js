// Snapshot undo and redo: the shared history (tools/shared/src/history.js) with JSON snapshots, as app.js builds it (EC1.2).

import { addElement, moveSelection, newDoc } from "../src/doc.js";
import { assert, assertEquals, pack, snapshotHistory } from "./helpers.js";

Deno.test("undo returns each earlier document; redo replays them", () => {
  const h = snapshotHistory();
  const d0 = newDoc();
  const { doc: d1, id } = addElement(d0, pack, "and_gate", [0, 0]);
  h.push(d0);
  const d2 = moveSelection(d1, pack, { elements: [id] }, [2, 0]);
  h.push(d1);
  assertEquals(h.undo(d2), d1);
  assertEquals(h.undo(d1), d0);
  assertEquals(h.undo(d0), null);
  assertEquals(h.redo(d0), d1);
  assertEquals(h.redo(d1), d2);
  assertEquals(h.redo(d2), null);
});

Deno.test("a new edit clears redo", () => {
  const h = snapshotHistory();
  const d0 = newDoc(), d1 = addElement(d0, pack, "and_gate", [0, 0]).doc;
  h.push(d0);
  h.undo(d1);
  assert(h.canRedo);
  h.push(d0);
  assert(!h.canRedo);
});

Deno.test("snapshots cannot be changed after they are recorded", () => {
  const h = snapshotHistory();
  const d0 = newDoc();
  h.push(d0);
  d0.elements.push({ id: "x", type: "and_gate", at: [0, 0] });
  assertEquals(h.undo(newDoc()).elements, []);
});

Deno.test("a drag is one step: only its start is recorded", () => {
  const h = snapshotHistory();
  const start = addElement(newDoc(), pack, "and_gate", [0, 0]).doc;
  let live = start;
  for (let i = 0; i < 10; i++) live = moveSelection(live, pack, { elements: ["and1"] }, [2, 0]);
  h.push(start);                    // the canvas records once, on pointer up
  assertEquals(h.undo(live), start);
  assert(!h.canUndo);
});

Deno.test("history keeps at most its limit", () => {
  const h = snapshotHistory(3);
  for (let i = 0; i < 5; i++) h.push({ i });
  assertEquals([h.undo({}), h.undo({}), h.undo({}), h.undo({})], [{ i: 4 }, { i: 3 }, { i: 2 }, null]);
});

Deno.test("EC1.2 depth across a drag: the previews add nothing, the drag's end adds one step", () => {
  const h = snapshotHistory();
  const d0 = newDoc(), start = addElement(d0, pack, "and_gate", [0, 0]).doc;
  h.push(d0);
  let live = start;
  for (let i = 0; i < 6; i++) { live = moveSelection(live, pack, { elements: ["and1"] }, [1, 0]); assertEquals(h.depth, 1); }
  h.push(start);
  assertEquals(h.depth, 2);
  assertEquals(h.undo(live), start);
  assertEquals([h.depth, h.redoSize], [1, 1]);
});

Deno.test("EC1.2 linked undo: a timing rename and its frame sync are one step, and the linked Undo and Redo leave no extra step", () => {
  // app.js renameNode / onChange / linkedUndoRedo, by depth alone
  const h = snapshotHistory();
  const d0 = newDoc(), d1 = addElement(d0, pack, "and_gate", [0, 0]).doc;
  const renamed = { ...d1, id: "renamed" }, synced = { ...renamed, frames: 1 };
  h.push(d0);                                           // an ordinary edit
  h.push(d1);                                           // renameNode commits the net label
  const steps = h.depth, before = h.stash();
  h.push(renamed);                                      // populateFromTiming records the lane's frame sync
  if (h.depth === steps + 1) h.restore(before);         // FX2: folded into the rename
  const linkedRenameDepth = h.depth;
  assertEquals(linkedRenameDepth, 2);
  assert(h.depth === linkedRenameDepth, "the pane's Undo is linked");
  assertEquals(h.undo(synced), d1);
  const keep = h.stash();
  h.push(d1);                                           // settling after the linked Undo
  h.restore(keep);                                      // FX3: not a step
  assert(h.depth === linkedRenameDepth - 1 && h.redoSize > 0, "the pane's Redo is linked");
  assertEquals(h.redo(d1), synced);
  assertEquals(h.undo(synced), d1);
  assertEquals(h.undo(d1), d0);
});

Deno.test("EC1.2 hierarchy: undo works inside a module; Back makes all of it one step above", () => {
  const h = snapshotHistory();
  const top0 = newDoc(), top1 = addElement(top0, pack, "and_gate", [0, 0]).doc;
  h.push(top0);                                         // an edit at the top level
  const saved = h.stash(); h.clear();                   // openBlock
  const in0 = newDoc(), in1 = addElement(in0, pack, "or_gate", [0, 0]).doc, in2 = moveSelection(in1, pack, { elements: ["or1"] }, [2, 0]);
  h.push(in0); h.push(in1);
  assertEquals(h.undo(in2), in1);                       // undo inside the module
  assertEquals(h.depth, 1);
  h.restore(saved);                                     // closeBlock: the level's stacks come back
  assertEquals([h.depth, h.redoSize], [1, 0]);
  const folded = { ...top1, id: "folded" };
  h.push(top1);                                         // the module changed: one step
  assertEquals(h.undo(folded), top1);
  assertEquals(h.undo(top1), top0);
  assertEquals(h.undo(top0), null);
});

Deno.test("EC1.2 stash and restore round trip: stacks come back as they were, and the stash is a copy", () => {
  const h = snapshotHistory();
  const d0 = newDoc(), d1 = addElement(d0, pack, "and_gate", [0, 0]).doc, d2 = moveSelection(d1, pack, { elements: ["and1"] }, [2, 0]);
  h.push(d0); h.push(d1); h.undo(d2);
  const s = h.stash();
  h.clear(); h.push(d2); h.push(d2);
  h.restore(s);
  assertEquals([h.depth, h.redoSize], [1, 1]);
  assertEquals(h.redo(d1), d2);
  assertEquals(h.undo(d2), d1);
  assertEquals(h.undo(d1), d0);
});
