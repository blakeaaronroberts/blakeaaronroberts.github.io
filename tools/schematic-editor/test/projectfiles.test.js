// PX1.2: the Workbench ZIP is a project. Full-adder: today's files plus project.json and the data files; privacy; no author unless typed.
import { projectKeys, projectParts, projectZip } from "../src/projectfiles.js";
import { readZip } from "../../shared/src/zip-read.js";
import { openProject, STORAGE_KEYS, NEVER_EXPORTED } from "../../shared/src/project.js";
import { exportSvg } from "../src/export.js";
import * as D from "../src/doc.js";
import { moduleFile, testbenchFile } from "../src/svexport.js";
import { buildFullAdder } from "../examples/full-adder.js";
import { assert, assertEquals, pack } from "./helpers.js";

const doc = buildFullAdder(pack), id = doc.id;
const circuitText = D.serialize(doc, pack);
const dec = new TextDecoder(), enc = new TextEncoder();

/** The files the export wrote before PX1.2 (names and bytes), built from the real exporters where they run without a DOM. */
function todaysFiles() {
  const svg = exportSvg(doc, pack), m = moduleFile(doc, pack), tb = testbenchFile(doc, pack);
  const files = [
    { name: "figures/circuit.svg", data: svg },
    { name: "figures/circuit.png", data: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 1, 2]) },
    { name: `code/${m.name}`, data: m.text }, { name: `code/${tb.name}`, data: tb.text },
    { name: `data/${id}.json`, data: circuitText },
    { name: "data/truth-table.csv", data: "A,B,Cin,S,Cout\n0,0,0,0,0\n" },
    { name: "report.tex", data: "\documentclass{article}\n\begin{document}\nTitle\n\end{document}\n" },
  ];
  for (const f of files) assert(f.data !== undefined && f.data !== "", `${f.name} is empty`);
  return files;
}
const fakeStore = (values, log = []) => ({ get: (k) => { log.push(k); return values[k] ?? null; } });
const keys = projectKeys({ prefix: "figure-editor/", id });

Deno.test("keys are exactly the shared STORAGE_KEYS under the host prefix", () => {
  for (const s of STORAGE_KEYS) {
    const k = keys[s.part];
    assertEquals(k, s.key.replace("{id}", s.part === "truth" ? encodeURIComponent(id) : id).replace(/^timing-diagram\//, "figure-editor/timing-"), s.part);
  }
});

Deno.test("full-adder: the ZIP is today's files plus project.json and the data files", async () => {
  const files = todaysFiles();
  const store = fakeStore({
    [keys.truth]: '{"rows":[]}', [keys.simulator]: '{"v":1}', [keys.settings]: '{"grid":1}', [keys.history]: "SHOULD-NOT-BE-READ",
    [keys.timing]: '{"signal":[]}',
  });
  const parts = projectParts({ store, keys, given: { circuit: circuitText } });
  const { bytes, names } = await projectZip({ name: id, files, parts });
  const r = await openProject(bytes);
  assert(r.ok, JSON.stringify(r.problems));
  const z = new Map((await readZip(bytes)).files.map((e) => [e.name, e.data])), written = [...z.keys()].filter((n) => n !== "project.json").sort();
  const expected = [...files.map((f) => f.name), "circuit.json", "timing.json", "truth-table.json", "simulator.json", "settings.json"].sort();
  assertEquals(written, expected);
  assertEquals(names.slice().sort(), ["project.json", ...expected].sort());
  for (const f of files) {   // byte for byte what the export wrote before
    const want = typeof f.data === "string" ? enc.encode(f.data) : f.data;
    assertEquals(Array.from(z.get(f.name)), Array.from(want), f.name);
  }
  assertEquals(dec.decode(z.get("circuit.json")), circuitText);
  const roles = Object.fromEntries(r.manifest.files.map((x) => [x.path, x.role]));
  assertEquals([roles["circuit.json"], roles["timing.json"], roles["truth-table.json"], roles["simulator.json"], roles["settings.json"], roles["report.tex"], roles["figures/circuit.svg"]],
    ["circuit", "timing", "truth", "simulator", "settings", "derived", "derived"]);
  assertEquals(r.manifest.name, id);
});

Deno.test("earlier saves are not carried by default, and are with include.history", async () => {
  const store = fakeStore({ [keys.history]: '[{"x":1}]' });
  assert(!projectParts({ store, keys, given: { circuit: circuitText } }).some((p) => p.role === "history"));
  assert(projectParts({ store, keys, given: { circuit: circuitText }, include: { history: true } }).some((p) => p.path === "history/saves.json"));
});

Deno.test("parts that are absent are left out, not written empty", async () => {
  const parts = projectParts({ store: fakeStore({}), keys, given: { circuit: circuitText } });
  assertEquals(parts.map((p) => p.path), ["circuit.json"]);
});

Deno.test("only the named keys are read, never the author, tour, theme or embed keys", () => {
  const log = [];
  projectParts({ store: fakeStore({ "figure-editor/report-author": "A Person", "embed/autosave": "{}" }, log), keys, given: { circuit: circuitText } });
  const allowed = new Set(Object.values(keys));
  for (const k of log) assert(allowed.has(k), `read ${k}`);
  for (const n of NEVER_EXPORTED) assert(!log.includes(n), n);
  assert(!log.some((k) => /report-author|tour|private-theme|^embed\//.test(k)));
});

Deno.test("no report-author and no author unless typed; a typed author is written", async () => {
  const files = todaysFiles();
  const store = fakeStore({ "figure-editor/report-author": "Remembered Name" });
  const parts = projectParts({ store, keys, given: { circuit: circuitText } });
  const none = await projectZip({ name: id, files, parts });
  const text = dec.decode(none.bytes);
  assert(!text.includes("report-author") && !text.includes("Remembered Name"), "author leaked");
  assert(!("author" in none.manifest));
  const typed = await projectZip({ name: id, files, parts, author: "Typed Name", date: "2026-12-04" });
  assertEquals([typed.manifest.author, typed.manifest.date], ["Typed Name", "2026-12-04"]);
  const empty = await projectZip({ name: id, files, parts, author: "", date: "" });
  assert(!("author" in empty.manifest) && !("date" in empty.manifest));
});

Deno.test("privacy scan over every entry: no phone, email, local path or CV", async () => {
  const files = todaysFiles();
  const parts = projectParts({ store: fakeStore({ [keys.settings]: '{"grid":1}' }), keys, given: { circuit: circuitText } });
  const { bytes } = await projectZip({ name: id, files, parts, date: "2026-12-04" });
  const r = await openProject(bytes);
  const rules = [
    /(?<![\d.])(?:\+?1[\s.-]?)?\(?\b[2-9]\d{2}\)?[\s.-]\d{3}[\s.-]\d{4}\b(?![\d.])/, /\bGPA\b[^\n]{0,24}\d\.\d/i,
    /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/, /[A-Za-z]:\|\/Users\/|\/home\/[a-z]/, /_CV_/,
  ];
  for (const { name, data } of (await readZip(bytes)).files) {
    if (/\.png$/.test(name)) continue;
    const t = dec.decode(data);
    for (const re of rules) assert(!re.test(t), `${name} matches ${re}`);
  }
});

Deno.test("a PNG given as a Blob (what the page makes) is written as its bytes", async () => {
  const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 5, 6]);
  const { bytes } = await projectZip({ name: id, files: [{ name: "figures/circuit.png", data: new Blob([png], { type: "image/png" }) }], parts: [] });
  const z = new Map((await readZip(bytes)).files.map((e) => [e.name, e.data]));
  assertEquals(Array.from(z.get("figures/circuit.png")), Array.from(png));
  assert((await openProject(bytes)).ok);
});

// BD2: the Block Diagram's file rides in the project as diagram.json (role "diagram"), read from its own storage key.
Deno.test("the Block Diagram is carried as diagram.json with the role diagram, and only when it has something in it", async () => {
  assertEquals(keys.diagram, "figure-editor/block-diagram/source");
  const bd = '{"format":"block-diagram/0.1","title":"T","seq":1,"blocks":[{"id":"b1"}],"edges":[]}';
  const empty = '{"format":"block-diagram/0.1","title":"T","seq":0,"blocks":[],"edges":[]}';
  const store = fakeStore({ [keys.diagram]: bd });
  const parts = projectParts({ store, keys, given: { circuit: circuitText } });
  assertEquals(parts.map((p) => [p.role, p.path]), [["circuit", "circuit.json"], ["diagram", "diagram.json"]]);
  const live = projectParts({ store: fakeStore({}), keys, given: { circuit: circuitText, diagram: bd } });
  assertEquals(live.map((p) => p.path), ["circuit.json", "diagram.json"]);
  assertEquals(projectParts({ store: fakeStore({ [keys.diagram]: empty }), keys, given: { circuit: circuitText } }).map((p) => p.path), ["circuit.json"]);
  const { bytes } = await projectZip({ name: id, files: [], parts });
  const r = await openProject(bytes);
  assert(r.ok, JSON.stringify(r.problems));
  assertEquals(r.manifest.files.find((f) => f.path === "diagram.json").role, "diagram");
});

// SHELL1.11: the FSM module's file rides in the project as fsm.json (role "fsm"), fsm/0.1 text, only when a machine is drawn.
import { fsmCodec } from "../../figure-editor/src/fsmcodec.js";
const FSM01 = JSON.stringify({ schema: "fsm/0.1", id: "c", kind: "moore", inputs: ["E"], outputs: ["z"], reset: "S0", states: [{ id: "S0", outputs: { z: "0" } }, { id: "S1", outputs: { z: "1" } }], transitions: [{ from: "S0", to: "S1", when: "E" }, { from: "S1", to: "S0", when: "!E" }] });
Deno.test("SHELL1.11: the FSM is carried as fsm.json with the role fsm; stored file and fsm/0.1 text both work; a lone state is not carried", async () => {
  assertEquals(keys.fsm, "figure-editor/fsm-editor/fsm");
  const stored = fsmCodec.toStored(FSM01);
  const fromStore = projectParts({ store: fakeStore({ [keys.fsm]: stored }), keys, given: { circuit: circuitText }, fsmFromStored: fsmCodec.fromStored });
  assertEquals(fromStore.map((p) => [p.role, p.path]), [["circuit", "circuit.json"], ["fsm", "fsm.json"]]);
  assertEquals(JSON.parse(fromStore[1].data).schema, "fsm/0.1");
  const live = projectParts({ store: fakeStore({}), keys, given: { circuit: circuitText, fsm: FSM01 }, fsmFromStored: fsmCodec.fromStored });
  assertEquals(live.map((p) => p.path), ["circuit.json", "fsm.json"]);
  const lone = JSON.stringify({ ...JSON.parse(FSM01), states: [{ id: "S0", outputs: { z: "0" } }], transitions: [] });
  assertEquals(projectParts({ store: fakeStore({}), keys, given: { circuit: circuitText, fsm: lone }, fsmFromStored: fsmCodec.fromStored }).length, 1);
  assertEquals(projectParts({ store: fakeStore({ [keys.fsm]: stored }), keys, given: { circuit: circuitText } }).length, 1, "no codec: nothing is guessed");
  assertEquals(projectParts({ store: fakeStore({ [keys.fsm]: "not json" }), keys, given: { circuit: circuitText }, fsmFromStored: fsmCodec.fromStored }).length, 1);
  const r = await projectZip({ name: id, files: [], parts: live });
  assertEquals(r.manifest.files.find((f) => f.path === "fsm.json").role, "fsm");
});

Deno.test("SHELL1.11: a ZIP written without fsm.json (before SHELL1.11) opens as it did; the same ZIP with one lists it", async () => {
  const base = projectParts({ store: fakeStore({}), keys, given: { circuit: circuitText } });
  const old = await openProject((await projectZip({ name: id, files: [], parts: base })).bytes);
  assert(old.ok && !old.parts.some((p) => p.role === "fsm"), "older ZIP");
  const withFsm = projectParts({ store: fakeStore({}), keys, given: { circuit: circuitText, fsm: FSM01 }, fsmFromStored: fsmCodec.fromStored });
  const now = await openProject((await projectZip({ name: id, files: [], parts: withFsm })).bytes);
  assert(now.ok && now.parts.some((p) => p.role === "fsm" && p.status === "ready"), JSON.stringify(now.problems));
});
