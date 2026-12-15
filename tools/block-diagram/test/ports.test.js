// BUG17: ports on every grid mark, drawn palette, centred labels.
import * as D from "../src/doc.js";
import { CATALOG, config } from "../src/config.js";
import { diagramSvg, labelBox, LABEL_PX } from "../src/draw.js";
import { parseTypeset } from "../../shared/src/editor/typeset.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { mouse, page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const mounted = () => { const p = page(); return { p, m: mouse(p), ed: createEditor(p.root, config, { actions: false, className: "bd" }) }; };
const two = () => {
  let doc = D.newDoc("T"), a, b;
  ({ doc, id: a } = D.addBlock(doc, "square", [0, 0], [3, 3])); ({ doc, id: b } = D.addBlock(doc, "square", [200, 0], [3, 3]));
  return { doc, a, b };
};
const load = (ed, doc) => ed.load("block-diagram", D.serialize(doc));
/** A typeset result 4 em wide, 0.7 em above and 0.2 em below the baseline. */
const MJ = parseTypeset('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -700 4000 900"><g><path d="M0 0L1 1Z"/></g></svg>');

Deno.test("every 10 px grid mark on a box border is a port, with no pin added", () => {
  const { doc, a } = two();   // 60 by 60
  const marks = D.gridMarks(doc, a);
  eq(marks.length, 20, "five marks a side, corners left out");
  eq(D.portPoint(doc, a, "@e1"), { at: [60, 10], dir: [1, 0] });
  eq(D.portPoint(doc, a, "@n5"), { at: [50, 0], dir: [0, -1] });
  eq(D.portPoint(doc, a, "@w9").at, [0, 50], "past the end of the side: the last mark");
  eq(D.pinsOf(D.block(doc, a)), [], "no pin");
});

Deno.test("grid ports save and load; an old 0.4 file with pins still loads", () => {
  const { doc, a, b } = two();
  const r = D.addEdge(doc, { block: a, port: "@e3" }, { block: b, port: "@w3" });
  const back = D.parse(D.serialize(r.doc));
  eq(back.edges[0].from, { block: a, port: "@e3" });
  const old = D.addPort(doc, a, "e", 0.5);
  eq(D.parse(D.serialize(old.doc).replace("block-diagram/0.6", "block-diagram/0.4")).blocks.length, 2);
});

Deno.test("select tool: drag from a border mark to another wires them, even when both marks have the same id", () => {
  const { m, ed } = mounted(), t = two();
  load(ed, t.doc);
  m.drag([60, 20], [200, 20]);
  eq(ed.doc.edges.map((e) => [e.from.port, e.to.port]), [["@e2", "@w2"]]);
  m.drag([30, 0], [230, 0]);
  eq(ed.doc.edges.length, 2, "@n3 to @n3 on two blocks");
});

Deno.test("select tool: a click on a border mark selects, starts no wire; the inside still moves the block", () => {
  const { p, m, ed } = mounted(), t = two();
  load(ed, t.doc);
  m.down(60, 20); m.up();
  eq(ed.selection.block, [t.a]); eq(p.status().textContent === config.strings.connectMiss, false);
  m.down(100, 100); m.up();
  eq(ed.selection.block, [], "no wire was left on the pointer"); eq(ed.doc.edges.length, 0);
  m.drag([30, 30], [50, 30]);
  eq(D.block(ed.doc, t.a).x, 20);
});

Deno.test("select tool: the side handle of the selected block still resizes", () => {
  const { m, ed } = mounted(), t = two();
  load(ed, t.doc);
  m.down(30, 30); m.up();
  m.drag([60, 30], [80, 30]);
  eq(D.block(ed.doc, t.a).w, 80); eq(ed.doc.edges.length, 0);
});

Deno.test("there is no Add port tool", () => {
  const { p } = mounted();
  assert(!config.modes.some((x) => x.id === "port"));
  assert(!p.root.innerHTML.includes('data-cmd="port"'));
});

Deno.test("every palette tile draws its shape", () => {
  for (const c of CATALOG) for (const i of c.items) assert(/^<svg[\s\S]*<path d="M /.test(i.art ?? ""), `${i.mode} has art`);
});

const tx = (svg, cls) => Number(new RegExp(`class="${cls}[^"]*"[^>]*>(?:<rect [^>]*/>)?<g transform="translate\\(([-\\d.]+),`).exec(svg)[1]);
const scale = (svg, cls) => Number(new RegExp(`class="${cls}[^"]*"[^>]*>(?:<rect [^>]*/>)?<g transform="translate\\([^)]*\\) scale\\(([\\d.]+)\\)`).exec(svg)[1]);

Deno.test("a typeset name is centred in its box, and shrinks to fit a narrow one", () => {
  let { doc, id } = D.addBlock(D.newDoc("t"), "box", [0, 0], [7, 4]);   // 140 wide
  doc = D.setBlockField(doc, id, "name", "abc");
  const typeset = new Map([["\\text{abc}", MJ]]);
  let svg = diagramSvg(doc, { typeset });
  eq(tx(svg, "bd-name"), 70 - (4 * LABEL_PX) / 2, "left edge of a 100 px name in a 140 px box");
  doc = D.resizeBlock(doc, id, "e", -80, 0);   // 60 wide
  svg = diagramSvg(doc, { typeset });
  const w = 4000 * scale(svg, "bd-name");
  assert(w <= 56, `fits: ${w}`);
  assert(Math.abs(tx(svg, "bd-name") + w / 2 - 30) < 0.1, "still centred");
});

Deno.test("a connector label is clear of its line: above a horizontal run, beside a vertical one", () => {
  const across = [[0, 100], [200, 100]], down = [[100, 0], [100, 200]], e = { label: { text: "abc", mode: "text", t: 0.5 } };
  const typeset = new Map([["\\text{abc}", MJ]]);
  for (const cache of [typeset, null]) {
    assert(labelBox(across, e, cache).max[1] < 100, "above the line");
    assert(labelBox(down, e, cache).min[0] > 100, "right of the line");
  }
});

Deno.test("format 0.5: 0.1 to 0.4 files load, and every new save says 0.5", () => {
  const { doc, a, b } = two();
  const pa = D.addPort(doc, a, "e", 0.5), pb = D.addPort(pa.doc, b, "w", 0.5);
  const now = JSON.parse(D.serialize(D.addEdge(pb.doc, { block: a, port: pa.port }, { block: b, port: pb.port }).doc));
  eq(now.format, "block-diagram/0.6");
  eq(JSON.parse(D.serialize(D.newDoc())).format, "block-diagram/0.6", "new diagram");
  for (const v of ["0.1", "0.2", "0.3", "0.4"]) {
    const old = v === "0.4" || v === "0.3" ? { ...now, format: `block-diagram/${v}` } : {
      format: `block-diagram/${v}`, title: "T", seq: 3,
      blocks: [{ id: "b1", shape: "box", x: 0, y: 0, w: 60, h: 60, ports: [{ id: "p1", side: "e", t: 0.5 }] }, { id: "b2", shape: "box", x: 200, y: 0, w: 60, h: 60, ports: [{ id: "p2", side: "w", t: 0.5 }] }],
      edges: [{ id: "e3", from: { block: "b1", port: "p1" }, to: { block: "b2", port: "p2" }, arrows: "end", label: null }],
    };
    const d = D.parse(JSON.stringify(old));
    eq([d.blocks.length, d.edges.length], [2, 1], v);
    eq(JSON.parse(D.serialize(d)).format, "block-diagram/0.6", v);
  }
});
