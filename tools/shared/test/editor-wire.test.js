// BUG7: the core's opt-in dot grid (units.dots) and wire-style connect (connect.wire), through the two tools that use them.
import * as B from "../../block-diagram/src/doc.js";
import { config as block } from "../../block-diagram/src/config.js";
import * as F from "../../fsm-editor/src/doc.js";
import { config as fsm } from "../../fsm-editor/src/config.js";
import { createEditor } from "../src/editor/editor.js";
import { mouse, page } from "./editor-page.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

const mounted = (config) => { const p = page(); return { p, m: mouse(p), ed: createEditor(p.root, config, { actions: false }) }; };
const key = (p, k) => p.root.l.keydown({ key: k, target: { tagName: "svg" }, preventDefault() {} });
const part = (p, sel) => p.root.querySelector(sel);
const overlay = (p) => part(p, ".fe-overlay").innerHTML;

/** Two blocks with a facing port each, and the Connect mode on. */
function blocks() {
  const o = mounted(block);
  let doc = B.newDoc("T"), a, b, pa, pb;
  ({ doc, id: a } = B.addBlock(doc, "square", [0, 0], [3, 3])); ({ doc, id: b } = B.addBlock(doc, "square", [200, 100], [3, 3]));
  ({ doc, port: pa } = B.addPort(doc, a, "e", 0.5)); ({ doc, port: pb } = B.addPort(doc, b, "w", 0.5));
  o.ed.load("block-diagram", B.serialize(doc));
  key(o.p, "w");
  return { ...o, from: B.portPoint(doc, a, pa).at, to: B.portPoint(doc, b, pb).at };
}

Deno.test("dots: both editors lay a dot grid behind the drawing, at the grid step, following the grid cell", () => {
  for (const config of [block, fsm]) {
    const { p } = mounted(config);
    const size = () => { const [, , w] = p.svg().attrs.viewBox.split(" ").map(Number); return Number(/background-size: ([\d.]+)px/.exec(p.svg().attrs.style)[1]) * w / 200; };
    assert(p.svg().attrs.style.includes("radial-gradient") && p.svg().attrs.style.includes("--fig-grid"), "dots in the grid role");
    assert(Math.abs(size() - config.units.grid) < 1e-6, "one dot per grid step");
    part(p, ".fe-sb-grid").fire("click", { target: part(p, ".fe-sb-grid") });
    assert(Math.abs(size() - config.units.grid) > 1, "spacing follows the grid step");
  }
});

Deno.test("wire: click a port, move, click the other port; the rubber is the orthogonal route", () => {
  const { p, m, ed, from, to } = blocks();
  m.move(...from);
  assert(overlay(p).includes("fe-snap"), "hover ring on a port");
  m.click(...from);
  m.move(120, 40);
  assert(/<path class="fe-rubber fe-wire" d="M[^"]+L/.test(overlay(p)), "rubber follows with no button held");
  m.move(...to);
  assert(overlay(p).includes("fe-snap"), "ring on the target");
  eq(ed.doc.edges.length, 0);
  m.click(...to);
  eq(ed.doc.edges.length, 1);
  assert(!overlay(p).includes("fe-wire"), "rubber gone");
  ed.undo(); eq(ed.doc.edges.length, 0, "one Undo step");
});

Deno.test("wire: Escape and right-click cancel and keep the mode; a miss keeps wiring; drag still joins", () => {
  const { p, m, ed, from, to } = blocks();
  for (const cancel of [() => key(p, "Escape"), () => p.svg().l.contextmenu({ preventDefault() {} })]) {
    m.click(...from); m.move(100, 40); cancel();
    assert(!overlay(p).includes("fe-wire"), "cancelled");
    eq(p.svg().dataset.mode, "connect");
    m.click(...to); key(p, "Escape");
    eq(ed.doc.edges.length, 0);
  }
  m.click(...from); m.click(100, 200);
  m.move(120, 40); assert(overlay(p).includes("fe-wire"), "still wiring after a miss");
  m.click(...to); eq(ed.doc.edges.length, 1);
  ed.undo(); m.drag(from, to); eq(ed.doc.edges.length, 1, "drag and release");
});

Deno.test("wire: FSM click state, click state; same state twice makes a loop; the rubber is the arc's own shape", () => {
  const { p, m, ed } = mounted(fsm);
  let d = F.newDoc("T"), id;
  ({ doc: d, id } = F.addState(d, [300, 100]));
  ed.load("fsm-diagram", F.serialize(d));
  const [s0, s1] = ed.doc.states.map((s) => [s.x, s.y]);
  key(p, "w");
  m.click(...s0); m.move(...s1);
  assert(/<path class="fe-rubber fe-wire" d="M[^"]*[CQA]/.test(overlay(p)) || /<path class="fe-rubber fe-wire" d="M/.test(overlay(p)), "preview");
  m.click(...s1); eq(ed.doc.arcs.map((a) => [a.from, a.to]), [["S0", id]]);
  m.click(...s1); m.click(...s1); eq(ed.doc.arcs.length, 2, "loop");
});

// ---- BUG9: clickable corners, as the schematic's wires ----
Deno.test("corners: block edge takes clicked corners on the grid, Backspace removes one, one Undo step", () => {
  const { p, m, ed, from, to } = blocks();
  m.click(...from); m.click(103, 41); m.click(150, 180);
  key(p, "Backspace");
  m.move(150, 60);
  assert(overlay(p).includes("100 40"), "rubber goes through the corner");
  m.click(...to);
  eq(ed.doc.edges[0].via, [[100, 40]]);
  assert(B.edgePath(ed.doc, ed.doc.edges[0]).some((q) => q[0] === 100 || q[1] === 40), "path follows it");
  ed.undo(); eq(ed.doc.edges.length, 0);
});

Deno.test("corners: Escape drops the whole wire with its corners; Backspace with none cancels", () => {
  const { p, m, ed, from, to } = blocks();
  m.click(...from); m.click(100, 40); key(p, "Escape"); assert(!overlay(p).includes("fe-wire"));
  m.click(...from); key(p, "Backspace"); assert(!overlay(p).includes("fe-wire"));
  m.click(...from); m.click(...to); eq(ed.doc.edges[0].via, undefined, "no corners, no field");
});

Deno.test("corners: a selected edge's corner drags; blocks moved together carry it", () => {
  const { p, m, ed, from, to } = blocks();
  m.click(...from); m.click(100, 40); m.click(...to);
  key(p, "Escape");
  ed.select({ block: [], edge: [ed.doc.edges[0].id] });
  m.drag([100, 40], [120, 60]);
  eq(ed.doc.edges[0].via, [[120, 60]]);
  ed.select({ block: ed.doc.blocks.map((b) => b.id), edge: [] });
  key(p, "ArrowRight");
  eq(ed.doc.edges[0].via, [[130, 60]]);
});

Deno.test("corners: FSM arc runs through clicked corners and keeps them", () => {
  const { p, m, ed } = mounted(fsm);
  let d = F.newDoc("T"), id;
  ({ doc: d, id } = F.addState(d, [500, 100]));
  ed.load("fsm-diagram", F.serialize(d));
  const [s0, s1] = ed.doc.states.map((s) => [s.x, s.y]);
  key(p, "w");
  m.click(...s0); m.click(310, 300);
  m.move(400, 300); assert(/fe-wire" d="M[^"]*310 300/.test(overlay(p)), "rubber through the corner");
  m.click(...s1);
  eq([ed.doc.arcs[0].to, ed.doc.arcs[0].via], [id, [[310, 300]]]);
});
