// SHELL1.8: the Symbols pane (categories, search, family pop-over), pins as anchors, routing, one Undo step per edit, label drag.
import * as D from "../src/doc.js";
import { config } from "../src/config.js";
import { createConfig as ifConfig } from "../../interface-definition/src/config.js";
import { filterCatalog } from "../../shared/src/editor/symbols-pane.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { mouse, page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const mounted = (cfg = config) => { const p = page(); return { p, m: mouse(p), ed: createEditor(p.root, cfg, { actions: false, className: "bd" }) }; };
const cmds = (p) => p.root.querySelector(".fe-symbols-pane").querySelectorAll("[data-cmd]").map((b) => b.dataset.cmd);
const typed = (p, text) => { const i = p.root.querySelector(".fe-sym-search"); i.value = text; i.fire("input", { target: i }); };

/** a at (0,0), b at (200,0), 60 by 60, one pin each facing the other, joined; the edge carries a label. */
function joined() {
  let doc = D.newDoc("T"), a, b, pa, pb;
  ({ doc, id: a } = D.addBlock(doc, "square", [0, 0], [3, 3])); ({ doc, id: b } = D.addBlock(doc, "square", [200, 0], [3, 3]));
  ({ doc, port: pa } = D.addPort(doc, a, "e", 0.5)); ({ doc, port: pb } = D.addPort(doc, b, "w", 0.5));
  const e = D.addEdge(doc, { block: a, port: pa }, { block: b, port: pb });
  doc = D.setEdgeLabel(e.doc, e.id, { text: "go", mode: "text", t: 0.5 });
  return { doc, a, b, pa, pb, e: e.id };
}
const load = (ed, doc) => ed.load("block-diagram", D.serialize(doc));
const end = (ed, id, which) => { const e = D.edge(ed.doc, id), q = which === "from" ? e.from : e.to; return D.portPoint(ed.doc, q.block, q.port).at; };

Deno.test("catalog: categories and a search that narrows by name, title and category", () => {
  const cat = config.shell.catalog;
  eq(cat.map((c) => c.id), ["boxes", "shapes"]);
  eq(filterCatalog(cat, "tri").flatMap((c) => c.items.map((i) => i.mode)), ["place:triangle"]);
  eq(filterCatalog(cat, "SHAPES").length, 1, "a category title matches its members");
  eq(filterCatalog(cat, "zzz"), []);
  assert(filterCatalog(cat, "  ") === cat, "no query keeps all");
});

Deno.test("pane: first category open, header opens another, search shows every match and the empty message", () => {
  const { p } = mounted();
  eq(cmds(p), ["place:square", "place:box"]);
  p.press("Shapes"); eq(cmds(p), ["place:circle", "place:triangle", "place:diamond", "place:chevron"]);
  typed(p, "d"); eq(cmds(p), ["place:diamond"], "search across closed categories (Diamond; no other name has d)");
  typed(p, "zzz"); eq(cmds(p), []); assert(p.root.querySelector(".fe-sym-none"), "an empty result says so");
  typed(p, ""); eq(cmds(p).length, 4, "clearing restores the open category");
});

Deno.test("family pop-over: a tile starts placing at the default and offers a size; a size restarts it; one Undo", () => {
  const { p, m, ed } = mounted();
  p.press("Square");
  const pop = () => p.root.querySelector(".fe-sym-popover");
  assert(pop() && p.svg().dataset.mode === "place:square", "pop-over and mode");
  eq(pop().querySelectorAll("[data-p]").map((b) => b.dataset.v), ["small", "medium", "large"]);
  eq(pop().querySelector('[aria-pressed="true"]').dataset.v, "medium", "default marked");
  pop().querySelector('[data-v="large"]').fire("click", { target: pop().querySelector('[data-v="large"]') });
  assert(!pop(), "one choice places and closes"); eq(p.svg().dataset.mode, "place:square");
  m.click(100, 100);
  eq([ed.doc.blocks[0].params.w, ed.doc.blocks[0].params.h], D.sizeFor("square", "large"));
  assert(D.sizeFor("square", "large")[0] > D.sizeFor("square", "small")[0], "large is larger than small");
  ed.undo(); eq(ed.doc.blocks.length, 0, "one Undo removes the block");
});

Deno.test("the Interface Definition shares the catalog and the pane", () => {
  const { p } = mounted(ifConfig());
  eq(cmds(p), ["place:square", "place:box"]);
  assert(p.root.querySelector(".fe-sym-search"), "search box");
});

Deno.test("anchoring: moving a block moves the edge end with its pin, in one Undo step", () => {
  const { p, m, ed } = mounted(); const t = joined(); load(ed, t.doc);
  const before = end(ed, t.e, "to");
  m.drag([230, 30], [230, 70]);   // block b, 40 down
  eq(D.block(ed.doc, t.b).y, 40);
  eq(end(ed, t.e, "to"), [before[0], before[1] + 40], "the edge end followed its pin");
  const path = D.edgePath(ed.doc, D.edge(ed.doc, t.e));
  eq(path[path.length - 1], end(ed, t.e, "to"), "the route ends on the pin");
  ed.undo(); eq(D.block(ed.doc, t.b).y, 0, "a single Undo undoes the whole move");
  eq(end(ed, t.e, "to"), before);
});

Deno.test("anchoring: resizing a block re-routes its edges in one Undo step", () => {
  const { ed, m } = mounted(); const t = joined(); load(ed, t.doc);
  m.click(30, 30);   // select a: its handles show
  const before = end(ed, t.e, "from");
  m.drag([60, 60], [100, 100]);   // the se handle, two modules each way
  const a = D.block(ed.doc, t.a);
  eq([a.w, a.h], [100, 100]);
  eq(end(ed, t.e, "from"), [a.x + a.w, before[1] + 20], "the pin sits on the new east side, centred");
  ed.undo(); const b = D.block(ed.doc, t.a); eq([b.w, b.h], [60, 60]); eq(end(ed, t.e, "from"), before);
});

Deno.test("routing: right angles, leaving and entering along the pins; arrowheads at the ends as drawn", () => {
  const { ed } = mounted(); const t = joined(); load(ed, t.doc);
  const e = D.edge(ed.doc, t.e), path = D.edgePath(ed.doc, e);
  for (let i = 1; i < path.length; i++) assert(path[i][0] === path[i - 1][0] || path[i][1] === path[i - 1][1], "a segment is horizontal or vertical");
  eq([path[0], path.at(-1)], [end(ed, t.e, "from"), end(ed, t.e, "to")]);
  assert(path[1][1] === path[0][1], "leaves its east pin horizontally");
  assert(path.at(-1)[0] > path.at(-2)[0] || path.at(-1)[1] === path.at(-2)[1], "enters its west pin horizontally");
  // an offset pair gets a Z (two corners); a pin facing away gets more legs than one facing it
  const z = D.moveBlock(ed.doc, t.b, 0, 60);
  assert(D.edgePath(z, D.edge(z, t.e)).length >= 4, "a Z between offset pins");
  const body = config.draw(ed.doc, { selection: { block: [], edge: [] }, cache: new Map(), mode: "select" });
  assert(body.split('class="bd-head"').length === 2, "one arrowhead for an end arrow");
});

Deno.test("edge label drag: moves the label along the edge, one Undo step, the blocks stay", () => {
  const { ed, m } = mounted(); const t = joined(); load(ed, t.doc);
  const path = D.edgePath(ed.doc, D.edge(ed.doc, t.e)), at = D.pointAlong(path, 0.5);
  m.drag([at[0], at[1] - 8], [at[0] - 30, at[1] - 8]);
  const l = D.edge(ed.doc, t.e).label;
  assert(l.t < 0.5, `label t moved toward the start, got ${l.t}`);
  eq([D.block(ed.doc, t.a).x, D.block(ed.doc, t.b).x], [0, 200], "no block moved");
  ed.undo(); eq(D.edge(ed.doc, t.e).label.t, 0.5, "one Undo restores the label");
});
