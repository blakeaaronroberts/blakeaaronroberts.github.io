// The document model: autofill and typed text, repeats, orphans, unfilled sections, and the compiled LaTeX. No DOM.
import * as D from "../../block-diagram/src/doc.js";
import { autofill, diagramBlocks } from "../src/autofill.js";
import * as M from "../src/model.js";
import { presetById } from "../src/outline.js";
import { addInterface, addProperty, newInterfaceSet } from "../../shared/src/design/schema.js";
import { sampleDiagram, sampleRequirements } from "./sample.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const has = (s, part, m = "") => assert(s.includes(part), `${m} expected to find ${JSON.stringify(part)} in ${s.slice(0, 600)}`);
const lacks = (s, part, m = "") => assert(!s.includes(part), `${m} expected not to find ${JSON.stringify(part)}`);
const src = () => ({ diagram: sampleDiagram().doc, requirements: sampleRequirements() });

Deno.test("a new document starts empty; autofill sections start on auto", () => {
  const doc = M.newDoc(presetById("system-doc"));
  eq(doc.outline, null); eq(doc.outlineId, "system-doc");
  const items = M.expand ? [] : [];
  const r = M.compile(doc, {});
  assert(r.unfilled.length >= 10, "most sections are empty");
  has(r.tex, "% UNFILLED: Video link");
  has(r.tex, "\\documentclass[journal,onecolumn,11pt]{IEEEtran}");
  has(r.tex, "\\tableofcontents");
  has(r.tex, "\\section{Video link}"); has(r.tex, "\\subsection{Top Level Architecture}");
});

Deno.test("hints never reach the LaTeX", () => {
  const doc = M.newDoc(presetById("system-doc"));
  const r = M.compile(doc, src());
  for (const it of presetById("system-doc").sections) if (it.hint) lacks(r.tex, it.hint.slice(0, 30), it.id);
  lacks(r.tex, "{Put"); lacks(r.tex, "instructional team");
});

Deno.test("editing a section marks it manual and fills it; unfilled sections are listed", () => {
  let doc = M.newDoc(presetById("system-doc"));
  doc = M.setBody(M.setFront(M.setFront(doc, "title", "My_Proj & Co"), "authors", "Ann (ann1)\nBo (bo2)"), "video", "<https://example.org/v?a=1&b=2>");
  const r = M.compile(doc, {});
  has(r.tex, "\\title{My\\_Proj \\& Co}"); has(r.tex, "\\author{Ann (ann1), Bo (bo2)}");
  has(r.tex, "\\url{https://example.org/v?a=1&b=2}");
  assert(!r.unfilled.some((u) => u.id === "video"));
  assert(r.unfilled.some((u) => u.id === "description"));
  lacks(r.tex, "% UNFILLED: Video link");
  eq(M.sectionStatus(doc, M.expand?.[0] ?? { id: "video", hasBody: true, autofill: null }, {}), "filled");
  assert(M.isBlank("") && M.isBlank("  \n …") && !M.isBlank("a"));
});

Deno.test("autofill fills from the sources and follows them; typing overrides; autofill again restores", () => {
  let doc = M.newDoc(presetById("system-doc"));
  const item = { id: "ers", hasBody: true, autofill: "er", instance: null };
  eq(M.sectionStatus(doc, item, src()), "auto");
  eq(M.sectionStatus(doc, item, {}), "empty");
  has(M.sectionContent(doc, item, src()).body, "1. The system shall log data to the host.");
  doc = M.setBody(doc, "ers", "1. My own.");
  eq(M.sectionContent(doc, item, src()).mode, "manual"); eq(M.sectionStatus(doc, item, src()), "filled");
  has(M.compile(doc, src()).tex, "My own.");
  doc = M.setAuto(doc, "ers", true);
  has(M.compile(doc, src()).tex, "log data to the host");
});

Deno.test("autofill: engineering requirements list, system and architecture figures", () => {
  const r = autofill("er", src());
  eq(r.body, "1. The system shall log data to the host.\n2. The system shall draw less than 5 W.");
  const sys = autofill("system-diagram", src());
  has(sys.body, "![System-level block diagram](system_block_diagram.svg){#fig:system}");
  eq(sys.figures.map((f) => f.name), ["system_block_diagram"]);
  has(sys.figures[0].svg, "<svg");
  const arch = autofill("architecture-diagram", src());
  eq(arch.figures[0].name, "top_level_architecture");
  eq(autofill("er", {}).body, ""); has(autofill("er", {}).notes[0], "Requirements tool");
  has(autofill("system-diagram", {}).notes[0], "Block Diagram");
  has(autofill("nope", {}).notes[0], "Unknown");
});

Deno.test("autofill: system-level interface tables use only crossing interfaces, with direction and notes for short lists", () => {
  const r = autofill("system-interfaces", src());
  has(r.body, "Table: Interface Host_CPU_usb (input) {#tbl:if-host_cpu_usb}");
  has(r.body, "Table: Interface Mem_Host_log (output) {#tbl:if-mem_host_log}");
  lacks(r.body, "CPU_Mem_bus");
  has(r.body, "| voltage = 5 V |  |  |");
  has(r.body, "| Interface property | Why is this property this value? | How do you know it will be met? |");
  eq(r.notes, ["Interface Mem_Host_log has 1 of the 3 properties the course asks for."]);
});

Deno.test("autofill: block diagram, block interfaces and block list", () => {
  const s = src();
  const d = autofill("block-diagram", s, { block: "cpu" });
  has(d.body, "![CPU block diagram](block_cpu_diagram.svg){#fig:block-cpu}");
  const t = autofill("block-interfaces", s, { block: "CPU" });
  has(t.body, "Host_CPU_usb (input)"); has(t.body, "CPU_Mem_bus (output)"); lacks(t.body, "Mem_Host_log");
  has(autofill("block-diagram", s, { block: "Zed" }).notes[0], "no block named Zed");
  has(autofill("block-interfaces", s, {}).notes[0], "Name the block");
  eq(autofill("block-list", s).body, "- CPU\n- Mem");
  eq(diagramBlocks(s.diagram).map((b) => b.name), ["CPU", "Mem"]);
});

Deno.test("compile: block sections follow their instance name, figures are collected", () => {
  let doc = M.newDoc(presetById("jd1"));
  doc = M.addInstance(M.addInstance(doc, "block", { name: "CPU", owner: "Ann" }), "block", { name: "Mem" });
  const r = M.compile(doc, src());
  has(r.tex, "\\subsection{Block 1: CPU (owner: Ann)}"); has(r.tex, "\\subsection{Block 2: Mem (owner: [owner])}");
  eq(r.figures.map((f) => f.name).sort(), ["block_cpu_diagram", "block_mem_diagram", "system_block_diagram", "top_level_architecture"]);
  has(r.tex, "\\includegraphics[width=\\linewidth]{block_cpu_diagram}");
  has(r.tex, "\\label{fig:system}");
  doc = M.removeInstance(doc, "block", doc.repeats.block[0].key);
  doc = M.setBody(doc, `details-group/blocks@${doc.repeats.block[0].key}/description`, "Mem text");
  doc = M.setInstancesFromNames(doc, "block", ["Mem", "CPU"]);
  eq(doc.repeats.block.map((b) => b.name), ["Mem", "CPU"]);
  has(JSON.stringify(doc.sections), "Mem text");
  doc = M.setInstancesFromNames(doc, "block", ["CPU"]);
  lacks(JSON.stringify(doc.sections), "Mem text");
});

Deno.test("compile: references, citations, undefined citations and missing figure files are reported", () => {
  let doc = M.newDoc(presetById("system-doc"));
  doc = M.setBody(doc, "details-group/details", "Uses SPI [@spi99] and [@nope].\n\n![Board photo](board.png){#fig:board}");
  doc = M.setBody(doc, "references", "- [spi99] Motorola, \"SPI block guide,\" 2000.\n- [unused] X, \"Y,\" 2001.");
  let r = M.compile(doc, {});
  has(r.tex, "\\cite{spi99}"); has(r.tex, "\\bibitem{spi99} Motorola");
  const codes = r.warnings.map((w) => w.code);
  assert(codes.includes("cite-undefined") && codes.includes("ref-uncited") && codes.includes("figure-missing"), codes.join());
  eq(r.files, ["board.png"]);
  r = M.compile(doc, {}, ["board.png"]);
  assert(!r.warnings.some((w) => w.code === "figure-missing"));
  assert(r.tex.indexOf("\\begin{thebibliography}") < r.tex.indexOf("\\end{document}"));
});

Deno.test("the document round-trips through its file text and rejects other files", () => {
  let doc = M.newDoc(presetById("jd1"));
  doc = M.addInstance(M.setBody(M.setFront(doc, "title", "T"), "video", "v"), "block", { name: "A", owner: "O" });
  eq(M.parseDoc(M.serializeDoc(doc)), doc);
  for (const bad of ["not json", "{}", JSON.stringify({ format: "doc-generator/1", outlineId: "zz" })]) { let threw = false; try { M.parseDoc(bad); } catch { threw = true; } assert(threw, bad); }
  const custom = { format: "doc-outline/1", id: "lab", name: "Lab", sections: [{ id: "a", title: "A" }] };
  const d2 = M.newDoc(custom);
  eq(d2.outline.id, "lab"); eq(M.parseDoc(M.serializeDoc(d2)).outline, custom);
  eq(M.compile(d2, {}).unfilled, [{ id: "a", title: "A" }]);
});

Deno.test("unfilled sections print a red TODO line and load xcolor; the option turns it off", () => {
  const doc = M.newDoc(presetById("system-doc"));
  const r = M.compile(doc, {});
  has(r.tex, "\\textcolor{red}{TODO: Video link}"); has(r.tex, "\\usepackage{xcolor}"); has(r.tex, "% UNFILLED: Video link");
  const off = M.compile(doc, {}, [], { todoMarkers: false });
  lacks(off.tex, "\\textcolor"); lacks(off.tex, "xcolor"); has(off.tex, "% UNFILLED: Video link");
});

Deno.test("autofill: v2 and migrated v1 requirements", async () => {
  const { migrateToV2 } = await import("../../logic/requirements/src/index.js");
  const { classify } = await import("../src/sources.js");
  const v2 = { version: 2, title: "T", customers: [{ id: "C1", text: "Quiet." }], requirements: [
    { id: "R1", customerId: "C1", statement: "The system shall be quiet.", opener: "shall" }] };
  const k = classify(JSON.stringify(v2)); eq(k.kind, "requirements");
  has(autofill("er", { requirements: k.value }).body, "1. The system shall be quiet.");
  const m = migrateToV2(sampleRequirements());
  has(autofill("er", { requirements: m }).body, "2. The system shall draw less than 5 W.");
});

// ---- DG2.2: outline edits keep the text ----
import { addSection, moveSection, removeSection, renameSection } from "../src/outline-edit.js";
import { createSession as mkSession } from "../src/state.js";
const mem2 = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const filled = () => { const s = mkSession(); s.setBody("video", "V text"); s.setBody("description", "D text"); s.setBody("details-group/architecture", "A text"); return s; };
const bodyOf = (s, id) => s.doc.sections[id]?.body;

Deno.test("rename keeps text; the preset is copied with its origin and stays untouched", () => {
  const s = filled();
  eq(s.editOutline((o) => renameSection(o, "video", "Demo")), null);
  eq(bodyOf(s, "video"), "V text"); eq(s.doc.outline.origin.preset, "system-doc"); eq(s.items().find((i) => i.id === "video").title, "Demo");
  eq(presetById("system-doc").sections.find((n) => n.id === "video").title, "Video link");
});

Deno.test("move and nest keep text under the new path; remove orphans it; undo restores", () => {
  const s = filled();
  s.editOutline((o) => moveSection(o, "video", "details-group", 0));
  eq(bodyOf(s, "details-group/video"), "V text"); eq(bodyOf(s, "video"), undefined);
  s.editOutline((o) => moveSection(o, "architecture", null, 0));
  eq(bodyOf(s, "architecture"), "A text");
  s.editOutline((o) => removeSection(o, "description"));
  eq(s.doc.orphans, [{ id: "description", title: "System Description", body: "D text" }]);
  eq(bodyOf(s, "description"), undefined);
  s.undo(); eq(bodyOf(s, "description"), "D text"); eq(s.doc.orphans, []);
  s.undo(); s.undo(); s.undo(); eq(s.doc.outline, null); eq(bodyOf(s, "video"), "V text");
});

Deno.test("a refused edit changes nothing; orphans and blanks", () => {
  const s = filled(); const before = s.doc;
  assert(s.editOutline((o) => renameSection(o, "video", " ")).includes("title")); assert(s.doc === before);
  s.setBody("team", "   ");
  s.editOutline((o) => removeSection(o, "team"));
  eq(s.doc.orphans.length, 0, "blank text is not an orphan");

  s.editOutline((o) => removeSection(o, "video")); assert(!s.result().tex.includes("V text"), "orphan text never compiles");
});

Deno.test("reset to default restores the preset; text with a surviving id stays, the rest is orphaned", () => {
  const s = filled();
  s.editOutline((o) => addSection(o, null, 0, "Extra")); s.type("s1", "extra text");
  s.editOutline((o) => removeSection(o, "video"));
  eq(s.resetOutline(), null);
  eq(s.doc.outline, null); eq(s.doc.outlineId, "system-doc");
  eq(bodyOf(s, "description"), "D text"); eq(bodyOf(s, "video"), undefined);
  eq(s.doc.orphans.map((x) => x.id), ["video", "s1"]);
  eq(s.resetOutline(), null);   // already default: no-op
  s.undo(); eq(s.doc.outline.origin.preset, "system-doc");
});

Deno.test("repeat instance text follows its section", () => {
  const s = mkSession(); s.use(presetById("jd1"));
  s.addInstance("block", { name: "ADC" });
  const id = s.items().find((i) => i.instance && i.nodeId === "description").id; s.setBody(id, "adc text");
  s.editOutline((o) => renameSection(o, "description", "About"));
  eq(s.doc.sections[id].body, "adc text");
  s.editOutline((o) => moveSection(o, "description", "blocks", 0));
  const moved = s.items().find((i) => i.instance && i.nodeId === "description");
  eq(s.doc.sections[moved.id].body, "adc text");
});

Deno.test("restructure scenario: all text still compiled, order aside", () => {
  const s = filled(); const words = ["V text", "D text", "A text"];
  s.editOutline((o) => moveSection(o, "description", null, 0)); s.editOutline((o) => moveSection(o, "video", "details-group"));
  s.editOutline((o) => addSection(o, "description")); s.editOutline((o) => renameSection(o, "architecture", "Arch"));
  const tex = s.result().tex; for (const w of words) assert(tex.includes(w), w);
  eq(s.doc.orphans, []);
});

Deno.test("autosave round-trips edited outline and orphans; old docs without orphans load; hostile orphans cleaned", () => {
  const st = mem2(), t = { setTimeout: (f) => f(), clearTimeout() {} };
  const a = mkSession({ storage: () => st, key: "k" }); a.setBody("video", "keep"); a.editOutline((o) => removeSection(o, "video")); a.flush();
  const b = mkSession({ storage: () => st, key: "k" });
  eq(b.doc.orphans.map((x) => x.body), ["keep"]); assert(b.doc.outline && b.doc.outline.origin);
  const old = JSON.parse(M.serializeDoc(M.newDoc(presetById("jd1")))); delete old.orphans;
  eq(M.parseDoc(JSON.stringify(old)).orphans, []);
  old.orphans = [null, 5, { id: 3, title: {}, body: "x" }, { body: "" }, { id: "a", title: "t", body: "ok" }];
  eq(M.parseDoc(JSON.stringify(old)).orphans, [{ id: "", title: "", body: "x" }, { id: "a", title: "t", body: "ok" }]);
});

Deno.test("autofill: a linked arrow takes its interface properties, why and how; unlinked arrows keep their props", () => {
  const sd = sampleDiagram(), s = src(), e = sd.doc.edges.find((x) => x.id === sd.down);
  let { set, id } = addInterface(newInterfaceSet(), { type: "usb", from: e.from.block, to: e.to.block });
  ({ set } = addProperty(set, id, { name: "current", value: "2 A", why: { kind: "er", ref: "R1", text: "Host limit" }, how: { kinds: ["datasheet"], text: "Datasheet p3" } }));
  s.diagram = { ...s.diagram, edges: s.diagram.edges.map((x) => (x.id === sd.down ? { ...x, interfaceId: id } : x)) };
  const r = autofill("system-interfaces", { ...s, interfaces: set }), r0 = autofill("system-interfaces", s);
  has(r.body, "| current = 2 A | Host limit | Datasheet p3 |");
  lacks(r.body, "voltage = 5 V", "props replaced by the interface");
  has(r.body, "(input)");
  has(r0.body, "voltage = 5 V");   // no interface set: the arrow's own props
  eq(autofill("system-interfaces", { ...s, interfaces: newInterfaceSet() }).body, r0.body, "an unknown link falls back to the props");
  has(autofill("block-interfaces", { ...s, interfaces: set }, { block: "CPU" }).body, "current = 2 A");
});

Deno.test("PLAN1F: er-trace and verification adapters; refresh never overwrites a hand edit", () => {
  const reqs = { customers: [{ id: "C1", text: "Fast" }], requirements: [{ id: "R1", statement: "Shall be fast.", customerId: "C1", check: { setup: "bench", steps: "run", passRule: "<1s", result: "pass" } }, { id: "R2", statement: "Shall be small." }] };
  const ifs = { format: "design-interfaces/0.1", seq: 1, interfaces: [{ id: "I1", type: "usb", from: "outside", to: "system", erIds: ["R1"], pseq: 1, properties: [{ id: "P1", name: "v", value: "5", checks: { b1: { setup: "s", steps: "t", passRule: "p", result: "fail" } } }] }] };
  const t = autofill("er-trace", { requirements: reqs, interfaces: ifs });
  has(t.body, "| R1 |"); has(t.body, "C1: Fast"); has(t.body, "I1"); has(t.body, "pass"); has(t.notes[0], "R2");
  const v = autofill("verification", { requirements: reqs, interfaces: ifs });
  has(v.body, "I1.P1"); has(v.body, "fail"); has(v.body, "bench");
  has(autofill("er-trace", {}).notes[0], "Requirements tool");
  has(autofill("verification", { requirements: { requirements: [{ id: "R1", statement: "x" }] } }).notes[0], "verification");
  let doc = M.newDoc(presetById("system-doc"));
  doc = M.setBody(doc, "ers", "Mine.");
  const item = { id: "ers", hasBody: true, autofill: "er", instance: null };
  eq(M.sectionContent(doc, item, { requirements: reqs }).body, "Mine.");
});

Deno.test("DOCFIG: the preamble loads float, so [H] compiles with IEEEtran", () => {
  const r = M.compile(M.newDoc(presetById("system-doc")), {});
  has(r.tex, "\\documentclass[journal,onecolumn,11pt]{IEEEtran}"); has(r.tex, "\\usepackage{float}");
});

Deno.test("open arrows: a free end is a system interface with its own name; direction follows the arrowhead; table ids do not repeat", () => {
  let { doc, id: a } = D.addBlock(D.newDoc("T"), "square", [0, 0], [3, 3]);
  doc = D.setBlockField(doc, a, "name", "CPU");
  const add = (from, to, mode) => { doc = D.addEdge(doc, from, to, mode).doc; };
  add({ block: a, port: "@s3" }, { at: [30, 160], name: "USB" });
  add({ at: [-100, 30], name: "USB" }, { block: a, port: "@w3" });
  add({ block: a, port: "@n3" }, { at: [30, -100], name: "Power" }, "start");
  for (const [name, ctx] of [["system-interfaces", {}], ["block-interfaces", { block: "CPU" }]]) {
    const r = autofill(name, { diagram: doc }, ctx);
    has(r.body, "Table: Interface USB (output) {#tbl:if-usb}"); has(r.body, "Table: Interface USB (input) {#tbl:if-usb_2}");
    has(r.body, "Table: Interface Power (input) {#tbl:if-power}");
    eq(r.notes.length, 3, "only the short property lists are noted"); assert(r.notes.every((n) => n.includes("of the 3 properties")), r.notes.join());
  }
  for (const [name, ctx] of [["system-diagram", {}], ["architecture-diagram", {}], ["block-diagram", { block: "CPU" }]]) has(autofill(name, { diagram: doc }, ctx).figures[0].svg, "Power");
});
