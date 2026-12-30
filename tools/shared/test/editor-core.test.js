// EC1.7: keys, store, exports and createEditor, on a minimal DOM stand-in. No browser, no MathJax.
import { keyAction, bindKeys } from "../src/editor/keys.js";
import { createStore } from "../src/editor/store.js";
import { createExports } from "../src/editor/exports.js";
import { createEditor } from "../src/editor/editor.js";
import { config, mount, newDoc } from "./editor-config.js";
import { page, client, ptr } from "./editor-page.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

// ---- keys ----
const K = (key, o = {}) => ({ key, ...o });
Deno.test("keyAction maps the shared keys", () => {
  eq(keyAction(K("z", { ctrlKey: true })), "undo");
  eq(keyAction(K("Z", { ctrlKey: true, shiftKey: true })), "redo");
  eq(keyAction(K("y", { metaKey: true })), "redo");
  for (const [k, a] of [["c", "copy"], ["v", "paste"], ["a", "selectAll"], ["s", "save"]]) eq(keyAction(K(k, { ctrlKey: true })), a);
  for (const [k, a] of [["Delete", "delete"], ["Backspace", "delete"], ["Escape", "escape"], ["+", "zoomIn"], ["=", "zoomIn"], ["-", "zoomOut"], ["f", "fit"], ["F", "fit"]]) eq(keyAction(K(k)), a, k);
  eq(keyAction(K("f", { ctrlKey: true })), null, "Ctrl+F is the browser's");
  eq(keyAction(K("b")), null, "letters belong to the tool");
});
Deno.test("arrows move what is selected, or pan 40 px", () => {
  eq(keyAction(K("ArrowLeft"), { selected: true }), { action: "move", dir: [-1, 0] });
  eq(keyAction(K("ArrowDown"), { selected: false }), { action: "pan", by: [0, 40] });
});

function target() {
  const l = {};
  return { l, addEventListener: (t, f) => (l[t] = f), removeEventListener: (t) => delete l[t] };
}
Deno.test("bindKeys: actions, letters, form controls, Space held, stop", () => {
  const t = target(), got = [], space = [];
  const stop = bindKeys(t, { handle: (a) => got.push(a), letter: (e) => got.push(`letter ${e.key}`), space: (h) => space.push(h) });
  let prevented = 0;
  const ev = (key, o = {}) => ({ key, target: { tagName: "svg" }, preventDefault: () => prevented++, ...o });
  t.l.keydown(ev("Delete")); t.l.keydown(ev("b")); t.l.keydown(ev("Delete", { target: { tagName: "INPUT" } }));
  t.l.keydown(ev(" ")); t.l.keyup(ev(" "));
  eq(got, ["delete", "letter b"]); eq(space, [true, false]); eq(prevented, 2);
  stop(); assert(!t.l.keydown && !t.l.keyup);
});

// ---- store ----
function clock() {
  let n = 0; const due = new Map();
  return { setTimeout: (f, ms) => { due.set(++n, [f, ms]); return n; }, clearTimeout: (id) => due.delete(id), due, fire: () => { for (const [id, [f]] of [...due]) { due.delete(id); f(); } } };
}
Deno.test("store: debounced 800 ms, last text wins, flush writes now, failure reported once", () => {
  const timers = clock(), written = [], fails = [];
  let broken = false;
  const storage = () => ({ setItem: (k, v) => { if (broken) throw new Error("full"); written.push([k, v]); }, getItem: () => "kept" });
  const s = createStore({ key: "k", storage, timers, onFail: (e) => fails.push(e.message) });
  s.schedule("a"); s.schedule(() => "b");
  eq([timers.due.size, [...timers.due.values()][0][1]], [1, 800]);
  eq(written, []); timers.fire(); eq(written, [["k", "b"]]);
  s.schedule("c"); s.flush(); eq(written.at(-1), ["k", "c"]); eq(timers.due.size, 0);
  broken = true; s.schedule("d"); s.flush(); s.schedule("e"); s.flush();
  eq(fails, ["full"]); eq(s.read(), "kept");
  eq(createStore({ timers }).read(), null, "no key: nothing kept");
});
Deno.test("store: pagehide and hidden flush; visible does not", () => {
  const timers = clock(), written = [];
  const s = createStore({ key: "k", timers, storage: () => ({ setItem: (k, v) => written.push(v) }) });
  const win = target(), doc = { ...target(), visibilityState: "visible" };
  const detach = s.attach(win, doc);
  s.schedule("a"); doc.l.visibilitychange(); eq(written, []);
  doc.visibilityState = "hidden"; doc.l.visibilitychange(); eq(written, ["a"]);
  s.schedule("b"); win.l.pagehide(); eq(written, ["a", "b"]);
  detach(); assert(!win.l.pagehide && !doc.l.visibilitychange);
});

Deno.test("store: onWrite hears every write, after onFail; a text that cannot be made counts as a failed write", () => {
  const timers = { setTimeout: (f) => f, clearTimeout() {} }, seen = [];
  let refuse = false;
  const s = createStore({ key: "k", timers, onFail: () => seen.push("fail"), onWrite: (ok) => seen.push(ok), storage: () => ({ setItem: () => { if (refuse) throw new Error("full"); } }) });
  s.schedule("a"); s.flush(); refuse = true; s.schedule("b"); s.flush(); s.schedule("c"); s.flush();
  s.schedule(() => { throw new Error("no text"); }); s.flush(); s.flush();
  eq(seen, [true, "fail", false, false, false]);
});

// ---- exports ----
Deno.test("exports wait for the typeset queue, refuse untypeset text, and fill the project", async () => {
  const order = [];
  let left = 1, d = { v: 1 };
  const x = createExports({ svg: (doc) => (order.push("svg"), `<svg>${doc.v}</svg>`), latex: () => "tex", projectFiles: () => [{ path: "d.json", role: "diagram", data: "{}" }] }, {
    ready: async () => { order.push("ready"); await Promise.resolve(); order.push("queue idle"); }, doc: () => d, untypeset: () => left, name: () => "t",
  });
  eq(Object.keys(x.formats).sort(), ["latex", "png", "svg"]);
  let msg = ""; try { await x.formats.svg(); } catch (e) { msg = e.message; }
  assert(/1 label could not be typeset/.test(msg), msg);
  left = 0; order.length = 0;
  eq(await x.formats.svg(), "<svg>1</svg>"); eq(order, ["ready", "queue idle", "svg"]);
  const { manifest, bytes } = await x.project();
  eq(manifest.files.map((f) => f.path), ["d.json"]); assert(bytes.length > 50);
});

// ---- the editor ----
const mounted = (options = {}, cfg = config) => { const p = page(); return { p, ed: createEditor(p.root, cfg, { actions: false, ...options }) }; };

Deno.test("a mode places a box (snapped), one Undo removes it, Redo puts it back", () => {
  const { p, ed } = mounted();
  p.root.l.keydown({ key: "b", target: { tagName: "svg" }, preventDefault() {} });
  p.svg().l.pointerdown(ptr(...client(p, 33, 47)));
  eq(ed.doc.boxes.length, 1); eq([ed.doc.boxes[0].x % 10, ed.doc.boxes[0].y % 10], [0, 0]);
  ed.undo(); eq(ed.doc.boxes.length, 0); ed.redo(); eq(ed.doc.boxes.length, 1);
});

const seeded = () => {
  const m = mounted();
  m.ed.load("block-diagram", JSON.stringify({ boxes: [{ id: 1, name: "", x: 10, y: 10 }, { id: 2, name: "", x: 60, y: 60 }], notes: [{ id: 3, x: 80, y: 20 }], next: 4 }));
  return m;
};

Deno.test("click selects, drag moves selection as ONE Undo step, Escape clears, Delete removes", () => {
  const { p, ed } = seeded(), s = p.svg();
  const down = (wx, wy, o) => s.l.pointerdown(ptr(...client(p, wx, wy), o)), move = (wx, wy) => s.l.pointermove(ptr(...client(p, wx, wy))), up = () => s.l.pointerup({});
  down(15, 15); up(); eq(ed.selection.boxes, [1]);
  down(15, 15); move(25, 15); move(35, 25); up();
  eq([ed.doc.boxes[0].x, ed.doc.boxes[0].y], [30, 20], "moved by the snapped delta");
  ed.undo(); eq([ed.doc.boxes[0].x, ed.doc.boxes[0].y], [10, 10], "one Undo for the whole drag");
  down(15, 15, { shiftKey: true }); up(); eq(ed.selection.boxes, [], "Shift toggles");
  down(15, 15); up(); down(65, 65, { shiftKey: true }); up(); eq(ed.selection.boxes, [1, 2]);
  p.root.l.keydown({ key: "Delete", target: { tagName: "svg" }, preventDefault() {} }); eq(ed.doc.boxes.length, 0);
  ed.undo(); eq(ed.doc.boxes.length, 2);
  p.root.l.keydown({ key: "Escape", target: { tagName: "svg" }, preventDefault() {} }); eq(ed.selection.boxes, []);
});

Deno.test("box select unions with Shift; arrows move the selection by the grid; nothing selected pans", () => {
  const { p, ed } = seeded(), s = p.svg();
  const at = (wx, wy) => client(p, wx, wy);
  s.l.pointerdown(ptr(...at(0, 0))); s.l.pointermove(ptr(...at(50, 50))); s.l.pointerup({});
  eq([ed.selection.boxes, ed.selection.notes], [[1], []]);
  s.l.pointerdown(ptr(...at(55, 5), { shiftKey: true })); s.l.pointermove(ptr(...at(95, 40))); s.l.pointerup({});
  eq([ed.selection.boxes, ed.selection.notes], [[1], []], "a note is inside only if its 20 px square is");
  const key = (k) => p.root.l.keydown({ key: k, target: { tagName: "svg" }, preventDefault() {} });
  key("ArrowRight"); eq(ed.doc.boxes[0].x, 20);
  ed.undo();
  key("Escape"); const before = s.attrs.viewBox; key("ArrowRight"); assert(s.attrs.viewBox !== before, "the view panned");
  eq(ed.doc.boxes[0].x, 10);
});

Deno.test("load does not echo; edits report; save round-trips; a wrong format throws", () => {
  const { ed } = mounted(), seen = [];
  ed.on("change", (e) => seen.push(e.text));
  ed.load("block-diagram", JSON.stringify({ boxes: [], notes: [], next: 1 })); eq(seen, []);
  ed.commit({ ...ed.doc, next: 2 }); eq(seen.length, 1);
  eq(JSON.parse(ed.save("block-diagram")).next, 2);
  let msg = ""; try { ed.load("circuit", "{}"); } catch (e) { msg = e.message; } assert(/does not load/.test(msg));
  assert(ed.commands().includes("undo") && ed.panes().some((x) => x.title === "Selection"));
});

Deno.test("the pane edit is one Undo step; storage is written on flush and read back at mount", () => {
  const writes = {}, store = { setItem: (k, v) => (writes[k] = v), getItem: (k) => writes[k] ?? null };
  globalThis.localStorage ??= store;
  const real = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { value: store, configurable: true });
  try {
    const { p, ed } = mounted({ storage: "t/" });
    ed.commit({ ...newDoc(), boxes: [{ id: 1, name: "", x: 0, y: 0 }], next: 2 });
    ed.select({ boxes: [1], notes: [] });
    p.pane().l.change({ target: { dataset: { field: "name" }, value: "A" } });
    eq(ed.doc.boxes[0].name, "A"); ed.undo(); eq(ed.doc.boxes[0].name, "");
    ed.destroy();   // flushes
    assert(JSON.parse(writes["t/block-diagram"]).boxes.length === 1);
    eq(mounted({ storage: "t/" }).ed.doc.boxes.length, 1, "read back");
  } finally { if (real) Object.defineProperty(globalThis, "localStorage", real); }
});

Deno.test("onField may return {doc, selection}: the selection is set after the edit; a bare doc still works", () => {
  const { p, ed } = mounted();
  ed.commit({ ...newDoc(), boxes: [{ id: 1, name: "", x: 0, y: 0 }, { id: 2, name: "", x: 50, y: 0 }], next: 3 });
  ed.select({ boxes: [1], notes: [] });
  const real = config.onField;
  config.onField = (d, name, value, s) => ({ doc: real(d, name, value, s), selection: { boxes: [2], notes: [] } });
  try { p.pane().l.change({ target: { dataset: { field: "name" }, value: "A" } }); } finally { config.onField = real; }
  eq(ed.doc.boxes[0].name, "A"); eq(ed.selection.boxes, [2], "the returned selection");
  ed.undo(); eq(ed.doc.boxes[0].name, "", "one Undo step");
  ed.select({ boxes: [1], notes: [] });
  p.pane().l.change({ target: { dataset: { field: "name" }, value: "B" } });
  eq(ed.doc.boxes[0].name, "B"); eq(ed.selection.boxes, [1], "the bare form leaves the selection");
});

Deno.test("destroy removes every listener and empties the root", () => {
  const { p, ed } = mounted(), s = p.svg();
  ed.destroy();
  eq(Object.keys(s.l), []); eq(Object.keys(p.root.l), []); eq(p.root.children.length, 0);
  ed.destroy();
});

Deno.test("the adapter mounts and refuses a format it does not list", () => {
  const p = page(), tool = mount(p.root);
  let msg = ""; try { tool.load("circuit", "{}"); } catch (e) { msg = e.message; } assert(/does not load/.test(msg), msg);
  eq(tool.load("block-diagram", JSON.stringify(newDoc())), { shown: true });
});

Deno.test("BUG41: canUndo and canRedo follow the history", () => {
  const { p, ed } = mounted();
  eq([ed.canUndo, ed.canRedo], [false, false]);
  p.root.l.keydown({ key: "b", target: { tagName: "svg" }, preventDefault() {} });
  p.svg().l.pointerdown(ptr(...client(p, 33, 47)));
  eq([ed.canUndo, ed.canRedo], [true, false]);
  ed.undo(); eq([ed.canUndo, ed.canRedo], [false, true]);
});

/** Run f with a stand-in localStorage holding `kept`; `full` refuses every write. */
function withStorage(kept, f, full = false) {
  const real = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const store = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { if (full) throw new Error("full"); kept[k] = v; } };
  Object.defineProperty(globalThis, "localStorage", { value: store, configurable: true });
  try { f(kept); } finally { if (real) Object.defineProperty(globalThis, "localStorage", real); else delete globalThis.localStorage; }
}
const oneBox = () => ({ ...newDoc(), boxes: [{ id: 1, name: "", x: 0, y: 0 }], next: 2 });

Deno.test("a saved document that will not open is kept under another key and said; the next edit does not lose it", () => {
  withStorage({ "t/block-diagram": "{not a file" }, (kept) => {
    const { p, ed } = mounted({ storage: "t/" });
    eq(ed.doc.boxes.length, 0);
    assert(p.status().textContent.includes("t/block-diagram.unreadable"), p.status().textContent);
    ed.commit(oneBox()); ed.destroy();
    eq(kept["t/block-diagram.unreadable"], "{not a file"); eq(JSON.parse(kept["t/block-diagram"]).boxes.length, 1);
    kept["t/block-diagram"] = "{another"; mounted({ storage: "t/" }).ed.destroy(); mounted({ storage: "t/" }).ed.destroy();
    eq([kept["t/block-diagram.unreadable"], kept["t/block-diagram.unreadable-2"], kept["t/block-diagram.unreadable-3"]], ["{not a file", "{another", undefined], "no copy is replaced, none is made twice");
  });
});

Deno.test("no room for the copy: the saved text stays as it was, nothing is written over it, and the message says so", () => {
  const kept = { "t/block-diagram": "{not a file" };
  withStorage(kept, () => {
    const { p, ed } = mounted({ storage: "t/" });
    assert(p.status().textContent.includes("no copy"), p.status().textContent);
    Object.defineProperty(globalThis, "localStorage", { value: { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } }, configurable: true });
    ed.commit(oneBox()); ed.destroy(); eq(kept, { "t/block-diagram": "{not a file" });
  }, true);
});
