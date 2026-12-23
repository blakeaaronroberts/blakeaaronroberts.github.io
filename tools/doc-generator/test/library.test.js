// DG2.4 to DG2.6: the outline library, outline files, update from library, block warnings and LaTeX safety.
import * as M from "../src/model.js";
import { createLibrary } from "../src/library.js";
import { diffOutlines, MAX_FILE, parseOutlineFile, serializeOutline, serializeOutlines } from "../src/outline-io.js";
import * as E from "../src/outline-edit.js";
import { outlineProblems, PRESETS, presetById } from "../src/outline.js";
import { buildDocProject } from "../src/projectio.js";
import { readFile } from "../src/sources.js";
import { createSession } from "../src/state.js";
import { openProject } from "../../shared/src/project.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };
const tiny = (name = "Lab report") => ({ format: "doc-outline/1", id: "t", name, front: [{ key: "title", label: "Title" }], sections: [{ id: "a", title: "A" }, { id: "b", title: "B" }] });
const lib = (st = mem()) => createLibrary({ key: "k", storage: () => st, now: () => 5 });

Deno.test("library: save, collide, update bumps the version, rename, duplicate, remove", () => {
  const st = mem(), l = lib(st);
  const a = l.save(tiny()), b = l.save(tiny());
  eq([a.id, b.id], ["u-lab_report", "u-lab_report-2"]);
  eq(l.list().map((e) => [e.id, e.version, e.updated]), [["u-lab_report", 1, 5], ["u-lab_report-2", 1, 5]]);
  eq(l.save(a.outline).id, a.id); eq(l.get(a.id).version, 2); eq(l.get(a.id).outline.version, 2);
  eq(l.rename(a.id, "Other").error, null); eq([l.get(a.id).name, l.get(a.id).outline.name, l.get(a.id).version], ["Other", "Other", 3]);
  assert(l.rename(a.id, " ").error);
  const d = l.duplicate(a.id); eq(l.get(d.id).name, "Other copy"); assert(d.id !== a.id);
  eq(l.remove(a.id).error, null); eq(l.get(a.id), null); eq(l.list().length, 2);
  eq(lib(st).list().length, 2);
});

Deno.test("library: foreign version and bad text are left alone; bad entries hidden but kept; quota reported", () => {
  const st = mem();
  for (const raw of ["{bad", JSON.stringify({ version: 9, outlines: [1] })]) {
    st.setItem("k", raw); eq(lib(st).list(), []); assert(lib(st).save(tiny()).error); eq(st.getItem("k"), raw);
  }
  st.setItem("k", JSON.stringify({ version: 1, outlines: [{ id: "u-x", outline: {} }] }));
  eq(lib(st).list(), []); lib(st).save(tiny()); eq(JSON.parse(st.getItem("k")).outlines.length, 2);
  const full = { getItem: () => null, setItem: () => { throw new Error("quota"); } };
  assert(createLibrary({ key: "k", storage: () => full }).save(tiny()).error);
  const none = createLibrary({}); none.save(tiny()); eq(none.list().length, 1, "no key: kept for the visit");
});

Deno.test("session: save to library, reload, new document from it; preset origin kept", () => {
  const st = mem(), mk = () => createSession({ key: "doc-generator/document", storage: () => st, live: () => ({}) });
  const a = mk();
  const r = a.saveToLibrary(); eq(r.error, null); eq(a.doc.outlineId, r.id); eq(a.doc.outline.origin.preset, "system-doc");
  assert(st.m.has("doc-generator/outlines"));
  const b = mk(); b.use(b.library.get(r.id).outline); eq(b.doc.outline.name, presetById("system-doc").name);
  eq(b.saveToLibrary().id, r.id); eq(b.library.get(r.id).version, 2); eq(b.library.list().length, 1);
});

Deno.test("update from library: diff, text follows ids, removed text kept, one Undo step", () => {
  const s = createSession({});
  s.use(tiny()); const { id } = s.saveToLibrary();
  s.setBody("a", "from a"); s.setBody("b", "from b");
  let o = s.library.get(id).outline;
  o = E.renameSection(o, "a", "A2").outline; o = E.removeSection(o, "b").outline; o = E.addSection(o, null, undefined, "C").outline;
  s.library.save(o);
  eq(diffOutlines(s.outline, s.library.get(id).outline), { added: ["C"], removed: ["B"], renamed: [["A", "A2"]] });
  eq(s.updateFromLibrary(id), null);
  eq(s.doc.sections.a.body, "from a"); eq(s.doc.orphans.map((x) => x.body), ["from b"]);
  s.undo(); eq(s.doc.sections.b.body, "from b");
  assert(s.updateFromLibrary("u-none"));
});

Deno.test("files: one and all round-trip; hostile files are refused or stripped", () => {
  for (const p of PRESETS) eq(parseOutlineFile(serializeOutline(p)).outlines[0], JSON.parse(JSON.stringify(p)), p.id);
  eq(parseOutlineFile(serializeOutlines([tiny("a"), tiny("b")])).outlines.map((o) => o.name), ["a", "b"]);
  const bad = (t) => { const r = parseOutlineFile(t); assert(!r.outlines.length && r.problems.length, `accepted ${t.slice(0, 80)}`); };
  bad("{"); bad("[]"); bad("{}"); bad("null"); bad('"x"'); bad(JSON.stringify({ ...tiny(), format: "doc-outline/9" }));
  bad(JSON.stringify({ ...tiny(), name: "x".repeat(MAX_FILE) }));
  bad(JSON.stringify({ ...tiny(), front: [{ key: "__proto__", label: "L" }] }));
  bad(JSON.stringify({ ...tiny(), sections: [{ id: "__proto__", title: "x" }] }));
  bad(JSON.stringify({ ...tiny(), sections: [{ id: "a", title: "x", repeat: { id: "constructor" } }] }));
  const text = JSON.stringify(tiny()).replace('"name"', '"__proto__":{"polluted":1},"evil":"<script>","name"').replace('"title":"A"', '"title":"<script>","starter":{},"onload":1,"__proto__":{"polluted":1}');
  const [o] = parseOutlineFile(text).outlines;
  eq(Object.keys(o.sections[0]), ["id", "title"]); assert(!("evil" in o) && ({}).polluted === undefined && o.polluted === undefined);
});

Deno.test("project ZIP carries outline.json; reopening restores the custom outline", async () => {
  const doc = M.setBody(M.newDoc(tiny()), "a", "words");
  const { bytes } = await buildDocProject(doc, { diagram: null, requirements: null }, M.compile(doc));
  const p = await openProject(bytes);
  eq(parseOutlineFile(new TextDecoder().decode(p.files.get("outline.json"))).outlines[0].name, "Lab report");
  const r = await readFile("p.zip", bytes);
  eq(r.document, doc); eq(r.notes, []); eq(M.compile(r.document).tex, M.compile(doc).tex);
});

Deno.test("autofill that needs a block is flagged unless repeated or the outline names one", () => {
  const o = E.setAutofill(tiny(), "a", "block-diagram").outline;
  eq(E.needsBlock(o, "a"), true);
  eq(E.needsBlock(E.setRepeat(o, "a", { id: "r", label: "R" }).outline, "a"), false);
  eq(E.needsBlock(o, "b"), false);
  for (const p of PRESETS) {
    const walk = (l, at) => l.forEach((n) => { eq(E.needsBlock(p, `${at}${n.id}`), false, `${p.id} ${n.id}`); walk(n.children ?? [], `${at}${n.id}/`); });
    walk(p.sections, "");
  }
});

Deno.test("LaTeX: titles, hints and front labels with special characters stay safe", () => {
  const nasty = "R&D 100% a_b #1 \\ {x} ~ ^ café Ω";
  const o = { ...tiny(), front: [{ key: "title", label: nasty }], sections: [{ id: "a", title: nasty, hint: `HINT ${nasty}` }, { id: "b", title: "B\n\\input{evil}" }] };
  eq(outlineProblems(o), []);
  const tex = M.compile(M.setFront(M.newDoc(o), "title", nasty)).tex;
  assert(tex.includes("\\section{R\\&D 100\\% a\\_b \\#1 \\textbackslash{} \\{x\\} \\textasciitilde{} \\textasciicircum{} café \\ensuremath{\\Omega}}"), tex);
  assert(!tex.includes("HINT"), "hints stay out");
  assert(!/^\\input/m.test(tex), "a line break in a title cannot leave the comment");
});

Deno.test("depth limit: a subtree cannot be moved below five levels", () => {
  const deep = (n) => ({ id: `d${n}`, title: "t", ...(n < 4 ? { children: [deep(n + 1)] } : {}) });
  const o = { ...tiny(), sections: [deep(1), { id: "x", title: "X", children: [{ id: "y", title: "Y" }] }] };
  assert(E.moveSection(o, "x", "d4").error);
});

Deno.test("LaTeX: math and markdown in outline titles are literal text", () => {
  const o = { ...tiny(), sections: [{ id: "a", title: "Cost $x_1$ **b** [@k] `c`" }] };
  const tex = M.compile(M.setBody(M.newDoc(o), "a", "w")).tex;
  assert(tex.includes("\\section{Cost \\$x\\_1\\$ **b** [@k] `c`}"), tex);
});
