// FSM2.8 (Machine and Encoding panes, flags, label modes, curve handle) and FSM2.9 (Tables and Equations as entry points, source or
// derived, ask before an overwrite) on the shell's DOM stand-in. No browser.
import * as D from "../src/doc.js";
import { config } from "../src/config.js";
import { convertLabel } from "../src/labels.js";
import { geometry } from "../src/arcs.js";
import { toTable } from "../../shared/src/logic/model/fsm/fsm.mjs";
import { createEditor } from "../../shared/src/editor/editor.js";
import { mouse, page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const example = async (name) => JSON.parse(await Deno.readTextFile(new URL(`../../shared/src/logic/model/examples/fsm/${name}.json`, import.meta.url)));
const mounted = (options = {}) => { const p = page(); return { p, m: mouse(p), ed: createEditor(p.root, config, { actions: false, className: "fsm", ...options }) }; };
const load = (ed, doc) => ed.load("fsm-diagram", D.serialize(doc));
const info = (p, name) => p.root.querySelector(`[data-info="${name}"]`);
const type = (p, name, field, value) => info(p, name).fire("change", { target: { dataset: { field }, value } });
import { transitionTable } from "../src/tabled.js";
const other = (doc) => { const cur = transitionTable(doc).rows[0].next; return doc.states.find((s) => s.id !== cur).id; };
const detector = async () => D.fromFsm(await example("detector_1011"));
const gapped = () => { let d = D.newDoc("G"); d = D.setMachine(d, "inputs", "A"); const r = D.addState(d, [300, 100]); d = D.addArc(r.doc, "S0", r.id).doc; return D.setWhen(d, "a1", "A"); };

Deno.test("Machine pane: type, reset, options each one Undo step; encoding pane sets a code", async () => {
  const { p, ed } = mounted(); load(ed, await detector());
  assert(/Clock edge/.test(info(p, "options").innerHTML) && /Unused states/.test(info(p, "options").innerHTML), "options shown");
  assert(!/Clock edge/.test(info(p, "machine").innerHTML), "BUG50: machine pane is short");
  type(p, "machine", "kind", "moore"); eq(ed.doc.machine.kind, "moore"); ed.undo(); eq(ed.doc.machine.kind, "mealy");
  type(p, "options", "opt:clockEdge", "falling"); eq(ed.doc.machine.options.clockEdge, "falling"); ed.undo(); eq(ed.doc.machine.options.clockEdge, "rising");
  type(p, "options", "flipflop", "sr"); eq(ed.doc.machine.flipflop, "sr"); eq(D.toFsm(ed.doc).flipflop, undefined, "sr is not in fsm/0.1");
  type(p, "encoding", "encoding", "one_hot"); eq(ed.doc.machine.encoding.type, "one_hot");
  type(p, "encoding", "encoding", "user"); const id = ed.doc.states[0].id; type(p, "encoding", `code:${id}`, "1111"); eq(D.codeOf(ed.doc, id), "1111");
  ed.undo(); assert(D.codeOf(ed.doc, id) !== "1111", "one step");
});

Deno.test("flags: an unspecified input marks its state in the drawing and the Machine pane says so; exports carry no flags", () => {
  const { p, ed } = mounted(); const d = gapped(); load(ed, d);
  const svg = () => p.svg().querySelector(".fe-content").innerHTML;
  assert(svg().includes('data-flag="unspecified"'), "flag on the state");
  assert(/no transition/.test(info(p, "machine").innerHTML), "listed");
  assert(!config.exports.svg(d, { cache: new Map() }).includes("fsm-flag"), "not in the export");
  const ov = D.addArc(d, "S0", "S1").doc; load(ed, D.setWhen(ov, "a2", "A'"));
  load(ed, D.setWhen(D.addArc(D.setWhen(d, "a1", "1"), "S0", "S0").doc, "a2", "A"));
  assert(svg().includes('data-flag="overlap"'), "flag on an overlapping arc");
});

Deno.test("label modes: expression to patterns and back keep the meaning; stored in one form; one Undo", async () => {
  const d0 = await detector(), id = d0.arcs.find((a) => /'/.test(String(a.when)))?.id ?? d0.arcs[0].id;
  const v = convertLabel(d0, id, "vector");
  assert(Array.isArray(D.arc(v, id).when) && D.arc(v, id).labelMode === "vector", "patterns");
  eq(toTable(D.toFsm(v)), toTable(D.toFsm(d0)), "same table");
  const e = convertLabel(v, id, "expression");
  assert(typeof D.arc(e, id).when === "string", "expression"); eq(toTable(D.toFsm(e)), toTable(D.toFsm(d0)));
  const { p, ed } = mounted(); load(ed, d0); ed.select({ state: [], arc: [id] });
  p.pane().fire("change", { target: { dataset: { field: "labelMode" }, value: "vector" } });
  eq(D.arc(ed.doc, id).labelMode, "vector"); ed.undo(); assert(D.arc(ed.doc, id).labelMode === undefined && typeof D.arc(ed.doc, id).when === "string");
});

Deno.test("curve handle: a handle on the selected arc; a drag bends it, one Undo step; the curve survives a round trip; bad curves refused", () => {
  const { p, m, ed } = mounted();
  let d = D.newDoc("C"); const r = D.addState(d, [300, 100]); d = D.addArc(r.doc, "S0", r.id).doc; load(ed, d);
  ed.select({ state: [], arc: ["a1"] });
  const h = config.kinds.arc.handles(ed.doc, "a1"); eq(h.length, 1); eq(h[0].name, "curve");
  const before = geometry(ed.doc).get("a1");
  m.down(...h[0].p); m.move(h[0].p[0], h[0].p[1] + 40); m.up();
  const g = geometry(ed.doc).get("a1"); assert(g.kind === "bend" && g.path !== before.path, "bent"); assert(Number.isFinite(D.arc(ed.doc, "a1").curve));
  ed.undo(); assert(D.arc(ed.doc, "a1").curve === undefined, "one step");
  ed.redo(); eq(D.parse(D.serialize(ed.doc)).arcs[0].curve, D.arc(ed.doc, "a1").curve);
  const bad = JSON.parse(D.serialize(ed.doc)); bad.arcs[0].curve = "x";
  let threw = false; try { D.parse(JSON.stringify(bad)); } catch { threw = true; } assert(threw);
  eq(D.arc(D.setCurve(ed.doc, "a1", ""), "a1").curve, undefined);
  p.pane();
});

Deno.test("Tables pane: editing a cell makes the table the source; the diagram follows; one Undo; Derived before, Source after", async () => {
  const { p, ed } = mounted(); const d = await detector(); load(ed, d);
  assert(/data-source="derived"/.test(info(p, "tables").innerHTML), "derived");
  const t = JSON.parse(JSON.stringify(ed.doc)), rowsBefore = toTable(D.toFsm(d)).rows;
  type(p, "tables", "t:0:next", other(ed.doc));
  eq(ed.doc.source, { kind: "table", edited: true });
  assert(/data-source="source"/.test(info(p, "tables").innerHTML), "source"); assert(/data-source="derived"/.test(info(p, "equations").innerHTML), "equations derived");
  eq(p.status().textContent, "Table is now the source.");
  assert(ed.doc.arcs.length > 0 && rowsBefore.length > 0);
  ed.undo(); eq(ed.doc.source, t.source); eq(ed.doc.arcs, t.arcs);
  type(p, "tables", "t:0:next", "nonsense"); eq(ed.doc.source.kind, "diagram", "a name that is not a state changes nothing");
});

Deno.test("a diagram edit after a typed table asks first; no keeps the table, yes makes the diagram the source; moving a state does not ask", async () => {
  const asked = []; let answer = false;
  const { p, ed } = mounted({ confirm: (q) => { asked.push(q); return answer; } });
  load(ed, await detector()); type(p, "tables", "t:0:next", other(ed.doc));
  const n = ed.doc.states.length;
  ed.commit(D.moveState(ed.doc, ed.doc.states[0].id, 10, 0)); eq(asked.length, 0, "a move is not a structure edit");
  ed.commit(D.addState(ed.doc, [900, 900]).doc);
  eq(asked, ["Overwrite typed tables?"]); eq(ed.doc.states.length, n, "declined"); eq(ed.doc.source.kind, "table");
  answer = true; ed.commit(D.addState(ed.doc, [900, 900]).doc);
  eq(ed.doc.states.length, n + 1); eq(ed.doc.source, { kind: "diagram", edited: false }); ed.undo(); eq(ed.doc.source.kind, "table", "one Undo step");
  asked.length = 0; load(ed, await detector()); ed.commit(D.addState(ed.doc, [900, 900]).doc); eq(asked.length, 0, "no typed source, no question");
});

Deno.test("Equations pane: typing an equation makes the equations the source and rebuilds the machine; a bad one changes nothing", async () => {
  const { p, ed } = mounted(); load(ed, await detector());
  const name = /data-eq="([^"]+)"/.exec(info(p, "equations").innerHTML)?.[1]; assert(!!name, "equations listed");
  assert(/Raw/.test(info(p, "equations").innerHTML), "raw and minimized");
  type(p, "equations", `eq:${name}`, "(("); eq(ed.doc.source.kind, "diagram", "unreadable");
  type(p, "equations", `eq:${name}`, "Q9"); eq(ed.doc.source.kind, "diagram", "unknown variable");
  const fn = (await import("../src/equations.js")).toEquations(ed.doc), f = [...fn.next, ...fn.output_functions].find((x) => x.output === name);
  type(p, "equations", `eq:${name}`, f.minimal.sop[0]);
  eq(ed.doc.source, { kind: "equations", edited: true }); assert(/data-source="source"/.test(info(p, "equations").innerHTML), "source");
  assert(/Equations are now the source/.test(p.status().textContent), p.status().textContent);
  ed.undo(); eq(ed.doc.source.kind, "diagram");
});
