// Sources read from other tools' autosaves and files, the project ZIP round trip, and the session's autosave and Undo.
import * as M from "../src/model.js";
import { presetById } from "../src/outline.js";
import { buildDocProject } from "../src/projectio.js";
import { createSession } from "../src/state.js";
import { classify, readFile, readSources } from "../src/sources.js";
import { addInterface, addProperty, newInterfaceSet } from "../../shared/src/design/schema.js";
import { sampleDiagram, sampleRequirements } from "./sample.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };
const diagText = () => JSON.stringify(sampleDiagram().doc);
const timers = () => { const q = []; return { setTimeout: (f) => (q.push(f), q.length), clearTimeout: () => {}, run: () => q.splice(0).forEach((f) => f()) }; };

Deno.test("classify tells the files apart and refuses others with a reason", () => {
  eq(classify(diagText()).kind, "diagram");
  eq(classify(JSON.stringify(sampleRequirements())).kind, "requirements");
  eq(classify(JSON.stringify({ version: 1, doc: sampleRequirements() })).kind, "requirements");
  eq(classify(M.serializeDoc(M.newDoc(presetById("jd1")))).kind, "document");
  assert(classify("x").why.includes("JSON")); assert(classify("{}").why.includes("Not a"));
});

Deno.test("sources are read from the keys the tools autosave to, interface first, nothing else", () => {
  const s = mem();
  s.setItem("block-diagram/source", diagText());
  s.setItem("requirements/requirements", JSON.stringify({ version: 1, doc: sampleRequirements() }));
  s.setItem("other/key", diagText());
  const r = readSources(s);
  assert(r.diagram && r.requirements);
  eq(readSources(mem()), { diagram: null, requirements: null, interfaces: null });
  eq(readSources(null), { diagram: null, requirements: null, interfaces: null });
});

Deno.test("a project ZIP round-trips: document, diagram, requirements, images, and the tex", async () => {
  let doc = M.setBody(M.setFront(M.newDoc(presetById("system-doc")), "title", "Proj"), "video", "<https://e.org>");
  const sources = { diagram: sampleDiagram().doc, requirements: sampleRequirements() };
  const out = M.compile(doc, sources);
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
  const { bytes } = await buildDocProject(doc, sources, out, new Map([["board.png", png]]));
  const r = await readFile("p.zip", bytes);
  eq(r.document, doc); assert(r.sources.diagram && r.sources.requirements, "sources");
  eq(r.images.map((i) => i.name), ["board.png"]); eq([...r.images[0].data], [...png]);
  eq(r.notes, []);
  const one = await readFile("d.json", new TextEncoder().encode(diagText()));
  assert(one.sources.diagram);
  assert((await readFile("x.txt", new TextEncoder().encode("hi"))).notes.length === 1);
  assert((await readFile("x.zip", new Uint8Array([0x50, 0x4b, 1, 2]))).notes.length === 1);
});

Deno.test("session: autosave keeps document and sources; a new session restores them", () => {
  const st = mem(), t = timers();
  const mk = () => createSession({ key: "doc-generator/document", storage: () => st, live: () => ({ diagram: sampleDiagram().doc, requirements: null }) });
  const a = mk();
  assert(a.sources.diagram, "first visit takes the other tools' work");
  a.setFront("title", "Hi"); a.setBody("video", "v"); a.flush();
  const b = mk();
  eq(b.doc.front.title, "Hi"); eq(b.doc.sections.video.body, "v"); assert(b.sources.diagram);
  st.setItem("doc-generator/document", "{broken");
  eq(mk().doc.front, {});
  eq(createSession({ key: null }).doc.outlineId, "system-doc");
  void t;
});

Deno.test("session: undo steps, typing is one step per section, blocks come from the diagram", () => {
  const s = createSession({ key: null, live: () => ({ diagram: sampleDiagram().doc, requirements: null }) });
  s.type("video", "a"); s.type("video", "ab"); s.type("video", "abc");
  s.type("description", "x");
  eq(s.doc.sections.video.body, "abc");
  s.undo(); eq(s.doc.sections.description, undefined); eq(s.doc.sections.video.body, "abc");
  s.undo(); eq(s.doc.sections.video, undefined);
  assert(!s.undo()); s.redo(); eq(s.doc.sections.video.body, "abc");
  s.use(presetById("jd1")); s.useBlocksFromDiagram("block");
  eq(s.doc.repeats.block.map((b) => b.name), ["CPU", "Mem"]);
  s.setInstance("block", s.doc.repeats.block[0].key, { owner: "Ann" });
  s.useBlocksFromDiagram("block"); eq(s.doc.repeats.block[0].owner, "Ann");
  let n = 0; const off = s.subscribe(() => n++); s.setFront("title", "T"); off(); s.setFront("title", "U"); eq(n, 1);
  assert(s.result().tex.includes("Block 1: CPU (owner: Ann)"));
  s.attach("a.png", new Uint8Array(1)); assert(s.attached.has("a.png")); s.detach("a.png"); assert(!s.attached.size);
});

// Autosaves from before the shared symbols (block-diagram/0.2: sizes in px, ports, no params) keep the diagram as it was.
Deno.test("an old autosave with old-form blocks still restores and autofills", () => {
  const blocks = [{ id: "b1", shape: "square", x: 100, y: 100, w: 90, h: 90, name: "CPU", tag: "", desc: "", link: "", ports: [{ id: "q1", side: "e", t: 0.5 }] },
    { id: "b2", shape: "box", x: 400, y: 100, w: 140, h: 80, name: "Host", tag: "external", desc: "", link: "", ports: [{ id: "q2", side: "w", t: 0.5 }] }];
  const diagram = { format: "block-diagram/0.2", title: "Old", seq: 5, blocks, edges: [{ id: "e1", from: { block: "b1", port: "q1" }, to: { block: "b2", port: "q2" }, arrows: "end", label: null, props: {} }] };
  const st = mem();
  st.setItem("doc-generator/document", JSON.stringify({ version: 1, doc: M.newDoc(presetById("system-doc")), sources: { diagram, requirements: null } }));
  const s = createSession({ key: "doc-generator/document", storage: () => st });
  const figures = s.result().figures.map((f) => f.name);
  assert(figures.includes("system_block_diagram") && figures.includes("top_level_architecture"), figures.join());
  eq(classify(JSON.stringify(diagram)).kind, "diagram");
});

Deno.test("interfaces are read from interface-definition/interfaces; the old source key is ignored", () => {
  const { set } = addInterface(newInterfaceSet(), { type: "usb", from: "outside", to: "B1" });
  const m = mem();
  m.setItem("interface-definition/source", diagText());   // no longer written: not read
  eq(readSources(m).diagram, null);
  m.setItem("interface-definition/interfaces", JSON.stringify(set));
  eq(readSources(m).interfaces.interfaces[0].id, "I1");
  eq(classify(JSON.stringify(set)).kind, "interfaces");
  eq(classify(JSON.stringify({ ...set, format: "design-interfaces/9" })).kind, null);
});
