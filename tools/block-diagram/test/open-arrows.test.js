// BDHOT1 step 3: open arrows. One end is on a port, the other is free on the canvas, takes a name, and is a system-level interface.
import * as D from "../src/doc.js";
import { config, STRINGS } from "../src/config.js";
import { diagramSvg, endName, labelBox, typesetNeeded } from "../src/draw.js";
import { fullName, project, syncNames } from "../src/views.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { readDiagram } from "../../shared/src/design/read.js";
import { fromArrows } from "../../shared/src/design/interface.js";
import { mouse, page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const throws = (f, part) => { try { f(); } catch (e) { assert(e.message.includes(part), e.message); return; } throw new Error("did not throw"); };

/** a at (0,0), b at (200,0), both 60 by 60. */
function two() {
  let doc = D.newDoc("T"), a, b;
  ({ doc, id: a } = D.addBlock(doc, "square", [0, 0], [3, 3])); ({ doc, id: b } = D.addBlock(doc, "square", [200, 0], [3, 3]));
  return { doc, a, b };
}
function open(name = "USB", into = false) {
  const t = two(), port = { block: t.a, port: "@s3" }, free = { at: [30, 160], name };
  const r = into ? D.addEdge(t.doc, free, port) : D.addEdge(t.doc, port, free);
  return { ...t, doc: r.doc, id: r.id };
}
const mounted = (doc) => { const p = page(), ed = createEditor(p.root, config, { actions: false, className: "bd" }); ed.load("block-diagram", D.serialize(doc)); return { p, m: mouse(p), ed }; };
const key = (p, k) => p.root.l.keydown({ key: k, target: { tagName: "svg" }, preventDefault() {} });

Deno.test("model: an arrow may have one free end, either way round; two free ends are refused", () => {
  const out = open(), e = D.edge(out.doc, out.id);
  eq(e.to, { at: [30, 160], name: "USB" }); eq(D.edgePath(out.doc, e), [[30, 60], [30, 160]]);
  const into = open("USB", true); eq(D.edgePath(into.doc, D.edge(into.doc, into.id)), [[30, 160], [30, 60]]);
  throws(() => D.addEdge(out.doc, { at: [0, 200] }, { at: [50, 200] }), "one end");
  throws(() => D.addEdge(out.doc, { block: out.a, port: "@s3" }, { at: [0, NaN] }), "not a point");
});

Deno.test("the free end is renamed and moved; a block takes its open arrow with it, and removes it with it", () => {
  const { doc, a, b, id } = open();
  eq(D.edge(D.setFreeEnd(doc, id, { name: "Power\n" }), id).to.name, "Power ");
  eq(D.edge(D.setFreeEnd(doc, id, { at: [40, 200] }), id).to.at, [40, 200]);
  const moved = config.kinds.block.move(doc, [a], [20, 10]);
  eq(D.edgePath(moved, D.edge(moved, id)), [[50, 70], [50, 170]]);
  eq(D.edge(config.kinds.block.move(doc, [b], [20, 10]), id).to.at, [30, 160], "another block leaves it alone");
  eq(D.removeBlock(doc, a).edges, []); eq(D.removeBlock(doc, b).edges.length, 1);
  eq(D.edge(D.scaleAll(doc, 2), id).to.at, [60, 320]);
});

Deno.test("copy and paste keep an open arrow with its block", () => {
  const { doc, a, id } = open(), r = D.pasteBlocks(doc, D.copyBlocks(doc, [a]), [10, 10]);
  eq(r.edges.length, 1); eq(D.edge(r.doc, r.edges[0]).to, { at: [40, 170], name: "USB" });
  eq(D.edge(r.doc, r.edges[0]).from.block, r.blocks[0]); eq(D.edge(r.doc, id).to.at, [30, 160]);
});

Deno.test("format 0.7: an open arrow survives save and open; 0.6 files open; a bad free end is refused", () => {
  const { doc } = open(), text = D.serialize(doc), o = JSON.parse(text);
  eq(o.format, "block-diagram/0.7"); eq(D.parse(text).edges, doc.edges);
  const joined = D.addEdge(two().doc, { block: "b1", port: "@e3" }, { block: "b2", port: "@w3" }).doc;
  eq(D.parse(D.serialize(joined).replace("/0.7", "/0.6")).edges, joined.edges);
  const bad = (f) => { const c = structuredClone(o); f(c.edges[0]); return () => D.parse(JSON.stringify(c)); };
  throws(bad((e) => { e.to.at = [1, "x"]; }), "not a point");
  throws(bad((e) => { e.from = { at: [0, 0] }; }), "one end");
});

Deno.test("SVG: the arrow, its head and its name are drawn and inside the picture", () => {
  const { doc, id } = open("USB <1>"), svg = diagramSvg(doc);
  assert(svg.includes(`data-end-name="${id}"`) && svg.includes("USB &lt;1&gt;"), svg);
  assert(svg.includes('points="30,160'), "the head is at the free end");
  const [, y, , h] = svg.match(/viewBox="([^"]+)"/)[1].split(" ").map(Number);
  assert(y + h > 160 + 8 + 25, "the name is not cut off");
  assert(typesetNeeded(doc).some((t) => t.includes("USB")), "the name is typeset like every label");
  assert(!diagramSvg(open("").doc).includes("data-end-name"), "no name, no text");
});

Deno.test("system-level interface: views, the shared reader and stubs read the free end as outside", () => {
  for (const into of [false, true]) {
    const { doc, a, id } = open("USB", into), arrow = readDiagram(JSON.parse(D.serialize(doc))).arrows[0];
    eq([arrow.from, arrow.to], into ? ["outside", a] : [a, "outside"]);
    eq(arrow[into ? "fromLabel" : "toLabel"], "USB"); eq(arrow.label, "USB");
    const { set, links } = fromArrows(doc); eq(links.length, 1); eq(set.interfaces[0].type, "USB");
    const v = project(doc, { view: "system" }), e = v.edges.find((x) => x.id === id);
    eq(e[into ? "to" : "from"].block, "system"); assert(diagramSvg(v).includes("USB"));
    const end = e[into ? "from" : "to"].at, sys = v.blocks[0];
    assert(end[1] >= sys.y + sys.h + 40, "the free end is clear of the system block");
    eq(project(doc, { view: "block", blockId: a }).edges.length, 1);
    eq(fullName(doc, D.edge(doc, id), "bus"), into ? `USB_${a}_bus` : `${a}_USB_bus`);
    assert(syncNames(D.setEdgeLabel(doc, id, { text: "bus" })));
  }
});

Deno.test("system view: a free end between the inner blocks is moved outside the system block", () => {
  const t = two(), r = D.addEdge(t.doc, { block: t.a, port: "@e3" }, { at: [130, 30], name: "Mid" });
  const v = project(r.doc, { view: "system" }), s = v.blocks[0], [x, y] = v.edges[0].to.at;
  assert(x < s.x || x > s.x + s.w || y < s.y || y > s.y + s.h, `${x},${y}`);
});

Deno.test("draw: port to empty canvas and empty canvas to port, each one Undo; the new arrow is selected", () => {
  const { p, m, ed } = mounted(two().doc);
  p.press("Connect");
  m.drag([30, 60], [30, 160]);
  eq(ed.doc.edges[0].from, { block: "b1", port: "@s3" }); eq(ed.doc.edges[0].to, { at: [30, 160], name: "" });
  eq(ed.selection.edge, [ed.doc.edges[0].id]); eq(p.status().textContent, STRINGS.openAdded);
  ed.undo(); eq(ed.doc.edges.length, 0); ed.redo(); eq(ed.doc.edges.length, 1); ed.undo();
  m.drag([230, 160], [230, 60]);
  eq(ed.doc.edges[0].from, { at: [230, 160], name: "" }); eq(ed.doc.edges[0].to, { block: "b2", port: "@s3" });
  ed.undo(); eq(ed.doc.edges.length, 0);
});

Deno.test("draw by clicks: a double click or Enter ends the arrow on empty canvas; a start on empty canvas ends on a port", () => {
  const { p, m, ed } = mounted(two().doc);
  p.press("Connect");
  m.click(30, 60); m.click(30, 120); m.click(100, 120); m.click(100, 120);
  eq(ed.doc.edges[0].to.at, [100, 120]); eq(ed.doc.edges[0].via, [[30, 120]]);
  ed.undo();
  m.click(30, 60); m.move(30, 150); key(p, "Enter");
  eq(ed.doc.edges[0].to.at, [30, 150]); ed.undo();
  m.click(230, 160); m.click(230, 60);
  eq(ed.doc.edges.map((e) => [e.from.at, e.to.block]), [[[230, 160], "b2"]]); ed.undo();
  m.click(230, 160); key(p, "Escape"); m.move(230, 60); eq(ed.doc.edges.length, 0);
});

Deno.test("refused: canvas to canvas, inside a block, and a drag too short to see", () => {
  const { p, m, ed } = mounted(two().doc);
  p.press("Connect");
  m.drag([100, 150], [180, 150]); eq(ed.doc.edges.length, 0); eq(p.status().textContent, STRINGS.connectMiss);
  m.drag([30, 60], [30, 30]); eq(ed.doc.edges.length, 0, "inside a block");
  m.drag([30, 60], [30, 70]); eq(ed.doc.edges.length, 0, "10 px");
  m.down(30, 30); eq(p.status().textContent, STRINGS.connectStart); m.up();
});

Deno.test("select tool: a drag from a border to empty canvas makes no arrow, a drag to another block still does; empty canvas selects by box", () => {
  const { m, ed } = mounted(two().doc);
  m.drag([30, 60], [30, 160]); eq(ed.doc.edges.length, 0, "a near miss leaves no stray arrow");
  m.drag([60, 30], [200, 30]); eq(ed.doc.edges.length, 1); assert(!D.isFree(ed.doc.edges[0].from) && !D.isFree(ed.doc.edges[0].to), "border to border joins");
  m.drag([-20, -20], [80, 80]); eq(ed.doc.edges.length, 1); eq(ed.selection.block, ["b1"]);
});

Deno.test("name, drag and delete the free end in the editor", () => {
  const { p, m, ed } = mounted(open("USB").doc), id = ed.doc.edges[0].id;
  m.click(30, 100); eq(ed.selection.edge, [id]);
  assert(p.pane().innerHTML.includes('data-field="freeName"'), "the name field");
  ed.commit(config.onField(ed.doc, "freeName", "Power", ed.selection)); eq(ed.doc.edges[0].to.name, "Power");
  ed.undo(); eq(ed.doc.edges[0].to.name, "USB");
  m.drag([30, 160], [60, 200]); eq(ed.doc.edges[0].to.at, [60, 200]); ed.undo(); eq(ed.doc.edges[0].to.at, [30, 160]);
  m.click(100, 300); eq(ed.selection.edge, []);
  m.click(30, 178); eq(ed.selection.edge, [id], "a click on the name selects the arrow");
  key(p, "Delete"); eq(ed.doc.edges.length, 0); ed.undo(); eq(ed.doc.edges.length, 1);
  assert(!config.pane(D.addEdge(two().doc, { block: "b1", port: "@e3" }, { block: "b2", port: "@w3" }).doc, { block: [], edge: ["e3"] }).html.includes("freeName"), "a joined edge has no such field");
});

Deno.test("the free end dropped on a port joins the arrow there and keeps the rest of it; it does not go inside a block", () => {
  const { m, ed } = mounted(D.setEdgeInterface(open("USB").doc, "e3", "I1"));
  m.click(30, 100); m.drag([30, 160], [230, 60]);
  eq(ed.doc.edges.map((e) => [e.id, e.from.port, e.to, e.interfaceId]), [["e3", "@s3", { block: "b2", port: "@s3" }, "I1"]]);
  ed.undo(); m.drag([30, 160], [230, 30]); eq(ed.doc.edges[0].to.at, [30, 160]);
});

Deno.test("move, select all and move, delete the block: one Undo step each, the free end with its block", () => {
  const { p, m, ed } = mounted(open("USB").doc);
  m.drag([30, 30], [50, 30]); eq(ed.doc.edges[0].to.at, [50, 160]); ed.undo(); eq(ed.doc.edges[0].to.at, [30, 160]);
  ed.select({ block: ["b1", "b2"], edge: ["e3"] }); key(p, "ArrowRight");
  eq([ed.doc.blocks[0].x, ed.doc.edges[0].to.at], [10, [40, 160]]); ed.undo();
  ed.select({ block: ["b1"], edge: [] }); key(p, "Delete"); eq(ed.doc.edges.length, 0); ed.undo(); eq([ed.doc.blocks.length, ed.doc.edges.length], [2, 1]);
});

Deno.test("the name is in the extents whichever way the arrow runs, typeset or not, and clear of the edge's label", () => {
  const cases = [["@e3", [200, 30]], ["@w3", [-100, 30]], ["@n3", [30, -100]], ["@s3", [30, 160]]];
  for (const [port, at] of cases) {
    const t = D.addBlock(D.newDoc("T"), "square", [0, 0], [3, 3]), r = D.addEdge(t.doc, { block: t.id, port }, { at, name: "A rather long name" });
    const e = D.edge(D.setEdgeLabel(r.doc, r.id, { text: "a label longer than its arrow" }), r.id), doc = { ...r.doc, edges: [e] }, path = D.edgePath(doc, e);
    const nm = endName(path, e), lb = labelBox(path, e), [x, y, w, h] = diagramSvg(doc).match(/viewBox="([^"]+)"/)[1].split(" ").map(Number);
    assert(nm.min[0] >= x && nm.min[1] >= y && nm.max[0] <= x + w && nm.max[1] <= y + h, port);
    assert(nm.min[0] >= lb.max[0] - 4 || nm.max[0] <= lb.min[0] + 4 || nm.min[1] >= lb.max[1] - 4 || nm.max[1] <= lb.min[1] + 4, `${port}: the name is on the label`);
  }
});

Deno.test("hostile free ends are read by the shared reader without a throw", () => {
  const { doc } = open();
  for (const to of [undefined, null, {}, { at: "x" }, { at: [], name: 4 }, { block: "nope", at: [1, 2] }]) readDiagram({ ...doc, edges: [{ ...doc.edges[0], to }] });
  eq(D.parse(JSON.stringify({ ...JSON.parse(D.serialize(doc)), edges: [{ id: "e3", from: { at: [1.4, 2], name: 5 }, to: { block: "b1", port: "@s3" } }] })).edges[0].from, { at: [1, 2], name: "5" });
});

Deno.test("system view: the names of open arrows on one side do not overprint, and no arrow runs through a name or another arrow", () => {
  const cross = ([p, q], [r, s]) => Math.max(Math.min(p[0], q[0]), Math.min(r[0], s[0])) <= Math.min(Math.max(p[0], q[0]), Math.max(r[0], s[0])) && Math.max(Math.min(p[1], q[1]), Math.min(r[1], s[1])) <= Math.min(Math.max(p[1], q[1]), Math.max(r[1], s[1]));
  const sides = { n: (i) => [["@n1", "@n2", "@n3", "@n4"][i], [20 + 20 * i, -100 - 20 * i]], s: (i) => [`@s${i + 1}`, [20 + 20 * i, 300]], w: (i) => [`@w${i + 1}`, [-200, 20 + 20 * i]], e: (i) => [`@e${i + 1}`, [400, 20 + 20 * i]] };
  for (const [side, at] of Object.entries(sides)) for (const names of [["Clock", "Reset", "Enable"], ["Clock", "Reset"], ["", "A", "Chip select", "RESET"]]) for (const outer of [false, true]) {
    let { doc, id } = D.addBlock(D.newDoc("CPU"), "square", [0, 0], [5, 5]);
    names.forEach((name, i) => { const [port, free] = at(i); doc = D.addEdge(doc, { block: id, port }, { at: free, name }).doc; });
    if (outer) { const o = D.addBlock(doc, "square", { n: [20, -300], s: [20, 400], w: [-400, 20], e: [500, 20] }[side], [3, 3]); doc = D.setBlockField(o.doc, o.id, "tag", "outside"); doc = D.addEdge(doc, { block: o.id, port: { n: "@s1", s: "@n1", w: "@e1", e: "@w1" }[side] }, { block: id, port: `@${side}2` }).doc; }
    const v = project(doc, { view: "system" }), what = `${side} ${names} ${outer}`;
    const got = v.edges.map((e) => { const path = D.edgePath(v, e); return { free: D.freeSide(e), box: endName(path, e), legs: path.slice(1).map((q, i) => [path[i], q]) }; });
    eq(got.length, names.length + (outer ? 1 : 0), what);
    got.forEach((a, i) => {
      if (a.free) assert(a.legs.every(([p, q]) => p[0] === q[0] || p[1] === q[1]), `${what}: straight legs`);
      got.forEach((b, j) => {
        if (i === j) return;
        if (a.box && b.box) assert(a.box.max[0] <= b.box.min[0] || b.box.max[0] <= a.box.min[0] || a.box.max[1] <= b.box.min[1] || b.box.max[1] <= a.box.min[1], `${what}: names ${a.box.text} and ${b.box.text} overlap`);
        if (a.box && b.free) assert(!b.legs.some((l) => cross(l, [a.box.min, a.box.max])), `${what}: an arrow runs through ${a.box.text}`);
        if (a.free && b.free) assert(!a.legs.some((l) => b.legs.some((m) => cross(l, m))), `${what}: arrows meet`);
      });
    });
  }
});

Deno.test("system view: an arrow to an outside block on the same side does not run through an open arrow's name", () => {
  const through = ([p, q], b) => Math.max(Math.min(p[0], q[0]), b.min[0]) <= Math.min(Math.max(p[0], q[0]), b.max[0]) && Math.max(Math.min(p[1], q[1]), b.min[1]) <= Math.min(Math.max(p[1], q[1]), b.max[1]);
  const free = { n: (i) => [20 + 20 * i, -100], s: (i) => [20 + 20 * i, 300], w: (i) => [-200, 20 + 20 * i], e: (i) => [400, 20 + 20 * i] };
  const place = { n: (o, f) => [o, -f], s: (o, f) => [o, f + 100], w: (o, f) => [-f - 100, o], e: (o, f) => [f + 100, o] };
  for (const side of ["n", "e", "s", "w"]) for (const names of [["Clock"], ["Clock", "Reset"], ["Clock", "Reset", "Enable"], ["Chip select", "RESET", "A"]]) for (const off of [-600, -200, 0, 100, 400]) for (const far of [200, 300, 500]) {
    let { doc, id } = D.addBlock(D.newDoc("CPU"), "square", [0, 0], [5, 5]);
    names.forEach((name, i) => { doc = D.addEdge(doc, { block: id, port: `@${side}${i + 1}` }, { at: free[side](i), name }).doc; });
    const o = D.addBlock(doc, "square", place[side](off, far), [3, 3]); doc = D.setBlockField(o.doc, o.id, "tag", "outside");
    doc = D.addEdge(doc, { block: o.id, port: { n: "@s1", s: "@n1", w: "@e1", e: "@w1" }[side] }, { block: id, port: `@${side}4` }).doc;
    const v = project(doc, { view: "system" }), got = v.edges.map((e) => { const path = D.edgePath(v, e); return { free: D.freeSide(e), box: endName(path, e), legs: path.slice(1).map((q, i) => [path[i], q]) }; });
    for (const a of got) for (const b of got) if (a.box && !b.free) assert(!b.legs.some((l) => through(l, a.box)), `${side} ${names} ${off} ${far}: the arrow runs through ${a.box.text}`);
  }
});
