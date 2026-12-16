// FSM2.10 (Output pane) and FSM2.11 (exports). The DOM stand-in, no browser, no MathJax.
import * as D from "../src/doc.js";
import { config } from "../src/config.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { KEY, circuitOf as workbenchCircuit, take } from "../../shared/src/handoff.js";
import { projectSlug } from "../../shared/src/projectname.js";
import { buildProject, openProject } from "../../shared/src/project.js";
import { circuitHandoff, createOutputPane, schematicUrl, timingHandoff, timingUrl } from "../src/output.js";
import { exportItems, extraFiles } from "../src/files.js";
import { toSv } from "../src/sv.js";
import { page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const example = async (name) => D.fromFsm(JSON.parse(await Deno.readTextFile(new URL(`../../shared/src/logic/model/examples/fsm/${name}.json`, import.meta.url))));
const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };

Deno.test("hand-off round trip: the circuit goes through the hand-off store and the schematic reads the same text", async () => {
  const d = await example("detector_1011"), s = store();
  const made = circuitHandoff(d);
  eq(made.format, "circuit");
  assert(JSON.parse(made.text).schema.startsWith("circuit/"), "a circuit file");
  const env = { storage: s, href: () => "https://x.test/site/tools/fsm-editor/", go: (u) => (env.went = u.href ?? String(u)) };
  const out = createOutputPane(env);
  await out.run(d, "schematic", {}, { say() {}, download() {}, settled: async () => d });
  assert(s.m.has(KEY), "stashed under the hand-off key");
  assert(env.went === "https://x.test/site/tools/schematic-editor/?handoff=1", env.went);
  const got = take(s);
  eq(got.format, "circuit"); eq(got.text, made.text);
  eq(workbenchCircuit(got), { text: made.text }, "the loader takes it as it is");
  assert(!s.m.has(KEY), "read once");
  eq(schematicUrl("https://x.test/tools/fsm-editor/index.html").href, "https://x.test/tools/schematic-editor/?handoff=1");
});

Deno.test("hand-off: an incomplete machine says why and stores nothing", async () => {
  const d = D.removeArc(await example("detector_1011"), (await example("detector_1011")).arcs[0].id), s = store(), said = [];
  let threw = ""; try { circuitHandoff(d); } catch (e) { threw = e.message; }
  assert(threw.length > 10, "a sentence");
  const out = createOutputPane({ storage: s, href: () => "https://x.test/tools/fsm-editor/", go() { throw new Error("must not go"); } });
  await out.run(d, "schematic", {}, { say: (m, err) => said.push([m, err]), settled: async () => d });
  eq(s.m.size, 0); eq(said.length, 1); assert(said[0][1] === true);
});

Deno.test("hand-off: the timing diagram gets a WaveDrom source from the sequence", async () => {
  const d = await example("detector_1011"), s = store();
  const w = timingHandoff(d, "1011");
  const names = w.signal.map((x) => x.name);
  assert(names[0] === "CLK" && names.includes("state"), names.join());
  const env = { storage: s, href: () => "https://x.test/tools/fsm-editor/", go: (u) => (env.went = u.href) };
  const out = createOutputPane(env);
  out.onField(d, "sequence", "1011");
  await out.run(d, "timing", {}, { say() {}, settled: async () => d });
  eq(JSON.parse(s.m.get("timing-diagram/source")), w);
  eq(env.went, "https://x.test/tools/timing-diagram/");
  eq(timingUrl("https://x.test/tools/fsm-editor/").href, "https://x.test/tools/timing-diagram/");
});

Deno.test("copy and download: the text on the clipboard and in the file is the text of the generator", async () => {
  const d = await example("detector_1011"), stem = projectSlug(d.machine.title), env = { clipboard: { writeText: async (t) => (env.copied = t) }, storage: store(), href: () => "https://x.test/" };
  const out = createOutputPane(env), said = [], files = [];
  const ctx = { say: (m, err) => said.push([m, !!err]), download: (data, name, type) => files.push({ data, name, type }), settled: async () => d, name: () => stem };
  await out.run(d, "copy", { item: "sv" }, ctx);
  eq(env.copied, toSv(d)); eq(said.at(-1), ["Copied.", false]);
  await out.run(d, "download", { item: "sv" }, ctx);
  eq(files[0].name, `${stem}_fsm.sv`); eq(files[0].data, toSv(d));
  await out.run(d, "download", { item: "steps" }, ctx);
  eq(files[1].name, `${stem}_fsm_steps.md`); assert(files[1].data.includes("## State table"));
  await out.run(d, "download", { item: "eq-tex" }, ctx);
  assert(files[2].name.endsWith("_fsm_equations.tex") && files[2].data.includes("&="), files[2].data);
  await out.run(d, "download", { item: "tab-svg" }, ctx);
  assert(files[3].name.endsWith("_fsm_tables.svg") && files[3].data.startsWith("<svg") && !/#[0-9a-f]{3,8}\b/i.test(files[3].data.replace(/#000000/g, "")), "svg, ink only");
  await out.run(d, "download", { item: "csv-trans" }, ctx);
  assert(files[4].name.endsWith("_fsm_transition_table.csv") && files[4].data.split("\n")[0].includes("State"), files[4].data);
});

Deno.test("the Output pane lists every output and says why one is missing", async () => {
  const d = await example("detector_1011"), out = createOutputPane({});
  const html = out.html(d);
  for (const id of ["circuit", "sv", "steps", "eq-tex", "tab-tex", "csv-state", "csv-trans", "eq-svg", "tab-svg"]) assert(html.includes(`data-item="${id}"`), id);
  assert(html.includes('data-action="exportAll"') && !html.includes('data-action="schematic"') && !html.includes('data-action="timing"') && !html.includes('data-action="workbench"'), "BUG28: no send-to buttons");
  const bad = out.html(D.removeArc(d, d.arcs[0].id));
  assert(bad.includes("fsm-hint"), "a hint for the machine that cannot be written");
});

Deno.test("export all: the project ZIP lists the figure, the sources and every output", async () => {
  const d = await example("detector_1011"), stem = projectSlug(d.machine.title), cache = new Map();
  const names = config.exports.projectFiles(d, { cache }).map((f) => f.path).sort();
  eq(names, [
    "fsm-layout.json", "fsm-options.json", "fsm.json",
    `${stem}_fsm.sv`, `${stem}_fsm.svg`, `${stem}_fsm.tex`, `${stem}_fsm_circuit.json`, `${stem}_fsm_equations.svg`, `${stem}_fsm_equations.tex`,
    `${stem}_fsm_state_table.csv`, `${stem}_fsm_steps.md`, `${stem}_fsm_tables.svg`, `${stem}_fsm_tables.tex`, `${stem}_fsm_transition_table.csv`,
  ].sort());
  const o = config.exports.projectFiles(d, { cache }).find((f) => f.path === "fsm-options.json");
  eq(JSON.parse(o.data), JSON.parse(D.optionsText(d))); eq(o.role, "settings");
  // the ZIP opens and every file in it is listed in the manifest
  const { manifest, bytes } = await buildProject({ name: stem, tool: "fsm-diagram", files: config.exports.projectFiles(d, { cache }) });
  const r = await openProject(bytes);
  assert(r.ok, JSON.stringify(r.problems));
  eq(manifest.files.map((f) => f.path).sort(), names, "the manifest lists every file");
});

Deno.test("export all: an incomplete machine gets the sources and the figure, and no tables or code", async () => {
  const d0 = await example("detector_1011"), d = D.removeArc(d0, d0.arcs[0].id), stem = projectSlug(d.machine.title);
  const names = config.exports.projectFiles(d, { cache: new Map() }).map((f) => f.path).sort();
  eq(names, ["fsm-layout.json", "fsm-options.json", "fsm.json", `${stem}_fsm.svg`].sort());
});

Deno.test("export items: the file names and kinds", async () => {
  const d = await example("detector_1011"), stem = "m";
  const items = exportItems(d, { stem });
  eq(items.map((i) => i.id), ["circuit", "sv", "steps", "eq-tex", "tab-tex", "csv-state", "csv-trans", "eq-svg", "tab-svg"]);
  assert(items.every((i) => i.name.startsWith("m_fsm") && typeof i.make === "function"));
  eq(items.filter((i) => i.image).map((i) => i.id), ["eq-svg", "tab-svg"]);
  const withTiming = exportItems(d, { stem, sequence: "1011" });
  assert(withTiming.some((i) => i.id === "timing"), "a sequence adds the timing file");
  assert(extraFiles(d, { stem }).every((f) => f.role === "derived"));
});

Deno.test("exports refuse while labels are untypeset: downloads, Export all and the project", async () => {
  const d = await example("traffic_light");   // its labels are TeX: nothing has typeset them on the stand-in
  const p = page(), ed = createEditor(p.root, config, { actions: false, className: "fsm" });
  ed.load("fsm-diagram", D.serialize(d));
  let msg = ""; try { await ed.exports.svg(); } catch (e) { msg = e.message; }
  assert(/could not be typeset/.test(msg), `core refuses the figure: ${msg}`);
  const out = createOutputPane({ clipboard: { writeText: async () => { throw new Error("must not copy a refused export"); } } }), said = [], files = [];
  // the editor hands the pane its context; here the context is the editor's own refusal
  const settled = async () => { await ed.ready(); return (await ed.exports.formats.latex(), ed.doc); };
  for (const action of ["download", "exportAll"]) {
    await out.run(ed.doc, action, { item: "sv" }, { say: (m, err) => said.push([m, !!err]), download: (...a) => files.push(a), settled, exportAll: async () => (await ed.exports.project()).bytes, name: () => "t" });
  }
  eq(files.length, 0, "nothing was written");
  assert(said.length === 2 && said.every(([m, err]) => err && /could not be typeset/.test(m)), JSON.stringify(said));
  ed.destroy();
});

// FSM2.11b and FSM2.12
import { docOfCircuit, docOfHandoff, docOfSv, docOfText } from "../src/reverse.js";
import { circuitOf } from "../src/circuit.js";
import { stash } from "../../shared/src/handoff.js";
import { readMachine } from "../../shared/src/logic/machine.js";
import { toTable } from "../../shared/src/logic/model/fsm/fsm.mjs";

Deno.test("timing hand-off asks before replacing a different stored source", async () => {
  const d = await example("detector_1011"), s = store(), asked = [];
  const env = { storage: s, href: () => "https://x.test/tools/fsm-editor/", go() {}, confirm: (q) => (asked.push(q), env.answer) };
  const out = createOutputPane(env), ctx = () => ({ say() {}, download() {}, settled: async () => d });
  const key = "timing-diagram/source"; out.onField(d, "sequence", "1011");
  await out.run(d, "timing", {}, ctx()); eq(asked.length, 0, "empty: no confirm"); assert(s.m.has(key));
  const mine = s.m.get(key); asked.length = 0;
  await out.run(d, "timing", {}, ctx()); eq(asked.length, 0, "identical: no confirm");
  s.m.set(key, '{"signal":[{"name":"mine"}]}'); env.answer = false;
  await out.run(d, "timing", {}, ctx()); eq(asked.length, 1, "different: asks"); eq(s.m.get(key), '{"signal":[{"name":"mine"}]}', "declined keeps it");
  env.answer = true;
  await out.run(d, "timing", {}, ctx()); eq(s.m.get(key), mine, "accepted replaces");
  s.m.set(key, "   "); asked.length = 0;
  await out.run(d, "timing", {}, ctx()); eq(asked.length, 0, "blank counts as empty");
});

const behaviour = (doc) => { const m = readMachine(circuitOf(doc)); return { kind: m.kind, inputs: m.fsm.inputs.length, rows: toTable(m.fsm).rows.map((r) => [r.state, r.inputs, r.next, JSON.stringify(r.outputs)]).length }; };

Deno.test("reverse: circuit -> fsm -> circuit is equivalent", async () => {
  for (const name of ["detector_1011", "traffic_light"]) {
    const d = await example(name), c1 = circuitOf(d), back = docOfCircuit(JSON.stringify(c1)), c2 = circuitOf(back);
    const a = readMachine(c1), b = readMachine(c2);
    eq(b.kind, a.kind, name); eq(b.fsm.inputs, a.fsm.inputs, name); eq(b.fsm.outputs, a.fsm.outputs, name);
    eq(toTable(b.fsm).rows.map((r) => [r.inputs, r.next_code, r.outputs]), toTable(a.fsm).rows.map((r) => [r.inputs, r.next_code, r.outputs]), name);
    eq(behaviour(back), behaviour(d), name);
  }
});

Deno.test("reverse: SystemVerilog in, a non-machine circuit refused, hand-off read once", async () => {
  const d = await example("detector_1011");
  eq(docOfText(toSv(d)).machine.inputs, d.machine.inputs, "sv by text");
  eq(docOfSv(toSv(d)).states.length, d.states.length);
  let said = ""; try { docOfCircuit(JSON.stringify({ schema: "circuit/0.2", elements: [], wires: [] })); } catch (e) { said = e.message; }
  assert(said.length > 10, "refusal sentence");
  try { docOfText("nonsense"); said = ""; } catch (e) { said = e.message; } assert(said, "not sv");
  const s = store(); stash(s, circuitHandoff(d));
  const got = docOfHandoff(s); assert(got.doc && got.doc.states.length === d.states.length, "doc from hand-off");
  eq(docOfHandoff(s), null, "read once");
  stash(s, { format: "circuit", text: "{}" }); assert(docOfHandoff(s).error, "error sentence");
});
