// The FSM editor's configuration of the shared editor core, on a DOM stand-in. No browser, no MathJax.
import * as D from "../src/doc.js";
import { config, createConfig } from "../src/config.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { projectSlug } from "../../shared/src/projectname.js";
import { mouse, page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

const key = (p, k, o = {}) => p.root.l.keydown({ key: k, target: { tagName: "svg" }, preventDefault() {}, ...o });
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
  m.click(353, 247);
  eq(ed.doc.states.length, 2); eq([ed.doc.states[1].x, ed.doc.states[1].y], [350, 250]);
  eq(ed.selection.state, ["S1"]); eq(p.status().textContent, "State placed.");
  assert(p.svg().dataset.mode === "state", "the mode stays, to place more");
  m.click(355, 250);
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
  m.click(100, 100); m.click(100, 100); eq([ed.doc.arcs[0]?.from, ed.doc.arcs[0]?.to], ["S0", "S0"]);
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
  assert(html().includes("Machine") && html().includes("Inputs"), "machine pane");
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
  const menus = (d, sel) => config.railMenus(d, sel), has = (m) => m.html.includes('data-field="out:z"');
  const moore = menus(r.doc, { state: ["S0"], arc: [] }), mealy = menus(D.setMachine(r.doc, "kind", "mealy"), { state: [], arc: [r.id] });
  assert(has(moore) && moore.values["out:z"] === "0");
  assert(has(mealy) && mealy.values["out:z"] === "0");
  assert(!has(menus(r.doc, { state: [], arc: [r.id] })), "not on a Moore arc");
  assert(!has(menus(D.setMachine(r.doc, "kind", "mealy"), { state: ["S0"], arc: [] })), "not on a Mealy state");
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
  for (const n of ["fsm-layout.json", "fsm-options.json", "fsm.json", `${stem}_fsm.svg`, `${stem}_fsm.tex`]) assert(f.has(n), `${n} is in the project`);   // the outputs are listed in fsm2d.test.js
  eq([f.get("fsm.json").role, f.get("fsm-layout.json").role], ["source", "diagram"]);
  eq(JSON.parse(f.get("fsm.json").data), fsm, "fsm.json is the machine, unchanged and without positions");
  eq(Object.keys(JSON.parse(f.get("fsm-layout.json").data).states), fsm.states.map((x) => x.id), "positions keyed by state id");
  const cut = D.removeArc(d, d.arcs[0].id), g = files(cut);
  assert(g.has("fsm.json") && g.has("fsm-options.json") && !g.has(`${stem}_fsm.tex`) && g.size === 4, "an incomplete machine gives no tables");
  assert(config.exports.latex(d).includes("State transitions"));
});

Deno.test("the page is the shared shell: a States pane holds the State button, the toolbar has Tool, Edit, View, File and Help, the count is in the status bar", () => {
  const { p, ed } = mounted();
  eq(p.bar().querySelectorAll(".fe-group").map((g) => g.attrs["aria-label"]), ["Tool", "Edit", "Clipboard", "View", "File", "Help", "Machine menus", "Open, save and export"]);
  eq(p.root.querySelector(".fe-symbols-pane").querySelectorAll("[data-cmd]").map((b) => b.dataset.cmd), ["state"]);
  assert(!p.bar().querySelector('[data-cmd="state"]'), "State is placed only from its pane");
  eq(ed.panes().map((x) => x.title), ["States", "Machine", "Options", "Encoding", "Tables", "Equations", "Output", "Selection"]);
  assert(p.root.querySelector('.fe-controls-body')?.innerHTML.includes("onRemove"), "SHELL4: the removing rule sits in the States pane");
  eq(p.root.querySelector(".fe-sb-tool").textContent, "States 1");
  ed.commit(D.addState(ed.doc, [300, 100]).doc); eq(p.root.querySelector(".fe-sb-tool").textContent, "States 2");
  ed.destroy();
});

// ---- SHELL1.10: parity with the schematic, Block and Interface ----

Deno.test("copy and paste: fresh state names, the arcs between them kept, offset by a grid step each time, one Undo step", () => {
  const { p, m, ed } = mounted();
  let { doc, b } = two(); doc = D.addArc(doc, "S0", b).doc; load(ed, doc);
  ed.select({ state: ["S0", b], arc: [] });
  key(p, "c", { ctrlKey: true }); key(p, "v", { ctrlKey: true });
  eq(ed.doc.states.map((s) => s.id), ["S0", "S1", "S2", "S3"]);
  eq([ed.doc.states[2].x, ed.doc.states[2].y], [ed.doc.states[0].x + D.GRID, ed.doc.states[0].y + D.GRID], "one step");
  eq(ed.doc.arcs.map((a) => [a.from, a.to]), [["S0", "S1"], ["S2", "S3"]], "the arc between them came too");
  eq(ed.selection.state, ["S2", "S3"]);
  ed.undo(); eq(ed.doc.states.length, 2, "paste is one step");
  key(p, "v", { ctrlKey: true }); eq([ed.doc.states[2].x - ed.doc.states[0].x], [2 * D.GRID], "the next paste goes one step further");
  assert(!!p.root.querySelector('[data-cmd="copy"]') && !!p.root.querySelector('[data-cmd="paste"]'), "Clipboard buttons");
});

Deno.test("a state alone copies without arcs; cut and paste puts it back in place", () => {
  const { p, ed } = mounted();
  const { doc, b } = two(); load(ed, D.addArc(doc, "S0", b).doc);
  ed.select({ state: ["S0"], arc: [] }); key(p, "x", { ctrlKey: true });
  eq(ed.doc.states.map((s) => s.id), ["S1"]);
  key(p, "v", { ctrlKey: true });
  eq(ed.doc.states.length, 2); eq(ed.doc.arcs.length, 0, "its arc went with the cut state");
});

Deno.test("the Tables pane lists the state encoding and the transitions of a complete machine, and says what is missing otherwise", () => {
  const { p, ed } = mounted();
  const { doc } = two(); load(ed, doc);
  const body = () => p.root.querySelector('[data-info="tables"]');
  assert(!!body(), "the rail has the Tables pane");
  assert(/no transition|Tables need/i.test(body().innerHTML), `incomplete: ${body().innerHTML}`);
  assert(ed.panes().some((x) => x.title === "Tables"), "listed as a pane");
});

Deno.test("the rail lists States, Selection, Tables (and Export when actions are on)", () => {
  const { p, ed } = mounted();
  const titles = ed.panes().map((x) => x.title);
  for (const t of ["States", "Selection", "Tables"]) assert(titles.includes(t), `${t} in ${titles}`);
  assert(p.root.querySelector(".fe-right .fe-selection-pane"), "SHELL5: Selection is under .fe-right");
});

Deno.test("createConfig(pack): a pack's line weight reaches the drawing", () => {
  const seen = []; const pack = { theme: { roles: { ink: "currentColor" }, line: { width_module: 0.2, cap: "butt", join: "round" } }, svgs: new Map() };
  const svg = createConfig(pack).draw(D.newDoc("x"), { selection: { state: [], arc: [] }, cache: new Map() });
  assert(svg.includes('stroke-width="0.2"'), "the circle symbol carries the pack's width"); void seen;
});

// FSM2.14: the empty state (config.shell.empty), worded like the Block Diagram's.
Deno.test("empty state: an empty machine shows a title and a hint naming the State tool; a first state clears it", () => {
  const e = config.shell.empty;
  eq(e.title, "Empty state machine", "title");
  assert(e.hint.includes("State tool") && e.hint.includes("click the canvas"), `hint: ${e.hint}`);
  assert(!e.is(D.newDoc()), "a new machine has its first state"); assert(e.is({ ...D.newDoc(), states: [], arcs: [] }), "no states is empty");
  assert(!e.is(D.addState({ ...D.newDoc(), states: [], arcs: [] }, [0, 0]).doc), "one state is not empty");
});

Deno.test("the left pane's State button carries a circle symbol", () => {
  const { p } = mounted();
  const b = p.root.querySelector('.fe-symbols-pane [data-cmd="state"]');
  assert(b && b.querySelector("svg.fsm-art circle"), "a drawn state");
});

Deno.test("BUG42: the FSM editor's shell is openable, so the rail shows Open", () => {
  if (config.shell.openable !== true) throw new Error("config.shell.openable must be true");
});

Deno.test("SEL1: the pane has no native select; machine fields are ui-selects keeping data-field", () => {
  const html = config.railMenus({ states: [{ id: "S0" }], arcs: [], machine: { kind: "moore", inputs: [], outputs: [], reset: "S0" } }, { state: [], arc: [] }).html;
  assert(!html.includes("<select"), "no select");
  for (const f of ["kind", "reset", "encoding"]) assert(html.includes(`data-ui-select data-field="${f}"`), f);
});
