// The FSM editor's configuration of the shared editor core, on a DOM stand-in. No browser, no MathJax.
import * as D from "../src/doc.js";
import { config } from "../src/config.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { projectSlug } from "../../shared/src/projectname.js";
import { mouse, page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

const mounted = (options = {}) => { const p = page(); return { p, m: mouse(p), ed: createEditor(p.root, config, { actions: false, className: "fsm", ...options }) }; };
const load = (ed, doc) => ed.load("fsm-diagram", D.serialize(doc));
/** Two states: S0 at (100,100), S1 at (300,100). */
function two() {
  let d = D.newDoc("T"), b;
  ({ doc: d, id: b } = D.addState(d, [300, 100]));
  return { doc: D.moveState(d, "S0", -20, -20), b };
}

Deno.test("the autosave key is the prefix and \"fsm\"; the format is the editor's own, not fsm/0.1", () => {
  const writes = {}, store = { setItem: (k, v) => (writes[k] = v), getItem: (k) => writes[k] ?? null };
  const real = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { value: store, configurable: true });
  try {
    const { ed } = mounted({ storage: "fsm-editor/" });
    ed.commit(D.addState(ed.doc, [300, 100]).doc); ed.destroy();
    eq(Object.keys(writes), ["fsm-editor/fsm"]);
    eq(JSON.parse(writes["fsm-editor/fsm"]).states.length, 2);
    assert(config.format.id === "fsm-diagram");
  } finally { if (real) Object.defineProperty(globalThis, "localStorage", real); else delete globalThis.localStorage; }
});

Deno.test("hits: a state by its circle with 4 px of margin, an arc by its line, states before arcs", () => {
  const { doc, b } = two(), r = D.addArc(doc, "S0", b), d = r.doc;
  const hit = (p) => [...config.kinds.state.hits(d, p).map((h) => ["state", h.id]), ...config.kinds.arc.hits(d, p, { cache: new Map() }).map((h) => ["arc", h.id])];
  eq(hit([100, 100]), [["state", "S0"]], "inside");
  eq(hit([100, 100 + D.RADIUS + 4])[0], ["state", "S0"], "4 px outside still hits");
  eq(hit([100, 100 + D.RADIUS + 5]), [], "5 px outside does not");
  assert(hit([200, 100]).some((h) => h[0] === "arc"), "on the arc line");
  eq(hit([200, 160]), [], "far from it");
  eq(Object.keys(config.kinds), ["state", "arc"]);
});

Deno.test("place a state: the button, then a click; snapped, selected, one Undo, a click too near says so", () => {
  const { p, m, ed } = mounted();
  p.press("State"); assert(p.svg().dataset.mode === "state");
  m.click(253, 147);
  eq(ed.doc.states.length, 2); eq([ed.doc.states[1].x, ed.doc.states[1].y], [250, 150]);
  eq(ed.selection.state, ["S1"]); eq(p.status().textContent, "State placed.");
  assert(p.svg().dataset.mode === "state", "the mode stays, to place more");
  m.click(255, 150);
  eq(ed.doc.states.length, 2); eq(p.status().textContent, "Too close to another state.");
  ed.undo(); eq(ed.doc.states.length, 1);
});

Deno.test("arc: drag from one state to another is one arc and one Undo; a loop on the same state; a miss says what to do", () => {
  const { p, m, ed } = mounted();
  const t = two(); load(ed, t.doc); p.press("Arc");
  m.down(500, 500); eq(p.status().textContent, "Start the arc on a state."); m.up();
  m.drag([100, 100], [300, 100]);
  eq(ed.doc.arcs.length, 1); eq([ed.doc.arcs[0].from, ed.doc.arcs[0].to], ["S0", "S1"]);
  eq(ed.selection.arc, [ed.doc.arcs[0].id]); eq(p.status().textContent, "Arc added.");
  ed.undo(); eq(ed.doc.arcs.length, 0);
  m.drag([100, 100], [100, 100]); eq([ed.doc.arcs[0]?.from, ed.doc.arcs[0]?.to], ["S0", "S0"]);
  m.drag([100, 100], [200, 300]); eq(ed.doc.arcs.length, 1); eq(p.status().textContent, "Drop the arc on a state.");
});

Deno.test("move a state: one drag is one Undo step, on the grid; its arcs follow", () => {
  const { m, ed } = mounted();
  const t = two(); load(ed, D.addArc(t.doc, "S0", t.b).doc);
  m.down(300, 100); m.move(310, 103); m.move(333, 152); m.up();
  eq([ed.doc.states[1].x, ed.doc.states[1].y], [330, 150]);
  ed.undo(); eq([ed.doc.states[1].x, ed.doc.states[1].y], [300, 100]);
});

Deno.test("the pane: machine fields when nothing is selected, then state and arc fields; one Undo per edit", () => {
  const { p, ed } = mounted();
  const t = two(), r = D.addArc(t.doc, "S0", t.b); load(ed, r.doc);
  const html = () => p.pane().innerHTML;
  assert(html().includes("Machine") && html().includes("Reset state"), "machine pane");
  ed.select({ state: ["S0"], arc: [] });
  assert(html().includes("State S0") && html().includes("Name") && html().includes("Code"), "state pane");
  ed.select({ state: [], arc: [r.id] });
  assert(html().includes("Arc S0 to S1") && html().includes("Condition"), "arc pane");
  ed.select({ state: [], arc: [r.id] });
  const next = config.onField(ed.doc, "when", "A'B", ed.selection);
  eq(D.arc(next, r.id).when, "A'B");
  assert(config.onField(ed.doc, "name", "x", ed.selection) === ed.doc, "a state field on an arc changes nothing");
  eq(config.onField(ed.doc, "kind", "mealy", { state: [], arc: [] }).machine.kind, "mealy");
});

Deno.test("Moore outputs appear on states, Mealy outputs on arcs", () => {
  const { doc, b } = two(), r = D.addArc(doc, "S0", b);
  const moore = config.pane(r.doc, { state: ["S0"], arc: [] }), mealy = config.pane(D.setMachine(r.doc, "kind", "mealy"), { state: [], arc: [r.id] });
  assert(moore.html.includes("Outputs") && moore.values["out:z"] === "0");
  assert(mealy.html.includes("Outputs") && mealy.values["out:z"] === "0");
  assert(!config.pane(r.doc, { state: [], arc: [r.id] }).html.includes("Outputs"), "not on a Moore arc");
  assert(!config.pane(D.setMachine(r.doc, "kind", "mealy"), { state: ["S0"], arc: [] }).html.includes("Outputs"), "not on a Mealy state");
});

Deno.test("delete: removing a state takes its arcs; the last state stays", () => {
  const { p, ed } = mounted();
  const t = two(); load(ed, D.addArc(t.doc, "S0", t.b).doc);
  ed.select({ state: [t.b], arc: [] }); p.press("Delete");
  eq(ed.doc.states.length, 1); eq(ed.doc.arcs.length, 0); eq(p.status().textContent, "State removed.");
  ed.select({ state: ["S0"], arc: [] }); p.press("Delete"); eq(ed.doc.states.length, 1, "the last state stays");
});

Deno.test("exports: project files hold the fsm, its layout and the drawing; the tables only for a complete machine", async () => {
  const fsm = JSON.parse(await Deno.readTextFile(new URL("../../shared/src/logic/model/examples/fsm/detector_1011.json", import.meta.url)));
  const d = D.fromFsm(fsm), cache = new Map();
  const files = (x) => new Map(config.exports.projectFiles(x, { cache }).map((f) => [f.path, f]));
  const f = files(d), stem = projectSlug(d.machine.title);
  eq([...f.keys()].sort(), ["fsm-layout.json", "fsm.json", `${stem}_fsm.svg`, `${stem}_fsm.tex`].sort(), "four files");
  eq([f.get("fsm.json").role, f.get("fsm-layout.json").role], ["source", "diagram"]);
  eq(JSON.parse(f.get("fsm.json").data), fsm, "fsm.json is the machine, unchanged and without positions");
  eq(Object.keys(JSON.parse(f.get("fsm-layout.json").data).states), fsm.states.map((x) => x.id), "positions keyed by state id");
  const cut = D.removeArc(d, d.arcs[0].id), g = files(cut);
  assert(g.has("fsm.json") && !g.has(`${stem}_fsm.tex`), "an incomplete machine gives no tables");
  assert(config.exports.latex(d).includes("State transitions"));
});

Deno.test("the page is the shared shell: a States pane holds the State button, the toolbar has Tool, Edit, View, File and Help, the count is in the status bar", () => {
  const { p, ed } = mounted();
  eq(p.bar().querySelectorAll(".fe-group").map((g) => g.attrs["aria-label"]), ["Tool", "Edit", "View", "File", "Help"]);
  eq(p.root.querySelector(".fe-symbols-pane").querySelectorAll("[data-cmd]").map((b) => b.dataset.cmd), ["state"]);
  assert(!p.bar().querySelector('[data-cmd="state"]'), "State is placed only from its pane");
  eq(ed.panes().map((x) => x.title), ["States", "Selection"]);
  eq(p.root.querySelector(".fe-sb-tool").textContent, "States 1");
  ed.commit(D.addState(ed.doc, [300, 100]).doc); eq(p.root.querySelector(".fe-sb-tool").textContent, "States 2");
  ed.destroy();
});
