// SL2d3b: on-slide box handles (canvas.js): drag and resize write back through setBox, one undo step.
import { installCanvas } from "../src/canvas.js";
import { addBox, findBoxes } from "../src/boxes.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

function fake(md0) {
  const handlers = {}, style = {}, cls = new Set(), made = [];
  const el = { style, classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c) }, offsetWidth: 300, getBoundingClientRect: () => ({ left: 0, top: 0, right: 300, bottom: 100, width: 300, height: 100 }), closest: (s) => (s === ".sbox" ? el : null), getAttribute: () => null };
  const mk = () => { const h = { style: {}, attrs: {}, classList: { contains: (c) => c === "md-handle", add() {}, remove() {} }, setAttribute(k, v) { h.attrs[k] = v; }, getAttribute: (k) => h.attrs[k], remove() { made.splice(made.indexOf(h), 1); }, closest: () => null }; return h; };
  const inner = {
    defaultView: { addEventListener: (t, f) => { handlers[t] = f; }, removeEventListener() {}, focus() {} },
    querySelectorAll: (s) => (s === ".sbox" ? [el] : []),
    querySelector: () => null,
    createElement: () => mk(),
    body: { append: (h) => made.push(h) },
    fullscreenElement: null,
    documentElement: { style: {} },
  };
  const s = { md: md0, undo: 0, commits: 0, lives: 0, renders: 0 };
  const c = installCanvas({ inner, text: () => s.md, live: (t) => { s.md = t; s.lives++; }, commit: () => { s.commits++; }, render: () => { s.renders++; }, undo() {}, redo() {}, exportWindow() {}, changed() {}, label: "" });
  return { s, handlers, el, made, c, ev: (o) => ({ button: 0, clientX: 0, clientY: 0, preventDefault() {}, target: el, ...o }) };
}

Deno.test("dragging a box moves it: one write, one undo step", () => {
  const md = addBox("# A\n", 0, { x: 40, y: 60, w: 300, h: 100, text: "hi" }).text;
  const f = fake(md);
  f.handlers.mousedown(f.ev({ clientX: 10, clientY: 10 }));
  f.handlers.mousemove(f.ev({ clientX: 30, clientY: 25 }));
  f.handlers.mousemove(f.ev({ clientX: 50, clientY: 40 }));
  f.handlers.mouseup(f.ev({}));
  const b = findBoxes(f.s.md)[0];
  assert(b.x === 80 && b.y === 90 && b.w === 300 && b.h === 100, JSON.stringify(b));
  assert(f.s.lives === 1 && f.s.commits === 1 && f.s.renders === 1, JSON.stringify(f.s));
});
Deno.test("a corner handle resizes the box", () => {
  const md = addBox("# A\n", 0, { x: 40, y: 60, w: 300, h: 100, text: "hi" }).text;
  const f = fake(md);
  f.handlers.mousedown(f.ev({}));               // selects the box, shows four handles
  f.handlers.mouseup(f.ev({}));
  assert(f.made.length === 4, `handles: ${f.made.length}`);
  const se = f.made.find((h) => h.attrs["data-c"] === "se");
  f.handlers.mousedown(f.ev({ target: se, clientX: 300, clientY: 100 }));
  f.handlers.mousemove(f.ev({ clientX: 350, clientY: 120 }));
  f.handlers.mouseup(f.ev({}));
  const b = findBoxes(f.s.md)[0];
  assert(b.w === 350 && b.h === 120 && b.x === 40 && b.y === 60, JSON.stringify(b));
  assert(f.s.commits === 1, `commits ${f.s.commits}`);
});
Deno.test("a click without movement writes nothing", () => {
  const md = addBox("# A\n", 0, { x: 40, y: 60, w: 300, h: 100, text: "hi" }).text;
  const f = fake(md);
  f.handlers.mousedown(f.ev({})); f.handlers.mouseup(f.ev({}));
  assert(f.s.md === md && f.s.commits === 0, "unchanged");
});
Deno.test("box markup shown in a code fence is not counted, so the drag writes the real box", () => {
  const shown = '<div class="sbox" style="position:absolute;left:1px;top:2px;width:30px;height:40px">code</div>';
  for (const [f3, eol] of [["```", "\n"], ["~~~~", "\r\n"]]) {
    const head = ["# A", "", f3 + "html", shown, f3, ""].join(eol);
    const md = addBox(head, head.length, { x: 40, y: 60, w: 300, h: 100, text: "hi" }).text;
    assert(findBoxes(md).length === 1, `boxes ${findBoxes(md).length}`);
    const f = fake(md);
    f.handlers.mousedown(f.ev({})); f.handlers.mousemove(f.ev({ clientX: 10, clientY: 10 })); f.handlers.mouseup(f.ev({}));
    assert(f.s.md.startsWith(head), "fence unchanged");
    assert(findBoxes(f.s.md)[0].x === 50, "real box moved");
  }
});
