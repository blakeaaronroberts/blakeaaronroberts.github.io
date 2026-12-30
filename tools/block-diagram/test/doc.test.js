// The document and its edits: shapes, ports, arrows, labels, fillFields, old formats, round trip (src/doc.js).
import * as D from "../src/doc.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

const one = (shape = "box", at = [40, 40]) => D.addBlock(D.newDoc("t"), shape, at);

Deno.test("the six place buttons make symbol blocks, snapped to the grid, whole modules in size", () => {
  let doc = D.newDoc("t");
  for (const [i, s] of D.PLACEABLE.entries()) ({ doc } = D.addBlock(doc, s, [13 + i * 100, 27]));
  eq(doc.blocks.map((b) => b.params.shape), ["rect", "circle", "triangle", "rect", "diamond", "chevron"]);
  for (const b of doc.blocks) {
    assert(b.symbol === "block" && b.x % D.GRID === 0 && b.y % D.GRID === 0, "snapped");
    assert(b.w === b.params.w * D.MODULE && b.h === b.params.h * D.MODULE && b.w % D.MODULE === 0, "whole modules");
  }
  eq(D.addBlock(D.newDoc("t"), "box", [0, 0]).doc.blocks[0].params.shape, "rect", "an old shape name still places");
  let threw = false; try { D.addBlock(doc, "hexagon", [0, 0]); } catch { threw = true; } assert(threw, "unknown shape refused");
});

Deno.test("resize is whole modules, the opposite side stays, and never goes below what the pins need", () => {
  const { doc, id } = D.addBlock(D.newDoc("t"), "box", [100, 100], [4, 3]);
  const b0 = D.block(doc, id);
  eq([b0.w, b0.h], [80, 60]);
  const e = D.block(D.resizeBlock(doc, id, "e", 25, 0), id);
  eq([e.x, e.w, e.params.w], [b0.x, 100, 5], "east: 105 px rounds to 5 modules");
  const w = D.block(D.resizeBlock(doc, id, "w", -20, 0), id);
  eq([w.x, w.w], [b0.x - 20, b0.w + 20], "west moves x so the east side stays");
  const n = D.block(D.resizeBlock(doc, id, "nw", -20, -20), id);
  eq([n.x + n.w, n.y + n.h], [b0.x + b0.w, b0.y + b0.h], "a corner keeps the opposite corner");
  eq(D.block(D.resizeBlock(doc, id, "e", -1000, 0), id).w, D.MODULE, "one module is the least without pins");
  let d = doc; for (let i = 0; i < 4; i++) d = D.addPort(d, id, "e", 0.5).doc;
  eq(D.block(d, id).h, 100, "four pins on a side need five modules");
  eq(D.block(D.resizeBlock(d, id, "s", -1000, 0), id).h, 100, "the pins hold the size");
  eq(D.block(D.resizeBlock(d, id, "s", 0, 7), id).h, 100, "less than half a module is no step");
});

Deno.test("scaling all blocks together scales positions and sizes about a point", () => {
  let doc = D.newDoc("t"); let a, b;
  ({ doc, id: a } = D.addBlock(doc, "box", [100, 100])); ({ doc, id: b } = D.addBlock(doc, "box", [300, 100]));
  const s = D.scaleAll(doc, 2, [100, 100]);
  const A = D.block(s, a), B = D.block(s, b), A0 = D.block(doc, a), B0 = D.block(doc, b);
  eq([A.x, A.y, A.w, A.h], [100, 100, A0.w * 2, A0.h * 2]);
  eq([B.x, B.w], [100 + (300 - 100) * 2, B0.w * 2]);
});

Deno.test("a pin sits on the block box on the grid, for every shape and side; pins keep their order and the block grows to fit", () => {
  for (const shape of D.SHAPES) {
    let { doc, id } = D.addBlock(D.newDoc("t"), shape, [100, 100]);
    for (const side of ["n", "e", "s", "w"]) {
      const r = D.addPort(doc, id, side, 0.5); doc = r.doc;
      const [x, y] = D.portPoint(doc, id, r.port).at, b = D.block(doc, id);
      assert(x % 10 === 0 && y % 10 === 0, `${shape} ${side} tip on the grid`);
      const on = { n: y === b.y, s: y === b.y + b.h, w: x === b.x, e: x === b.x + b.w }[side];
      assert(on, `${shape} ${side} on its side of the box: ${x},${y}`);
    }
  }
  let { doc, id } = one("box", [0, 0]), names = [];
  for (const t of [0.5, 0.1, 0.9]) { const r = D.addPort(doc, id, "w", t); doc = r.doc; names.push(r.port); }
  eq(D.pinsOf(D.block(doc, id)).map((p) => p.id), [names[1], names[0], names[2]], "slot by t: top to bottom");
  const ys = names.map((n) => D.portPoint(doc, id, n).at[1]);
  eq([ys[1] < ys[0], ys[0] < ys[2], ys[0] - ys[1]], [true, true, 20], "one module apart");
});

Deno.test("clicking near a side finds the side and place for a new pin; far from it finds none", () => {
  const { doc, id } = D.addBlock(D.newDoc("t"), "box", [100, 100], [4, 3]);
  const b = D.block(doc, id);
  const hit = D.nearestEdge(b, [b.x + b.w * 0.25 + 2, b.y - 3]);
  eq(hit.side, "n"); assert(Math.abs(hit.t - 0.25) < 0.06, "t near 0.25");
  eq(D.nearestEdge(b, [b.x + b.w / 2, b.y + b.h / 2]), null);
});

Deno.test("edges join ports, route at right angles and are directed", () => {
  let doc = D.newDoc("t"); let a, b, pa, pb;
  ({ doc, id: a } = D.addBlock(doc, "box", [100, 100])); ({ doc, id: b } = D.addBlock(doc, "box", [300, 160]));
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

// ---- SHELL1.7: old files open as symbol blocks (D2: 0.3 writes, 0.1 and 0.2 are read) ----

const OLD = (format) => JSON.stringify({
  format, title: "Old", seq: 7,
  blocks: [
    { id: "b1", shape: "rounded", x: 43, y: 20, w: 81, h: 50, name: "CPU", tag: "U1", desc: "core", link: "", ports: [{ id: "p2", side: "e", t: 0.8 }, { id: "p3", side: "e", t: 0.2 }, { id: "p7", side: "n", t: 0.5 }] },
    { id: "b4", shape: "circle", x: 300, y: 20, w: 60, h: 60, name: "", tag: "", desc: "", link: "", ports: [{ id: "p5", side: "w", t: 0.5 }] },
    { id: "b6", shape: "diamond", x: 300, y: 200, w: 80, h: 60, name: "", tag: "", desc: "", link: "", ports: [] },
  ],
  edges: [{ id: "e8", from: { block: "b1", port: "p3" }, to: { block: "b4", port: "p5" }, arrows: "end", label: { text: "bus", mode: "text", t: 0.4 }, ...(format.endsWith("0.2") ? { props: { Rate: "5" } } : {}) }],
});

Deno.test("migration: a 0.1 or 0.2 file opens with symbol blocks; shapes, sizes and ports map as the plan says", () => {
  for (const fmt of ["block-diagram/0.1", "block-diagram/0.2", "block-diagram/0.3"]) {
    const d = D.parse(OLD(fmt));
    eq(d.format, "block-diagram/0.7"); eq(d.seq, 7); eq(d.title, "Old");
    const a = D.block(d, "b1");
    eq([a.symbol, a.params.shape, a.params.w, a.params.h], ["block", "rect", 5, 3], "rounded -> rect; 81 x 50 px round up to 5 x 3 modules");
    eq([a.x, a.y, a.w, a.h], [40, 20, 100, 60], "position snapped to the grid, size in px");
    eq(a.params.pins, { right: ["p3", "p2"], top: ["p7"] }, "ports become pins on their side in the order of t; ids are the names");
    eq([a.name, a.tag, a.desc], ["CPU", "U1", "core"]);
    eq([D.block(d, "b4").params.shape, D.block(d, "b6").params.shape], ["circle", "diamond"]);
    eq(D.edge(d, "e8").from, { block: "b1", port: "p3" }, "edges keep their pin names");
    eq(D.edge(d, "e8").props, fmt.endsWith("0.2") ? { Rate: "5" } : {});
    eq(D.edge(d, "e8").label.t, 0.4);
    const path = D.edgePath(d, D.edge(d, "e8"));
    eq(path[0], D.portPoint(d, "b1", "p3").at, "the edge starts on its pin");
    assert(path.every((p, i) => !i || p[0] === path[i - 1][0] || p[1] === path[i - 1][1]), "right angles");
  }
});

Deno.test("migration: the saved file is 0.3, has no px size, ports or shape, and reads back to the same document", () => {
  const d = D.parse(OLD("block-diagram/0.2")), o = JSON.parse(D.serialize(d));
  eq(o.format, "block-diagram/0.7");
  eq(Object.keys(o.blocks[0]), ["id", "symbol", "x", "y", "params", "name", "tag", "desc", "link"]);
  eq(D.parse(D.serialize(d)), d);
  eq(D.serialize(D.parse(D.serialize(d))), D.serialize(d), "stable");
});

Deno.test("migration: a block a bad file gives is refused with its id; a pin edge needs its pin", () => {
  const bad = (mut) => { const o = JSON.parse(OLD("block-diagram/0.1")); mut(o); let m = ""; try { D.parse(JSON.stringify(o)); } catch (e) { m = e.message; } return m; };
  assert(/Block b1.*blob/.test(bad((o) => { o.blocks[0].shape = "blob"; })), "bad shape");
  assert(/Port p2.*"x"/.test(bad((o) => { o.blocks[0].ports[0].side = "x"; })), "bad side");
  assert(/Edge e8/.test(bad((o) => { o.edges[0].to.port = "nope"; })), "edge to a pin that is not there");
  const d = D.parse(OLD("block-diagram/0.1")), o = JSON.parse(D.serialize(d)); o.blocks[0].params.shape = "blob";
  assert(/Block b1/.test((() => { try { D.parse(JSON.stringify(o)); } catch (e) { return e.message; } return ""; })()), "bad symbol params");
});

Deno.test("an old-form block (the Interface Definition's system view builds them) still has pins and draws through the same path", () => {
  const legacy = { id: "s", shape: "rounded", x: 0, y: 0, w: 80, h: 60, name: "", tag: "", desc: "", link: "", ports: [{ id: "q1", side: "e", t: 0.5 }] };
  const doc = { ...D.newDoc("t"), blocks: [legacy] };
  eq(D.pinsOf(legacy), [{ id: "q1", side: "e" }]);
  eq(D.portPoint(doc, "s", "q1").dir, [1, 0]);
  eq(D.portPoint(doc, "s", "q1").at[0], 80);
});

Deno.test("default sizes fit an 8-character name at 25 px, on whole modules; stored sizes stay", () => {
  const text = 8 * 0.55 * 25;
  for (const s of D.PLACEABLE) {
    const [w, h] = D.sizeFor(s, "medium");
    assert(w * D.MODULE >= text * D.FIT_FACTOR[s] + 20, `${s} is ${w} modules wide`);
    assert(h * D.MODULE >= 25 * 2 + 10 || s === "triangle" || s === "diamond" || h >= 4, `${s} is ${h} high`);
  }
  assert(D.sizeFor("box", "small")[0] < D.sizeFor("box", "medium")[0] && D.sizeFor("box", "large")[0] > D.sizeFor("box", "medium")[0]);
  const old = { id: "s", shape: "rounded", x: 0, y: 0, w: 80, h: 60, name: "", tag: "", desc: "", link: "", ports: [] };
  eq([D.migrateBlock(old).w, D.migrateBlock(old).h], [80, 60], "a stored size is kept");
});

Deno.test("BUG9: corners save in 0.4; 0.3 opens unchanged; paste and scale move them", () => {
  let d = D.newDoc("T"), a, b, pa, pb, e;
  ({ doc: d, id: a } = D.addBlock(d, "square", [0, 0], [3, 3])); ({ doc: d, id: b } = D.addBlock(d, "square", [200, 100], [3, 3]));
  ({ doc: d, port: pa } = D.addPort(d, a, "e", 0.5)); ({ doc: d, port: pb } = D.addPort(d, b, "w", 0.5));
  ({ doc: d, id: e } = D.addEdge(d, { block: a, port: pa }, { block: b, port: pb }, "end", [[100, 200]]));
  const o = JSON.parse(D.serialize(d));
  eq(o.format, "block-diagram/0.7"); eq(o.edges[0].via, [[100, 200]]);
  eq(D.edge(D.parse(D.serialize(d)), e).via, [[100, 200]]);
  const old = { ...o, format: "block-diagram/0.3", edges: o.edges.map(({ via, ...rest }) => rest) };
  eq(D.parse(JSON.stringify(old)).edges[0].via, undefined);
  const clip = D.copyBlocks(d, [a, b]), r = D.pasteBlocks(d, clip, [10, 20]);
  eq(D.edge(r.doc, r.edges[0]).via, [[110, 220]]);
  eq(D.edge(D.scaleAll(d, 2), e).via, [[200, 400]]);
  let threw = false; try { D.parse(JSON.stringify({ ...o, edges: [{ ...o.edges[0], via: [["x", 1]] }] })); } catch { threw = true; } assert(threw, "bad corner refused");
});
