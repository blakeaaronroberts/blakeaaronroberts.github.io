// EC1.8: the Block Diagram's configuration of the shared editor core, on a DOM stand-in. No browser, no MathJax.
import * as D from "../src/doc.js";
import { config } from "../src/config.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { client, mouse, page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

const mounted = (options = {}) => { const p = page(); return { p, m: mouse(p), ed: createEditor(p.root, config, { actions: false, className: "bd", ...options }) }; };
const key = (p, k) => p.root.l.keydown({ key: k, target: { tagName: "svg" }, preventDefault() {} });

/** Two blocks, one port on each, ready to join: a at (0,0), b at (200,0), both 60 by 60. */
function twoBlocks() {
  let doc = D.newDoc("T"), a, b, pa, pb;
  ({ doc, id: a } = D.addBlock(doc, "square", [0, 0], [3, 3])); ({ doc, id: b } = D.addBlock(doc, "square", [200, 0], [3, 3]));
  ({ doc, port: pa } = D.addPort(doc, a, "e", 0.5)); ({ doc, port: pb } = D.addPort(doc, b, "w", 0.5));
  return { doc, a, b, pa, pb };
}
const load = (ed, doc) => ed.load("block-diagram", D.serialize(doc));
const sel = (ed) => ed.selection;

Deno.test("the saved diagram keeps its storage key from before the core: the prefix and \"source\"", () => {
  const writes = {}, store = { setItem: (k, v) => (writes[k] = v), getItem: (k) => writes[k] ?? null };
  const real = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { value: store, configurable: true });
  try {
    const { doc } = twoBlocks();
    writes["block-diagram/source"] = D.serialize(doc);   // what the old editor wrote
    const { ed } = mounted({ storage: "block-diagram/" });
    eq(ed.doc.blocks.length, 2, "an old save is read back");
    ed.commit(D.addBlock(ed.doc, "circle", [0, 100]).doc);
    ed.destroy();   // flushes
    eq(Object.keys(writes), ["block-diagram/source"], "no other key");
    eq(JSON.parse(writes["block-diagram/source"]).blocks.length, 3);
    assert(config.format.storageName === "source" && config.format.id === "block-diagram");
  } finally { if (real) Object.defineProperty(globalThis, "localStorage", real); else delete globalThis.localStorage; }
});

Deno.test("hits: a block body with 4 px of margin, an edge by its line and its label, blocks before edges", () => {
  const { doc, a, b, pa, pb } = twoBlocks();
  const e = D.addEdge(doc, { block: a, port: pa }, { block: b, port: pb });
  let d = D.setEdgeLabel(e.doc, e.id, { text: "go", mode: "text", t: 0.5 });
  const hit = (p) => [...config.kinds.block.hits(d, p).map((h) => ["block", h.id]), ...config.kinds.edge.hits(d, p, { cache: new Map() }).map((h) => ["edge", h.id, h.part])];
  eq(hit([30, 30]), [["block", a]], "inside");
  eq(hit([-4, 30]), [["block", a]], "4 px outside still hits");
  eq(hit([-5, 30]), [], "5 px outside does not");
  const line = D.edgePath(d, d.edges[0]);
  const mid = [(line[0][0] + line[line.length - 1][0]) / 2, line[0][1]];
  assert(hit([mid[0], mid[1] + 3]).some((h) => h[0] === "edge" && h[2] === "line" || h[2] === "label"), "near the line");
  const lab = D.pointAlong(line, 0.5);
  eq(hit([lab[0], lab[1] - 8]).find((h) => h[0] === "edge")?.[2], "label", "the label box");
  eq(hit([mid[0], mid[1] + 30]), [], "far from it");
  eq(Object.keys(config.kinds), ["block", "edge"], "blocks rank before edges");
});

Deno.test("place a shape: the button, then a click; snapped, selected, one Undo, the mode is over", () => {
  const { p, m, ed } = mounted();
  p.press("Square");
  assert(p.svg().dataset.mode === "place:square");
  m.click(53, 47);
  eq(ed.doc.blocks.length, 1); eq([ed.doc.blocks[0].x % 10, ed.doc.blocks[0].y % 10], [0, 0]);
  eq(sel(ed).block, [ed.doc.blocks[0].id]);
  eq(p.status().textContent, "Square placed."); assert(p.svg().dataset.mode === "select", "back to Select");
  ed.undo(); eq(ed.doc.blocks.length, 0);
  p.press("Shapes");
  for (const s of ["Circle", "Triangle", "Diamond"]) { p.press(s); m.click(100, 100); }
  p.press("Boxes"); p.press("Box"); m.click(100, 100);
  eq(ed.doc.blocks.map((b) => b.params.shape), ["circle", "triangle", "diamond", "rect"]);
});

Deno.test("add a pin on any side of any shape by a click near that side; a click away from a side says so", () => {
  const onSide = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
  for (const shape of D.SHAPES) {
    const { p, m, ed } = mounted();
    const { doc, id } = D.addBlock(D.newDoc("T"), shape, [100, 100]);
    load(ed, doc); p.press("Add port");
    for (const [side, t] of [["n", 0.3], ["e", 0.7], ["s", 0.5], ["w", 0.25], ["n", 0.8], ["s", 0.2]]) {
      const b = D.block(ed.doc, id), before = new Set(D.pinsOf(b).map((q) => q.id));
      const at = { n: [b.x + t * b.w, b.y], s: [b.x + t * b.w, b.y + b.h], w: [b.x, b.y + t * b.h], e: [b.x + b.w, b.y + t * b.h] }[side];
      m.click(...at);
      const added = D.pinsOf(D.block(ed.doc, id)).filter((q) => !before.has(q.id));
      eq(added.length, 1, `${shape} ${side} ${t}`);
      eq(D.portPoint(ed.doc, id, added[0].id).dir, onSide[side], `${shape} ${side}: the pin points out of that side`);
    }
    const n = D.pinsOf(D.block(ed.doc, id)).length;
    m.click(500, 500);
    eq(D.pinsOf(D.block(ed.doc, id)).length, n); eq(p.status().textContent, "Click closer to a block's edge.");
  }
});

Deno.test("a click on the edge of the selected block adds a pin; on a block that is not selected it selects", () => {
  const { p, m, ed } = mounted();
  const one = D.addBlock(D.newDoc("T"), "square", [100, 100]);   // made wide, so the click is clear of the handles
  load(ed, D.resizeBlock(one.doc, one.id, "se", 240, 140));
  const b = ed.doc.blocks[0], x = b.x + b.w / 4;
  m.click(x, b.y);   // the top edge, but the block is not selected yet
  eq(D.pinsOf(ed.doc.blocks[0]).length, 0); eq(sel(ed).block, ["b1"]);
  m.click(x, b.y);
  eq(D.pinsOf(ed.doc.blocks[0]).length, 1); eq(p.status().textContent, "Port added.");
  ed.undo(); eq(D.pinsOf(ed.doc.blocks[0]).length, 0);
});

Deno.test("connect: drag from a port to another is one edge and one Undo; a miss says what to do", () => {
  const { p, m, ed } = mounted();
  const t = twoBlocks(); load(ed, t.doc); p.press("Connect");
  const from = D.portPoint(ed.doc, t.a, t.pa).at, to = D.portPoint(ed.doc, t.b, t.pb).at;
  m.down(100, 100); eq(p.status().textContent, "Start the edge on a port."); m.up();
  m.down(...from); m.move(...to); m.up();
  eq(ed.doc.edges.length, 1); eq([ed.doc.edges[0].from.port, ed.doc.edges[0].to.port], [t.pa, t.pb]);
  eq(sel(ed).edge, [ed.doc.edges[0].id]); eq(p.status().textContent, "Edge added.");
  ed.undo(); eq(ed.doc.edges.length, 0);
  m.down(...from); m.move(150, 150); m.up();
  eq(ed.doc.edges.length, 0); eq(p.status().textContent, "Drop the edge on another port.");
  m.down(...from); m.move(...from); m.up(); eq(ed.doc.edges.length, 0, "a port to itself is no edge");
});

Deno.test("move a block: one drag is one Undo step, on the grid", () => {
  const { m, ed } = mounted();
  load(ed, D.addBlock(D.newDoc("T"), "square", [100, 100]).doc);
  m.down(130, 130); m.move(140, 133); m.move(163, 152); m.up();
  eq([ed.doc.blocks[0].x, ed.doc.blocks[0].y], [130, 120]);
  ed.undo(); eq([ed.doc.blocks[0].x, ed.doc.blocks[0].y], [100, 100]);
  assert(!ed.doc.blocks.some((b) => b.x === 130), "a single step");
});

Deno.test("resize by a handle is one Undo step; Scale all (the toggle) scales every block together", () => {
  const { p, m, ed } = mounted();
  const { doc, a, b } = twoBlocks(); load(ed, doc);
  m.click(30, 30);   // select a
  eq(sel(ed).block, [a]);
  m.drag([60, 60], [90, 90]);   // its se handle
  eq([ed.doc.blocks[0].w, ed.doc.blocks[0].h, ed.doc.blocks[1].w], [100, 100, 60], "30 px is 1.5 modules: the size steps by whole modules");
  ed.undo(); eq(ed.doc.blocks[0].w, 60);
  p.press("Scale all"); assert(p.button("Scale all").attrs["aria-pressed"] === "true");
  m.drag([60, 60], [120, 120]);
  eq(ed.doc.blocks.map((x) => x.w), [120, 120], "both blocks doubled");
  ed.undo(); eq(ed.doc.blocks.map((x) => x.w), [60, 60]);
  p.press("Scale all");
  m.down(60, 60, { shiftKey: true }); m.move(120, 120, { shiftKey: true }); m.up();
  eq(ed.doc.blocks.map((x) => x.w), [120, 120], "Shift does the same");
  assert(b);
});

Deno.test("a label drags along its edge: one Undo step, the blocks stay", () => {
  const { m, ed } = mounted();
  const t = twoBlocks(), e = D.addEdge(t.doc, { block: t.a, port: t.pa }, { block: t.b, port: t.pb });
  const doc = D.setEdgeLabel(e.doc, e.id, { text: "go", mode: "text", t: 0.5 });
  load(ed, doc);
  const lab = D.pointAlong(D.edgePath(doc, doc.edges[0]), 0.5);
  m.down(lab[0], lab[1] - 8); m.move(lab[0] + 30, lab[1] - 8); m.up();
  assert(ed.doc.edges[0].label.t > 0.6, `t moved: ${ed.doc.edges[0].label.t}`);
  eq(ed.doc.blocks, doc.blocks); eq(sel(ed).edge, [e.id]);
  ed.undo(); eq(ed.doc.edges[0].label.t, 0.5);
});

Deno.test("the pane: block fields, edge fields, one Undo per edit, a port removed from its row", () => {
  const { p, ed } = mounted();
  const t = twoBlocks(), e = D.addEdge(t.doc, { block: t.a, port: t.pa }, { block: t.b, port: t.pb });
  load(ed, e.doc);
  assert(p.pane().innerHTML.includes("Nothing selected. Select a block or an edge to edit its labels."));
  ed.select({ block: [t.a], edge: [] });
  for (const s of ["Name (inside)", "Tag (outside)", "Description (under the name)", "Link to child diagram", "Remove"]) assert(p.pane().innerHTML.includes(s), s);
  const change = (name, value) => p.pane().l.change({ target: { dataset: { field: name }, value } });
  change("name", "ALU"); eq(ed.doc.blocks[0].name, "ALU"); ed.undo(); eq(ed.doc.blocks[0].name, "");
  p.pane().l.click({ target: { closest: () => ({ dataset: { action: "remove-port", block: t.a, port: t.pa } }) } });
  eq(D.pinsOf(ed.doc.blocks[0]).length, 0); eq(ed.doc.edges.length, 0, "its edge goes with it"); eq(p.status().textContent, "Port removed.");
  ed.undo(); eq(ed.doc.edges.length, 1);
  ed.select({ block: [], edge: [e.id] });
  for (const s of ["Arrows", "Label is", "Label position along the edge (%)", "Arrow at end"]) assert(p.pane().innerHTML.includes(s), s);
  change("mode", "tex"); assert(ed.doc.edges[0].label === null, "no label yet: the mode waits for one");
  change("label", "x_1"); eq(ed.doc.edges[0].label.text, "x_1");
  change("mode", "tex"); eq(ed.doc.edges[0].label.mode, "tex");
  change("t", "25"); eq(ed.doc.edges[0].label.t, 0.25);
  change("arrows", "both"); eq(ed.doc.edges[0].arrows, "both");
  ed.select({ block: [t.a, t.b], edge: [] });
  assert(p.pane().innerHTML.includes("Nothing selected"), "two blocks: no single item to edit");
});

Deno.test("Delete removes the selection with its message; the toolbar buttons follow the state", () => {
  const { p, ed } = mounted();
  const t = twoBlocks(); load(ed, t.doc);
  assert(p.button("Delete").disabled === true && p.button("Undo").disabled === true, "nothing to do yet");
  ed.select({ block: [t.a], edge: [] });
  assert(p.button("Delete").disabled === false);
  key(p, "Delete"); eq(ed.doc.blocks.length, 1); eq(p.status().textContent, "Block removed.");
  assert(p.button("Undo").disabled === false);
  p.press("Undo"); eq(ed.doc.blocks.length, 2);
  p.press("Redo"); eq(ed.doc.blocks.length, 1);
});

Deno.test("exports refuse while a label stays untypeset, and give the project files once there is none", async () => {
  const { ed } = mounted();
  load(ed, D.fillFields(twoBlocks().doc, { blocks: { b1: { name: "ALU" } } }));
  let msg = ""; try { await ed.exports.svg(); } catch (e) { msg = e.message; }
  assert(/^1 label could not be typeset/.test(msg), msg);
  load(ed, twoBlocks().doc);   // no text at all: nothing to typeset
  const svg = await ed.exports.svg();
  assert(svg.startsWith("<svg") && !/#[0-9a-f]{3,8}\b/i.test(svg));
  const { manifest } = await ed.exports.project();
  eq(manifest.files.map((f) => f.path).sort(), ["diagram.json", "t_block_diagram.svg"]);
  assert((await ed.exports.formats.markdown()).includes("t_block_diagram.png"));
});

Deno.test("the page is the shared shell: toolbar groups, place only in the Symbols pane, the title renames the project", () => {
  const { p, ed } = mounted();
  const groups = () => p.bar().querySelectorAll(".fe-group").map((g) => g.attrs["aria-label"]);
  eq(groups(), ["Tool", "Edit", "Clipboard", "View", "File", "Help"]);
  const toolbar = p.bar().querySelectorAll("[data-cmd]").map((b) => b.dataset.cmd);
  assert(!toolbar.some((id) => id.startsWith("place:")) && !toolbar.includes("scaleAll"), "no place button and no Scale all in the toolbar");
  const symbols = p.root.querySelector(".fe-symbols-pane").querySelectorAll("[data-cmd]").map((b) => b.dataset.cmd);
  eq(symbols, ["place:square", "place:box"], "the first category is open: boxes");
  p.press("Shapes");
  eq(p.root.querySelector(".fe-symbols-pane").querySelectorAll("[data-cmd]").map((b) => b.dataset.cmd), ["place:circle", "place:triangle", "place:diamond", "place:chevron"], "the shapes");
  assert(p.root.querySelector(".fe-selection-pane").querySelector('[data-cmd="scaleAll"]'), "Scale all sits in the Selection pane");
  eq(p.root.querySelector(".fe-name-title").textContent, "Block diagram");
  ed.commit({ ...ed.doc, title: "Half adder" }); eq(p.root.querySelector(".fe-name-title").textContent, "Half adder");
  ed.destroy(); eq(p.root.children.length, 0);
  assert(client);
});

Deno.test("the rail lists Symbols, Selection and Export; the status bar has the Blocks count and the zoom cell, which fits on a click", () => {
  const { p, ed } = mounted({ actions: false });
  eq(ed.panes().map((x) => x.title), ["Symbols", "Selection"], "no Export pane while the export actions are off");
  eq(p.root.querySelector(".fe-sb-tool").textContent, "Blocks 0");
  ed.commit(D.addBlock(ed.doc, "square", [0, 0]).doc); eq(p.root.querySelector(".fe-sb-tool").textContent, "Blocks 1");
  const zoom = p.root.querySelector(".fe-sb-zoom");
  eq(zoom.textContent, "100%");
  ed.command("zoomIn"); assert(zoom.textContent !== "100%", `zoomed ${zoom.textContent}`);
  zoom.fire("click"); eq(zoom.textContent, "100%");
  ed.destroy();
});

Deno.test("? shows the Keys panel with the tool's rows; an error is flagged for the status bar's bold and icon", () => {
  const { p, ed } = mounted();
  const help = p.root.querySelector(".fe-help");
  p.root.l.keydown({ key: "?", target: { tagName: "svg" }, preventDefault() {} });
  assert(help.open, "? opens");
  assert(help.textContent.includes("Click a block or an edge") && help.textContent.includes("Fit the drawing"), "the tool's rows and the shared rows");
  p.root.l.keydown({ key: "?", target: { tagName: "svg" }, preventDefault() {} });
  assert(!help.open, "? closes");
  ed.say("Too close.", true); assert(p.status().hasAttribute("data-error"));
  ed.say("Fine."); assert(!p.status().hasAttribute("data-error"));
  ed.destroy();
});
