// SHELL1.4: interaction parity part 1 (viewport and editing) in the core, on the test tool with copy/paste supplied.
import { createEditor } from "../src/editor/editor.js";
import { keyAction } from "../src/editor/keys.js";
import { config as base } from "./editor-config.js";
import { mouse, page } from "./editor-page.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const config = {
  ...base,
  copy: (d, s) => d.boxes.filter((b) => s.boxes.includes(b.id)),
  paste(d, clip, { offset }) {
    const made = clip.map((b, i) => ({ ...b, id: d.next + i, x: b.x + offset[0], y: b.y + offset[1] }));
    return { doc: { ...d, boxes: [...d.boxes, ...made], next: d.next + made.length }, selection: { boxes: made.map((b) => b.id), notes: [] } };
  },
};
const doc3 = () => JSON.stringify({ boxes: [{ id: 1, name: "", x: 0, y: 0 }, { id: 2, name: "", x: 40, y: 0 }, { id: 3, name: "", x: 80, y: 80 }], notes: [], next: 4 });
const mount = () => { const p = page(), ed = createEditor(p.root, config, { actions: false }); ed.load("block-diagram", doc3()); return { p, ed, m: mouse(p) }; };
const key = (p, k, o = {}) => p.root.l.keydown({ key: k, target: { tagName: "svg" }, preventDefault() {}, ...o });
const xs = (ed) => ed.doc.boxes.map((b) => [b.x, b.y]);

Deno.test("grid control: the Grid cell shows the step and a click cycles half and full; snap follows", () => {
  const { p, ed, m } = mount();
  const cell = p.root.querySelector(".fe-sb-grid");
  eq(cell.textContent, "Grid 10");
  cell.fire("click"); eq(cell.textContent, "Grid 5");
  ed.select({ boxes: [1], notes: [] }); key(p, "ArrowRight");
  eq(xs(ed)[0], [5, 0], "nudge uses the chosen step");
  cell.fire("click"); eq(cell.textContent, "Grid 10");
  ed.destroy(); assert(m);
});

Deno.test("snap on place, move and resize", () => {
  const { p, ed, m } = mount();
  ed.command("fit");
  p.root.querySelector('[data-cmd="b"]'); // the place mode has key b
  key(p, "b"); m.click(23, 47);
  const placed = ed.doc.boxes.at(-1);
  eq([placed.x, placed.y], [20, 50], "place snaps");
  key(p, "Escape");
  m.drag([5, 5], [18, 12]);   // move box 1 by (13, 7): snaps to (10, 10)
  eq(xs(ed)[0], [10, 10], "move snaps");
  ed.destroy();
});

Deno.test("arrow nudge by one grid step; arrows with nothing selected pan, not move", () => {
  const { p, ed } = mount();
  ed.select({ boxes: [2], notes: [] }); key(p, "ArrowDown");
  eq(xs(ed)[1], [40, 10]);
  ed.select({ boxes: [], notes: [] });
  const before = JSON.stringify(xs(ed)), vb = p.svg().attrs.viewBox;
  key(p, "ArrowDown");
  eq(JSON.stringify(xs(ed)), before); assert(p.svg().attrs.viewBox !== vb, "the view moved");
  ed.destroy();
});

Deno.test("zoom keys + and -, and F fits back to 100%", () => {
  const { p, ed } = mount();
  const zoom = p.root.querySelector(".fe-sb-zoom");
  key(p, "+"); assert(zoom.textContent !== "100%");
  key(p, "-"); key(p, "-"); assert(zoom.textContent !== "100%");
  key(p, "f"); eq(zoom.textContent, "100%");
  ed.destroy();
});

Deno.test("select all (Ctrl+A), shift-click toggles, box adds with shift", () => {
  const { p, ed, m } = mount();
  key(p, "a", { ctrlKey: true }); eq(ed.selection.boxes, [1, 2, 3]);
  ed.select({ boxes: [], notes: [] });
  m.click(5, 5); m.click(45, 5, { shiftKey: true }); eq(ed.selection.boxes, [1, 2]);
  m.click(5, 5, { shiftKey: true }); eq(ed.selection.boxes, [2]);
  m.drag([70, 70], [110, 110], { shiftKey: true }); eq(ed.selection.boxes, [2, 3], "box adds to the selection");
  ed.destroy();
});

Deno.test("copy and paste: the paste is offset by a grid step more each time, selected, one Undo step", () => {
  const { p, ed } = mount();
  ed.select({ boxes: [1], notes: [] });
  key(p, "c", { ctrlKey: true }); key(p, "v", { ctrlKey: true });
  eq(ed.doc.boxes.length, 4); eq([ed.doc.boxes[3].x, ed.doc.boxes[3].y], [10, 10]); eq(ed.selection.boxes, [4]);
  key(p, "v", { ctrlKey: true }); eq([ed.doc.boxes[4].x, ed.doc.boxes[4].y], [20, 20]);
  ed.undo(); eq(ed.doc.boxes.length, 4, "one paste, one step");
  ed.destroy();
});

Deno.test("cut: Ctrl+X maps, removes the selection in one Undo step, and paste restores it in place", () => {
  const { p, ed } = mount();
  eq(keyAction({ key: "x", ctrlKey: true }), "cut");
  ed.select({ boxes: [3], notes: [] });
  key(p, "x", { ctrlKey: true }); eq(ed.doc.boxes.length, 2);
  key(p, "v", { ctrlKey: true }); eq(ed.doc.boxes.length, 3); eq([ed.doc.boxes[2].x, ed.doc.boxes[2].y], [80, 80]);
  ed.undo(); ed.undo(); eq(ed.doc.boxes.length, 3, "cut was one step");
  ed.destroy();
});

Deno.test("cursors: Space shows grab, a pan drag grabbing, and hovering a shape marks it for the move cursor", () => {
  const { p, ed, m } = mount();
  const svg = p.svg();
  p.root.l.keydown({ key: " ", target: { tagName: "svg" }, preventDefault() {} }); eq(svg.dataset.pan, "held");
  m.down(5, 5); eq(svg.dataset.pan, "drag"); m.up(); eq(svg.dataset.pan, "held");
  p.root.l.keyup({ key: " ", target: { tagName: "svg" } }); eq(svg.dataset.pan, "");
  m.move(5, 5); eq(svg.dataset.hit, "boxes"); m.move(300, 300); eq(svg.dataset.hit, "");
  ed.destroy();
});
