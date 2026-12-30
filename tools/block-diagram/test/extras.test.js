// BDHOT1 step 5: Ctrl+D duplicate, double-click rename, alignment guides, the starter example.
import * as D from "../src/doc.js";
import { config, STRINGS } from "../src/config.js";
import { starter } from "../src/starter.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { config as plain } from "../../shared/test/editor-config.js";
import { client, mouse, page, ptr } from "../../shared/test/editor-page.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

/** a at (0,0) and b at (200,0), both 60 by 60, joined; `at` moves b. */
function two(at = [200, 0]) {
  let doc = D.newDoc("T"), a, b, e;
  ({ doc, id: a } = D.addBlock(doc, "square", [0, 0], [3, 3])); ({ doc, id: b } = D.addBlock(doc, "square", at, [3, 3]));
  ({ doc, id: e } = D.addEdge(doc, { block: a, port: "@e3" }, { block: b, port: "@w3" }));
  return { doc, a, b, e };
}
const mounted = (doc) => { const p = page(), ed = createEditor(p.root, config, { actions: false, className: "bd" }); if (doc) ed.load("block-diagram", D.serialize(doc)); return { p, m: mouse(p), ed }; };
const key = (p, k, o = {}) => { let stopped = false; p.root.l.keydown({ key: k, target: { tagName: "svg" }, preventDefault() { stopped = true; }, ...o }); return stopped; };
const once = ({ p, m }, x, y, o) => { m.down(x, y, o); p.svg().l.pointerup(ptr(...client(p, x, y), o)); };
const twice = (t, x, y, o) => { once(t, x, y, o); once(t, x, y, o); };   // no dblclick event: a real browser sends none here
const overlay = (p) => p.svg().querySelector(".fe-overlay").innerHTML;
const guides = (p) => overlay(p).match(/class="fe-guide"/g)?.length ?? 0;

Deno.test("Ctrl+D duplicates the selected blocks and the arrows between them, one Undo step, and leaves the clipboard alone", () => {
  const { doc, a, b } = two(), { p, ed } = mounted(D.setBlockField(doc, a, "name", "CPU"));
  ed.select({ block: [b], edge: [] }); key(p, "c", { ctrlKey: true });
  ed.select({ block: [a, b], edge: [] });
  assert(key(p, "d", { ctrlKey: true }), "the browser's own Ctrl+D is stopped");
  eq([ed.doc.blocks.length, ed.doc.edges.length], [4, 2]);
  eq([ed.doc.blocks[2].name, ed.doc.blocks[2].x, ed.doc.blocks[2].y], ["CPU", D.GRID, D.GRID]);
  eq(ed.selection, { block: ed.doc.blocks.slice(2).map((x) => x.id), edge: [ed.doc.edges[1].id] }, "the copy is selected");
  key(p, "d", { ctrlKey: true }); eq([ed.doc.blocks.length, ed.doc.blocks[4].x], [6, 2 * D.GRID], "again: from the copy");
  ed.undo(); ed.undo(); eq(ed.doc.blocks.length, 2, "one step each");
  key(p, "v", { ctrlKey: true }); eq(ed.doc.blocks.length, 3, "Paste still gives what was copied");
  ed.destroy();
});

Deno.test("Ctrl+D with no block selected changes nothing and says why; an editor without duplicate leaves the key alone", () => {
  const { doc, e } = two(), { p, ed } = mounted(doc);
  for (const s of [{ block: [], edge: [] }, { block: [], edge: [e] }]) {
    ed.select(s); assert(key(p, "d", { ctrlKey: true }));
    eq([ed.doc.blocks.length, ed.doc.edges.length, ed.canUndo], [2, 1, false]);
    assert(p.status().textContent.includes(STRINGS.duplicateNone), "says why");
  }
  ed.destroy();
  const q = page(), other = createEditor(q.root, plain, { actions: false });
  assert(!key(q, "d", { ctrlKey: true }), "not taken"); other.destroy();
});

Deno.test("a duplicated arrow does not share the interface of the first", () => {
  const { doc, a, b, e } = two(), { p, ed } = mounted(D.setEdgeInterface(doc, e, "IF-1"));
  ed.select({ block: [a, b], edge: [] }); key(p, "d", { ctrlKey: true });
  eq(ed.doc.edges.map((x) => x.interfaceId ?? null), ["IF-1", null]); ed.destroy();
});

Deno.test("a double-click on a block puts the cursor in its name; the edit is one Undo step", () => {
  const { doc, a } = two(), t = mounted(doc), { p, ed } = t;
  twice(t, 30, 30);
  eq(ed.selection, { block: [a], edge: [] });
  const f = p.docs.activeElement; eq(f?.dataset.field, "name");
  f.value = "ADC"; f.fire("change");
  eq(D.block(ed.doc, a).name, "ADC"); ed.undo(); eq(D.block(ed.doc, a).name, ""); assert(!ed.canUndo, "the double-click itself is no edit");
  ed.destroy();
});

Deno.test("a double-click on an arrow goes to its label, on a free end's name to that name", () => {
  const { doc, a, e } = two(), t = mounted(doc);
  twice(t, 130, 30); eq(t.ed.selection.edge, [e]); eq(t.p.docs.activeElement?.dataset.field, "label"); t.ed.destroy();
  const open = D.addEdge(doc, { block: a, port: "@s3" }, { at: [30, 160], name: "USB" }), o = mounted(open.doc);
  o.ed.select({ block: [], edge: [] }); twice(o, 30, 170);
  eq(o.ed.selection.edge, [open.id]); eq(o.p.docs.activeElement?.dataset.field, "freeName"); o.ed.destroy();
});

Deno.test("no rename from empty canvas, in Connect, or with Shift", () => {
  const { doc } = two(), t = mounted(doc), field = () => t.p.docs.activeElement?.dataset?.field;
  twice(t, 130, 200); eq(field(), undefined);
  twice(t, 30, 30, { shiftKey: true }); eq(field(), undefined);
  key(t.p, "w"); twice(t, 30, 30); eq(field(), undefined);
  key(t.p, "Escape"); key(t.p, "Escape"); once(t, 30, 30); once(t, 230, 30); eq(field(), undefined, "two places");
  t.ed.destroy();
});

Deno.test("guides show while a block lines up with another, and go at the drop", () => {
  const { doc, b } = two([200, 100]), { p, m, ed } = mounted(doc);
  m.down(230, 130); m.move(230, 190); eq(guides(p), 0, "in line with nothing");
  m.move(230, 30); eq(guides(p), 3, "top, middle and bottom"); assert(overlay(p).includes("stroke-dasharray"), "dashed, not colour alone");
  m.up(); eq(guides(p), 0); eq([D.block(ed.doc, b).x, D.block(ed.doc, b).y], [200, 0]);
  ed.undo(); eq(D.block(ed.doc, b).y, 100); assert(!ed.canUndo, "one step"); ed.destroy();
});

Deno.test("a block near a line that is off the grid is pulled onto it; Esc drops the guides", () => {
  const { doc, a, b } = two([200, 100]), off = D.moveBlock(doc, a, 0, 4), { p, m, ed } = mounted(off);
  m.down(230, 130); m.move(230, 33); eq(D.block(ed.doc, b).y, 4); eq(guides(p), 3);
  key(p, "Escape"); eq(guides(p), 0); eq(D.block(ed.doc, b).y, 100); ed.destroy();
});

Deno.test("blocks that move together are no guide for each other; a dragged label shows none", () => {
  const { doc, a, b, e } = two(), t = mounted(D.setEdgeLabel(doc, e, { text: "bus" }));
  t.ed.select({ block: [a, b], edge: [] }); t.m.down(30, 30); t.m.move(30, 80); eq(guides(t.p), 0); t.m.up();
  t.ed.destroy();
});

Deno.test("the starter: a small valid diagram with an open arrow, keeping the title", () => {
  const d = starter(D.newDoc("Mine"));
  eq(d.title, "Mine"); eq(d.blocks.length, 4); eq(d.edges.length, 4); eq(d.edges.filter(D.freeSide).length, 1);
  assert(d.blocks.every((b) => b.name), "every block is named");
  for (const e of d.edges.slice(0, 3)) eq(D.edgePath(d, e).length, 2, "a straight arrow");
  eq(D.serialize(D.parse(D.serialize(d))), D.serialize(d));
});

Deno.test("an empty diagram offers the starter; one Undo step takes it back; not offered while a tool is on", () => {
  const { p, ed } = mounted(), b = p.root.querySelector('[data-cmd="starter"]'), empty = p.root.querySelector(".fe-empty");
  assert(b && !b.hidden && !empty.hidden); eq(b.textContent, STRINGS.starter);
  key(p, "w"); assert(b.hidden, "a click on the canvas is the tool's"); key(p, "Escape"); assert(!b.hidden);
  page.click(b);
  eq(ed.doc.blocks.length, 4); assert(empty.hidden, "gone"); assert(p.docs.activeElement === p.svg(), "keys still work");
  ed.undo(); eq(ed.doc.blocks.length, 0); assert(!empty.hidden && !ed.canUndo); ed.destroy();
});
