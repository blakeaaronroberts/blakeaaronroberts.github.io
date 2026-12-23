// SL2b2: image drag on the slide (one press-and-drag moves a picture), body auto-shrink (canvas.js fitSlides),
// free boxes survive the sanitiser (HTML-div boxes), and no colour literals in the editor source (tokens only).
import { installCanvas, fitSlides } from "../src/canvas.js";
import { boxHtml } from "../src/boxes.js";
import { sanitizeHtml } from "../src/deck.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

/** One image paragraph on line `line` of the Markdown, with just enough of a DOM for the canvas's pointer handlers. */
function fakeImage(md0, line = 0) {
  const handlers = {}, made = [], cls = new Set();
  const mkEl = (attrs = {}, extra = {}) => ({
    attrs, style: {}, offsetWidth: 200, offsetHeight: 100,
    classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c) },
    getAttribute: (k) => attrs[k] ?? null, setAttribute: (k, v) => { attrs[k] = v; },
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 200, bottom: 100, width: 200 }),
    remove() {}, closest: () => null, ...extra,
  });
  const para = mkEl({ "data-md": `${line}:${line}`, "data-md-kind": "paragraph" }, { querySelector: (s) => (s === "img" ? img : null) });
  const img = mkEl({}, { tagName: "IMG", closest: (sel) => (sel === "[data-md]" ? para : null) });
  const inner = {
    defaultView: { addEventListener: (t, f) => { handlers[t] = f; }, removeEventListener() {}, focus() {}, getComputedStyle: () => ({ fontSize: "30px" }) },
    querySelectorAll: () => [],
    querySelector: (s) => (s === `[data-md^="${line}:"]` ? para : null),
    createElement: () => mkEl(),
    body: { append: (h) => made.push(h) },
    fullscreenElement: null,
    documentElement: { style: {} },
  };
  const s = { md: md0, commits: 0 };
  const c = installCanvas({
    inner, label: "Block", text: () => s.md, live: (t) => { s.md = t; }, commit: () => { s.commits++; },
    render() {}, undo: () => { s.undos = (s.undos ?? 0) + 1; }, redo() {}, exportWindow() {}, changed() {},
  });
  const ev = (target, x, y) => ({ button: 0, clientX: x, clientY: y, target, preventDefault() {} });
  return { s, c, img, handlers, ev };
}

Deno.test("SL2b: press and drag a picture moves it in one gesture, one undo step", () => {
  const f = fakeImage("![alt](a.png)\n");
  f.handlers.mousedown(f.ev(f.img, 10, 10));
  f.handlers.mousemove(f.ev(f.img, 40, 30));
  f.handlers.mouseup(f.ev(f.img, 40, 30));
  assert(f.s.md === "![x:30 y:20 alt](a.png)\n", f.s.md);
  assert(f.s.commits === 1, `commits ${f.s.commits}`);
});

Deno.test("SL2b: a press without a move writes nothing but selects the picture", () => {
  const f = fakeImage("![alt](a.png)\n");
  f.handlers.mousedown(f.ev(f.img, 10, 10));
  f.handlers.mouseup(f.ev(f.img, 10, 10));
  assert(f.s.md === "![alt](a.png)\n", f.s.md);
  assert(f.s.commits === 0, "no undo step");
  assert(f.c.selected?.start === 0, "selected");
});

// code2 finding 3: Ctrl+Z with focus on the slide (not a text field) takes the store's undo, not the browser's.
Deno.test("SL2b: Ctrl+Z on the slide canvas takes the store undo (code2 finding 3)", () => {
  const f = fakeImage("![alt](a.png)\n");
  const key = (over) => ({ key: "z", ctrlKey: true, shiftKey: false, altKey: false, target: f.img, preventDefault() {}, stopPropagation() {}, ...over });
  f.handlers.keydown(key({}));
  assert(f.s.undos === 1, `undo calls ${f.s.undos}`);
  f.handlers.keydown(key({ shiftKey: true }));   // Ctrl+Shift+Z is redo: not an undo
  assert(f.s.undos === 1, "redo is not undo");
});

Deno.test("SL2b: body auto-shrink shrinks overflowing slides, never grows, floors at half", () => {
  const sec = (h) => ({ scrollHeight: h, clientHeight: 720, style: { removeProperty() { this.fontSize = undefined; } } });
  const over = sec(900), fits = sec(500), huge = sec(5000);
  const inner = { defaultView: { getComputedStyle: () => ({ fontSize: "30px" }) }, querySelectorAll: () => [over, fits, huge] };
  fitSlides(inner);
  assert(Math.abs(parseFloat(over.style.fontSize) - 24) < 0.01, `over ${over.style.fontSize}`);
  assert(fits.style.fontSize === undefined, "fits: untouched");
  assert(Math.abs(parseFloat(huge.style.fontSize) - 15) < 0.01, `floor ${huge.style.fontSize}`);
});

Deno.test("SL2b: a free box's div survives the sanitiser unchanged", () => {
  const h = boxHtml({ x: 40, y: 60, w: 300, h: 120, text: "a < b" });
  assert(sanitizeHtml(h) === h, sanitizeHtml(h));
});

Deno.test("SL2b: no colour literals in the slides editor source (tokens only)", () => {
  const dir = new URL("../src/", import.meta.url);
  const hits = [];
  for (const e of Deno.readDirSync(dir)) {
    if (!e.isFile || !e.name.endsWith(".js")) continue;
    const src = Deno.readTextFileSync(new URL(e.name, dir));
    for (const m of src.match(/["'`]#[0-9a-fA-F]{3,8}["'`]/g) ?? []) hits.push(`${e.name}: ${m}`);
  }
  assert(hits.length === 0, hits.join("; "));
});
