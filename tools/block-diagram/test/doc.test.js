import * as D from "../src/doc.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

const one = (shape = "rounded", at = [40, 40]) => D.addBlock(D.newDoc("t"), shape, at);

Deno.test("all five shapes can be placed, snapped to the grid", () => {
  let doc = D.newDoc("t");
  for (const [i, s] of ["square", "circle", "triangle", "rounded", "diamond"].entries()) ({ doc } = D.addBlock(doc, s, [13 + i * 100, 27]));
  eq(doc.blocks.map((b) => b.shape), D.SHAPES);
  for (const b of doc.blocks) assert(b.x % D.GRID === 0 && b.y % D.GRID === 0, "snapped");
  let threw = false; try { D.addBlock(doc, "hexagon", [0, 0]); } catch { threw = true; } assert(threw, "unknown shape refused");
});

Deno.test("square and circle stay square when resized by one corner", () => {
  for (const shape of ["square", "circle"]) {
    const { doc, id } = one(shape);
    const b = D.block(D.resizeBlock(doc, id, "se", 40, 10), id);
    eq(b.w, b.h, shape);
  }
});

Deno.test("resize handles: east grows width; west moves x; minimum size holds", () => {
  const { doc, id } = one("rounded", [100, 100]);
  const b0 = D.block(doc, id);
  const e = D.block(D.resizeBlock(doc, id, "e", 30, 0), id);
  eq([e.x, e.w], [b0.x, b0.w + 30]);
  const w = D.block(D.resizeBlock(doc, id, "w", -20, 0), id);
  eq([w.x, w.w], [b0.x - 20, b0.w + 20]);
  const tiny = D.block(D.resizeBlock(doc, id, "e", -1000, 0), id);
  eq(tiny.w, D.MIN_SIZE);
});

Deno.test("scaling all blocks together scales positions and sizes about a point", () => {
  let doc = D.newDoc("t"); let a, b;
  ({ doc, id: a } = D.addBlock(doc, "rounded", [100, 100])); ({ doc, id: b } = D.addBlock(doc, "rounded", [300, 100]));
  const s = D.scaleAll(doc, 2, [100, 100]);
  const A = D.block(s, a), B = D.block(s, b), A0 = D.block(doc, a), B0 = D.block(doc, b);
  eq([A.x, A.y, A.w, A.h], [100, 100, A0.w * 2, A0.h * 2]);
  eq([B.x, B.w], [100 + (300 - 100) * 2, B0.w * 2]);
});

Deno.test("a port sits on the block boundary for every shape and side", () => {
  for (const shape of D.SHAPES) {
    const { doc, id } = one(shape, [100, 100]);
    for (const side of ["n", "e", "s", "w"]) {
      const r = D.addPort(doc, id, side, 0.5);
      const p = D.portPoint(r.doc, id, r.port).at, b = D.block(r.doc, id);
      assert(p[0] >= b.x - 1 && p[0] <= b.x + b.w + 1 && p[1] >= b.y - 1 && p[1] <= b.y + b.h + 1, `${shape} ${side} inside bbox`);
      assert(D.onOutline(b, p, 1.5), `${shape} ${side} on outline at ${p}`);
    }
  }
});

Deno.test("clicking near an edge finds the side and place for a new port; far from it finds none", () => {
  const { doc, id } = one("rounded", [100, 100]);
  const b = D.block(doc, id);
  const hit = D.nearestEdge(b, [b.x + b.w * 0.25 + 2, b.y - 3]);
  eq(hit.side, "n"); assert(Math.abs(hit.t - 0.25) < 0.06, "t near 0.25");
  eq(D.nearestEdge(b, [b.x + b.w / 2, b.y + b.h / 2]), null);
});

Deno.test("edges join ports, route at right angles and are directed", () => {
  let doc = D.newDoc("t"); let a, b, pa, pb;
  ({ doc, id: a } = D.addBlock(doc, "rounded", [100, 100])); ({ doc, id: b } = D.addBlock(doc, "rounded", [300, 160]));
  ({ doc, port: pa } = D.addPort(doc, a, "e", 0.5)); ({ doc, port: pb } = D.addPort(doc, b, "w", 0.5));
  const r = D.addEdge(doc, { block: a, port: pa }, { block: b, port: pb });
  doc = r.doc;
  const e = doc.edges[0];
  eq(e.arrows, "end");
  const pts = D.edgePath(doc, e);
  for (let i = 1; i < pts.length; i++) assert(pts[i][0] === pts[i - 1][0] || pts[i][1] === pts[i - 1][1], "right angles");
  eq(pts[0], D.portPoint(doc, a, pa).at); eq(pts[pts.length - 1], D.portPoint(doc, b, pb).at);
  for (const m of ["none", "start", "end", "both"]) eq(D.edge(D.setEdge(doc, e.id, { arrows: m }), e.id).arrows, m);
  let threw = false; try { D.setEdge(doc, e.id, { arrows: "sideways" }); } catch { threw = true; } assert(threw, "bad arrow mode refused");
});

Deno.test("moving a block moves its edges' ends; removing a port or block removes the edges on it", () => {
  let doc = D.newDoc("t"); let a, b, pa, pb;
  ({ doc, id: a } = D.addBlock(doc, "square", [100, 100])); ({ doc, id: b } = D.addBlock(doc, "circle", [300, 100]));
  ({ doc, port: pa } = D.addPort(doc, a, "e", 0.5)); ({ doc, port: pb } = D.addPort(doc, b, "w", 0.5));
  ({ doc } = D.addEdge(doc, { block: a, port: pa }, { block: b, port: pb }));
  const before = D.portPoint(doc, b, pb).at;
  const moved = D.moveBlock(doc, b, 0, 50);
  eq(D.portPoint(moved, b, pb).at[1], before[1] + 50);
  eq(D.removePort(doc, a, pa).edges.length, 0);
  eq(D.removeBlock(doc, b).edges.length, 0);
});

Deno.test("block labels: name, tag, description and link are set by field and filled by a patch", () => {
  const { doc, id } = one();
  const d1 = D.setBlockField(doc, id, "name", "ALU");
  eq(D.block(d1, id).name, "ALU");
  const d2 = D.fillFields(d1, { blocks: { [id]: { tag: "U1", desc: "adds", link: "alu.json" } } });
  const b = D.block(d2, id);
  eq([b.name, b.tag, b.desc, b.link], ["ALU", "U1", "adds", "alu.json"]);
  let threw = false; try { D.setBlockField(doc, id, "colour", "red"); } catch { threw = true; } assert(threw, "unknown field refused");
  eq(D.fillFields(d1, { blocks: { nope: { name: "x" } } }).blocks.length, 1, "unknown block ignored");
});

Deno.test("an edge has one label, text or LaTeX, movable along it", () => {
  let doc = D.newDoc("t"); let a, b, pa, pb;
  ({ doc, id: a } = D.addBlock(doc, "square", [100, 100])); ({ doc, id: b } = D.addBlock(doc, "square", [300, 100]));
  ({ doc, port: pa } = D.addPort(doc, a, "e", 0.5)); ({ doc, port: pb } = D.addPort(doc, b, "w", 0.5));
  ({ doc } = D.addEdge(doc, { block: a, port: pa }, { block: b, port: pb }));
  const id = doc.edges[0].id;
  doc = D.setEdgeLabel(doc, id, { text: "x_{in}", mode: "tex", t: 0.25 });
  eq(D.edge(doc, id).label, { text: "x_{in}", mode: "tex", t: 0.25 });
  const path = D.edgePath(doc, D.edge(doc, id));
  const p = D.pointAlong(path, 0.5);
  eq(p, [(path[0][0] + path[path.length - 1][0]) / 2, path[0][1]]);
  assert(Math.abs(D.nearestT(path, p) - 0.5) < 1e-9, "round trip");
  eq(D.edge(D.setEdgeLabel(doc, id, { t: 7 }), id).label.t, 1, "t is clamped");
  const filled = D.fillFields(doc, { edges: { [id]: { label: { text: "valid", mode: "text" } } } });
  eq(D.edge(filled, id).label.text, "valid");
});

Deno.test("serialize and parse round-trip; a bad file is refused with a reason", () => {
  let { doc, id } = one("triangle");
  doc = D.setBlockField(doc, id, "name", "Q");
  const back = D.parse(D.serialize(doc));
  eq(back, doc);
  for (const bad of ["", "{", '{"format":"x"}', JSON.stringify({ format: D.FORMAT, blocks: [{ id: "b1", shape: "blob" }], edges: [] })]) {
    let threw = false; try { D.parse(bad); } catch { threw = true; } assert(threw, `refused ${bad.slice(0, 20)}`);
  }
});

function twoEdge() {
  let { doc } = one("square", [0, 0]); const a = doc.blocks[0].id;
  let r = D.addBlock(doc, "square", [200, 0]); doc = r.doc; const b = r.id;
  let p = D.addPort(doc, a, "e"); doc = p.doc; const pa = p.port;
  p = D.addPort(doc, b, "w"); doc = p.doc;
  const e = D.addEdge(doc, { block: a, port: pa }, { block: b, port: p.port });
  return e;
}

Deno.test("an edge has empty props; setEdgeProps round-trips through serialize and parse", () => {
  let { doc, id } = twoEdge();
  eq(D.edge(doc, id).props, {});
  doc = D.setEdgeProps(doc, id, { Vmin: "4.4V", " ": "x", Rate: 5 });
  eq(D.edge(doc, id).props, { Vmin: "4.4V", Rate: "5" });
  eq(D.parse(D.serialize(doc)), doc);
  eq(D.fillFields(doc, { edges: { [id]: { props: { A: "1" } } } }).edges[0].props, { A: "1" });
});

Deno.test("a 0.1 file (no props) opens, migrated to the current format with empty props", () => {
  const { doc, id } = twoEdge();
  const old = JSON.parse(D.serialize(doc)); old.format = "block-diagram/0.1"; for (const e of old.edges) delete e.props;
  const back = D.parse(JSON.stringify(old));
  eq(back.format, D.FORMAT); eq(D.edge(back, id).props, {});
  let threw = false; try { D.parse(JSON.stringify({ ...old, format: "block-diagram/9" })); } catch { threw = true; } assert(threw, "unknown format refused");
});

Deno.test("copyBlocks and pasteBlocks: fresh ids, offset, edges between pasted blocks kept, others dropped (SHELL1.4)", () => {
  let d = D.newDoc(), a, b, c;
  ({ doc: d, id: a } = D.addBlock(d, "square", [0, 0])); ({ doc: d, id: b } = D.addBlock(d, "square", [100, 0])); ({ doc: d, id: c } = D.addBlock(d, "square", [200, 0]));
  for (const id of [a, b, c]) d = D.addPort(d, id, "e", 0.5).doc;
  const pid = (id) => D.block(d, id).ports[0].id;
  d = D.addEdge(d, { block: a, port: pid(a) }, { block: b, port: pid(b) }).doc;
  d = D.addEdge(d, { block: b, port: pid(b) }, { block: c, port: pid(c) }).doc;
  const r = D.pasteBlocks(d, D.copyBlocks(d, [a, b]), [10, 10]);
  if (r.doc.blocks.length !== 5 || r.blocks.length !== 2 || r.edges.length !== 1) throw new Error("expected 2 blocks and the one edge between them");
  const nb = D.block(r.doc, r.blocks[0]);
  if (nb.x !== 10 || nb.y !== 10 || r.blocks.includes(a)) throw new Error("offset and new id");
  const ne = D.edge(r.doc, r.edges[0]);
  if (!r.blocks.includes(ne.from.block) || !r.blocks.includes(ne.to.block)) throw new Error("edge joins the copies");
});
