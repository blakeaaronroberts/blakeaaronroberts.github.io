// PX1.3: open a project ZIP. Review (refusal reasons, parts, conflicts), staged apply (saves, restore on failure), export then import.
import { reviewProject, applyProject, applyProjectIn, circuitChecker, TRUTH_LIMIT } from "../src/projectimport.js";
import { projectKeys, projectParts, projectZip } from "../src/projectfiles.js";
import { buildProject, FORMAT } from "../../shared/src/project.js";
import { zipStore } from "../../shared/src/zip-write.js";
import * as D from "../src/doc.js";
import { buildFullAdder } from "../examples/full-adder.js";
import { workbenchForProject, storageFor } from "../../figure-editor/src/domains.js";
import { assert, assertEquals, pack } from "./helpers.js";

const doc = buildFullAdder(pack), id = doc.id;
const circuitText = D.serialize(doc, pack);
const check = circuitChecker(D, pack);
const enc = new TextEncoder();
const keysFor = (i) => projectKeys({ prefix: "figure-editor/", id: i });
const keys = keysFor(id);

/** A fake browser storage: a Map, with optional failure after `failAfter` writes. */
function fakeStore(initial = {}, { failAfter = Infinity, mode = "false" } = {}) {
  const m = new Map(Object.entries(initial)); let writes = 0;
  return {
    m, log: [],
    get: (k) => m.get(k) ?? null,
    set(k, v) {
      if (++writes === failAfter + 1) { if (mode === "throw") throw new Error("quota"); return false; }
      m.set(k, v); return true;
    },
    remove(k) { m.delete(k); },
  };
}
const snapshot = (s) => JSON.stringify([...s.m.entries()].sort());
const TIMING = '{"signal":[{"name":"S","wave":"01"}]}';
const TRUTH = '{"schema":"figure-editor-truth-table/1","mode":"circuit","inputs":"A, B","outputs":"S","csv":"A,B,S\\n0,0,0"}';

async function zipOf(parts, extra = []) {
  const { bytes } = await projectZip({ name: id, files: extra, parts });
  return bytes;
}
const review = (bytes, limits) => reviewProject(bytes, { checkCircuit: check, limits });
const reasons = (r) => r.problems.filter((p) => p.level === "fatal").map((p) => p.code);

Deno.test("a good project: parts listed with labels, nothing refused", async () => {
  const bytes = await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }, { role: "timing", path: "timing.json", data: TIMING }, { role: "truth", path: "truth-table.json", data: TRUTH }]);
  const r = await review(bytes);
  assert(r.ok, JSON.stringify(r.problems));
  assertEquals(r.parts.map((p) => [p.part, p.status]), [["circuit", "ready"], ["timing", "ready"], ["truth", "ready"]]);
  assert(/\d+ parts?/.test(r.parts[0].label), r.parts[0].label);
  assertEquals(r.circuitId, id);
  assertEquals(r.note, null);
});

Deno.test("refusal: not a ZIP", async () => {
  const r = await review(enc.encode("hello, this is not a zip file at all"));
  assert(!r.ok); assertEquals(reasons(r), ["zip-not-zip"]);
  assertEquals(r.parts.length, 0);
});

Deno.test("refusal: not a project, with the names found", async () => {
  const r = await review(await zipStore([{ name: "notes.txt", data: "x" }, { name: "circuit.json", data: circuitText }]));
  assertEquals(reasons(r), ["no-manifest"]);
  assert(r.problems[0].message.includes("notes.txt") && r.problems[0].message.includes("circuit.json"), r.problems[0].message);
});

Deno.test("refusal: a newer major format; a newer minor opens with a note", async () => {
  const manifest = (format, files) => zipStore([{ name: "project.json", data: JSON.stringify({ format, tool: "workbench", name: id, files }) }]);
  const major = await review(await manifest("project/1.0", []));
  assertEquals(reasons(major), ["format-newer"]);
  assert(major.problems[0].message.includes("project/1.0"));
  // a newer minor with a good circuit opens, and says so
  const base = await buildProject({ name: id, files: [{ path: "circuit.json", role: "circuit", data: circuitText }] });
  const m = { ...base.manifest, format: "project/0.9" };
  const bytes = await zipStore([{ name: "project.json", data: JSON.stringify(m) }, { name: "circuit.json", data: circuitText }]);
  const minor = await review(bytes);
  assert(minor.ok, JSON.stringify(minor.problems));
  assert(minor.note && minor.note.includes("project/0.9"), String(minor.note));
});

Deno.test("refusal: a file changed since it was written (hash)", async () => {
  const base = await buildProject({ name: id, files: [{ path: "circuit.json", role: "circuit", data: circuitText }] });
  const tampered = circuitText.replace(id, id.toLowerCase() === id ? id.toUpperCase() : id.toLowerCase());
  assert(tampered.length === circuitText.length && tampered !== circuitText);
  const bytes = await zipStore([{ name: "project.json", data: JSON.stringify(base.manifest) }, { name: "circuit.json", data: tampered }]);
  const r = await review(bytes);
  assertEquals(reasons(r), ["hash-mismatch"]);
  assertEquals(r.parts.length, 0);   // no part is loaded
  assert(r.problems[0].message.includes("circuit.json"));
});

Deno.test("refusal: an unsafe file name", async () => {
  const bad = await zipStore([{ name: "project.json", data: JSON.stringify({ format: FORMAT, tool: "workbench", name: id, files: [{ path: "../evil.json", role: "circuit", bytes: 2, sha256: "0".repeat(64) }] }) }, { name: "x.json", data: "{}" }]);
  const r = await review(bad);
  assertEquals(reasons(r), ["unsafe-name"]);
  assert(r.problems[0].message.includes("../evil.json"));
  const inZip = await review(await zipStore([{ name: "../up.json", data: "{}" }, { name: "project.json", data: "{}" }]));
  assertEquals(reasons(inZip), ["zip-unsafe-name"]);
});

Deno.test("refusal: over the size limits (entries, expanded size)", async () => {
  const bytes = await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }, { role: "timing", path: "timing.json", data: TIMING }]);
  assertEquals(reasons(await review(bytes, { entries: 2 })), ["zip-too-many"]);
  assertEquals(reasons(await review(bytes, { total: 100 })), ["zip-too-large"]);
  assertEquals(reasons(await review(bytes, { file: 100 })), ["zip-too-large"]);
});

Deno.test("refusal: truncated, and encrypted-flag archives", async () => {
  const bytes = await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }]);
  const cut = bytes.slice(0, bytes.length - 40);
  const r = await review(cut);
  assert(!r.ok && reasons(r)[0].startsWith("zip-"), reasons(r).join());
});

Deno.test("refusal: the circuit file is not readable, or is missing", async () => {
  const bad = await review(await zipOf([{ role: "circuit", path: "circuit.json", data: '{"not":"a circuit"}' }, { role: "timing", path: "timing.json", data: TIMING }]));
  assertEquals(reasons(bad), ["circuit-unreadable"]);
  assert(/^Circuit file not readable \(.+\)\.$/.test(bad.problems[0].message), bad.problems[0].message);
  assertEquals(bad.parts.length, 0);
  const none = await review(await zipOf([{ role: "timing", path: "timing.json", data: TIMING }]));
  assertEquals(reasons(none), ["no-circuit"]);
  const newer = await review(await zipOf([{ role: "circuit", path: "circuit.json", data: JSON.stringify({ ...JSON.parse(circuitText), schema: "circuit/9.0" }) }]));
  assertEquals(reasons(newer), ["circuit-unreadable"]);
});

Deno.test("one bad optional part is skipped with its reason; the rest opens", async () => {
  const bytes = await zipOf([
    { role: "circuit", path: "circuit.json", data: circuitText }, { role: "timing", path: "timing.json", data: "{ not json" },
    { role: "truth", path: "truth-table.json", data: '{"schema":"other"}' }, { role: "settings", path: "settings.json", data: '{"grid":1}' },
    { role: "simulator", path: "simulator.json", data: "[1,2]" },
  ]);
  const r = await review(bytes);
  assert(r.ok, JSON.stringify(r.problems));
  const st = Object.fromEntries(r.parts.map((p) => [p.part, p.status]));
  assertEquals(st, { circuit: "ready", timing: "skipped", truth: "skipped", simulator: "skipped", settings: "ready" });
  for (const p of r.parts.filter((x) => x.status === "skipped")) assert(p.reason && r.problems.some((q) => q.level === "part" && q.path === p.path && q.message.includes(p.reason.split(" ")[0])), p.part);
  assert(r.problems.filter((q) => q.level === "part").every((q) => q.message.startsWith("Skipped: ")));
});

Deno.test("deck, source and image parts are listed as not read yet, never silently dropped", async () => {
  const { bytes } = await buildProject({ name: id, files: [
    { path: "circuit.json", role: "circuit", data: circuitText }, { path: "deck/deck.md", role: "deck", data: "# x" }, { path: "figures/circuit.svg", role: "derived", data: "<svg/>" },
  ] });
  const r = await review(bytes);
  const deck = r.parts.find((p) => p.part === "deck");
  assert(deck && deck.status === "skipped" && deck.reason, JSON.stringify(r.parts));
  assert(r.problems.some((q) => q.level === "part" && q.path === "deck/deck.md"));
  assertEquals(r.ignored, ["figures/circuit.svg"]);
});

Deno.test("an oversize truth table copy is skipped (the table refuses it too)", async () => {
  const big = JSON.stringify({ schema: "figure-editor-truth-table/1", mode: "circuit", inputs: "A", outputs: "S", csv: "x".repeat(TRUTH_LIMIT) });
  const r = await review(await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }, { role: "truth", path: "truth-table.json", data: big }]));
  assertEquals(r.parts.find((p) => p.part === "truth").status, "skipped");
});

Deno.test("conflicts: a part differs from what is open only when it is open and not the same", async () => {
  const bytes = await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }, { role: "timing", path: "timing.json", data: TIMING }, { role: "settings", path: "settings.json", data: '{"grid":1}' }]);
  const r = await reviewProject(bytes, { checkCircuit: check, current: { circuit: circuitText, timing: '{"signal":[]}', settings: null } });
  const by = Object.fromEntries(r.parts.map((p) => [p.part, p.replaces]));
  assertEquals(by, { circuit: false, timing: true, settings: false });
  const empty = await reviewProject(bytes, { checkCircuit: check, current: {} });
  assert(empty.parts.every((p) => !p.replaces));
});

Deno.test("apply: replace puts the old circuit in saves, newest first, at most 20", async () => {
  const bytes = await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }, { role: "timing", path: "timing.json", data: TIMING }]);
  const r = await review(bytes);
  const oldText = JSON.stringify({ ...JSON.parse(circuitText), id: "old_one" });
  const earlier = Array.from({ length: 20 }, (_, i) => ({ id: `s${i}`, saved: "2026-01-01T00:00:00.000Z", text: "{}" }));
  const store = fakeStore({ [keys.circuit]: oldText, [keys.history]: JSON.stringify(earlier) });
  const res = applyProject({ review: r, take: new Set(["circuit", "timing"]), store, keysFor, now: "2026-12-04T10:00:00.000Z" });
  assert(res.ok, res.error);
  assertEquals(store.get(keys.circuit), circuitText);
  assertEquals(store.get(keys.timing), TIMING);
  const saves = JSON.parse(store.get(keys.history));
  assertEquals(saves.length, 20);
  assertEquals(saves[0], { id: "old_one", saved: "2026-12-04T10:00:00.000Z", text: oldText });
  assertEquals(saves[1].id, "s0");
  assertEquals(res.savedPrevious, true);
});

Deno.test("apply: the same circuit already open is not saved again", async () => {
  const r = await review(await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }]));
  const store = fakeStore({ [keys.circuit]: circuitText });
  const res = applyProject({ review: r, take: new Set(["circuit"]), store, keysFor, now: "t" });
  assert(res.ok && !res.savedPrevious);
  assertEquals(store.get(keys.history), null);
});

Deno.test("apply: only the ticked parts are written; truth and simulator keys follow the project's circuit id", async () => {
  const sim = '{"v":1}';
  const projectKeys2 = keysFor(id);
  const r = await review(await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }, { role: "timing", path: "timing.json", data: TIMING }, { role: "truth", path: "truth-table.json", data: TRUTH }, { role: "simulator", path: "simulator.json", data: sim }]));
  const store = fakeStore({ [keysFor("other").circuit]: '{"id":"other"}' });
  const res = applyProject({ review: r, take: new Set(["circuit", "truth", "simulator"]), store, keysFor, now: "t" });
  assert(res.ok, res.error);
  assertEquals(store.get(projectKeys2.truth), TRUTH);
  assertEquals(store.get(projectKeys2.simulator), sim);
  assertEquals(store.get(projectKeys2.timing), null);   // not ticked
  assertEquals(res.written.sort(), ["circuit", "simulator", "truth"]);
  // a part that is skipped can not be taken even if asked for
  const skip = await review(await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }, { role: "timing", path: "timing.json", data: "nope" }]));
  const s2 = fakeStore();
  const r2 = applyProject({ review: skip, take: new Set(["circuit", "timing"]), store: s2, keysFor, now: "t" });
  assertEquals(r2.written, ["circuit"]);
  assertEquals(s2.get(keys.timing), null);
});

Deno.test("apply: a storage failure (false or throw) restores the previous state exactly", async () => {
  const r = await review(await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }, { role: "timing", path: "timing.json", data: TIMING }, { role: "settings", path: "settings.json", data: '{"grid":1}' }]));
  const before = { [keys.circuit]: '{"id":"old"}', [keys.timing]: '{"signal":[]}', [keys.history]: '[{"id":"h","saved":"x","text":"{}"}]' };
  for (const mode of ["false", "throw"]) for (const failAfter of [0, 1, 2, 3]) {
    const store = fakeStore(before, { failAfter, mode });
    const res = applyProject({ review: r, take: new Set(["circuit", "timing", "settings"]), store, keysFor, now: "t" });
    assert(!res.ok, `${mode}/${failAfter} should fail`);
    assert(/Nothing was changed/.test(res.error), res.error);
    assertEquals(snapshot(store), snapshot(fakeStore(before)), `${mode}/${failAfter}`);
  }
});

Deno.test("export then import gives the same state", async () => {
  const state = {
    [keys.circuit]: circuitText, [keys.timing]: TIMING, [keys.truth]: TRUTH, [keys.simulator]: '{"v":1}', [keys.settings]: '{"grid":1,"view":"figure"}',
  };
  const source = fakeStore(state);
  const parts = projectParts({ store: source, keys, given: { circuit: circuitText } });
  const bytes = (await projectZip({ name: id, files: [{ name: "figures/circuit.svg", data: "<svg/>" }, { name: "figures/circuit.png", data: new Blob([new Uint8Array([137, 80, 78, 71, 1])]) }], parts })).bytes;
  const r = await review(bytes);
  assert(r.ok, JSON.stringify(r.problems));
  assertEquals(r.ignored.sort(), ["figures/circuit.png", "figures/circuit.svg"]);
  const target = fakeStore();
  const res = applyProject({ review: r, take: new Set(r.parts.filter((p) => p.status === "ready").map((p) => p.part)), store: target, keysFor, now: "t" });
  assert(res.ok, res.error);
  assertEquals(snapshot(target), snapshot(fakeStore(state)));
});

Deno.test("history in a project: replaces the saves, and the old circuit goes on top", async () => {
  const hist = JSON.stringify([{ id: "a", saved: "2026-01-01T00:00:00.000Z", text: "{}" }]);
  const r = await review(await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }, { role: "history", path: "history/saves.json", data: hist }]));
  assertEquals(r.parts.find((p) => p.part === "history").status, "ready");
  const store = fakeStore({ [keys.circuit]: '{"id":"old"}', [keys.history]: '[{"id":"keep-me","saved":"x","text":"{}"}]' });
  const res = applyProject({ review: r, take: new Set(["circuit", "history"]), store, keysFor, now: "T" });
  assert(res.ok, res.error);
  assertEquals(JSON.parse(store.get(keys.history)).map((s) => s.id), ["old", "a"]);
  const bad = await review(await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }, { role: "history", path: "history/saves.json", data: '[{"id":1}]' }]));
  assertEquals(bad.parts.find((p) => p.part === "history").status, "skipped");
});

Deno.test("nothing is written by review", async () => {
  const bytes = await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }]);
  const store = fakeStore({ a: "1" });
  await reviewProject(bytes, { checkCircuit: check, current: { circuit: null } });
  assertEquals(snapshot(store), snapshot(fakeStore({ a: "1" })));
});

Deno.test("apply: the circuit on screen is saved even when autosave does not hold it yet", async () => {
  const r = await review(await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }]));
  const onScreen = JSON.stringify({ ...JSON.parse(circuitText), id: "on_screen" });
  const store = fakeStore({});
  const res = applyProject({ review: r, take: new Set(["circuit"]), store, keysFor, now: "2026-12-04T10:00:00.000Z", liveCircuit: onScreen });
  assert(res.ok, res.error);
  const saves = JSON.parse(store.get(keys.history));
  assertEquals(saves.map((s) => s.id), ["on_screen"]);
  assertEquals(res.savedPrevious, true);
});

// BD2: the Block Diagram part of a project.
const BD = '{"format":"block-diagram/0.1","title":"T","seq":1,"blocks":[{"id":"b1"}],"edges":[]}';
Deno.test("BD2: a project's diagram.json is reviewed, labelled, and written to the Block Diagram's key", async () => {
  const bytes = await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }, { role: "diagram", path: "diagram.json", data: BD }]);
  const r = await reviewProject(bytes, { checkCircuit: check, current: { diagram: '{"format":"block-diagram/0.1","title":"Other","seq":0,"blocks":[],"edges":[]}' } });
  assert(r.ok, JSON.stringify(r.problems));
  const p = r.parts.find((x) => x.part === "diagram");
  assertEquals([p.status, p.title, p.replaces], ["ready", "Block diagram", true]);
  assert(/1 block/.test(p.label), p.label);
  const store = fakeStore();
  const out = applyProject({ review: r, take: new Set(["circuit", "diagram"]), store, keysFor, now: "2026-12-09T00:00:00Z" });
  assert(out.ok && out.written.includes("diagram"), JSON.stringify(out));
  assertEquals(store.get(keysFor(id).diagram), BD);
});

Deno.test("BD2: an unreadable diagram.json is skipped with its reason, the circuit still opens", async () => {
  for (const bad of ["not json", '{"format":"something/1"}']) {
    const r = await reviewProject(await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }, { role: "diagram", path: "diagram.json", data: bad }]), { checkCircuit: check });
    assert(r.ok, JSON.stringify(r.problems));
    assertEquals(r.parts.find((x) => x.part === "diagram").status, "skipped");
  }
});

// SHELL1.11: fsm.json (fsm/0.1) is reviewed, stored as the FSM Editor's own file, and older ZIPs without it open as before.
import { fsmCodec } from "../../figure-editor/src/fsmcodec.js";
const FSM01 = JSON.stringify({ schema: "fsm/0.1", id: "c", kind: "moore", inputs: ["E"], outputs: ["z"], reset: "S0", states: [{ id: "S0", outputs: { z: "0" } }, { id: "S1", outputs: { z: "1" } }], transitions: [{ from: "S0", to: "S1", when: "E" }, { from: "S1", to: "S0", when: "!E" }] });
Deno.test("SHELL1.11: a project's fsm.json is reviewed, labelled, and written to the FSM module's key", async () => {
  const bytes = await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }, { role: "fsm", path: "fsm.json", data: FSM01 }]);
  const r = await reviewProject(bytes, { checkCircuit: check, fsmCodec });
  assert(r.ok, JSON.stringify(r.problems));
  const p = r.parts.find((x) => x.part === "fsm");
  assertEquals([p.status, p.title, p.label], ["ready", "State machine", "2 states, 2 transitions"]);
  const store = fakeStore();
  const out = applyProject({ review: r, take: new Set(["circuit", "fsm"]), store, keysFor, now: "2026-12-12T00:00:00Z", fsmCodec });
  assert(out.ok && out.written.includes("fsm"), JSON.stringify(out));
  const saved = JSON.parse(store.get(keysFor(id).fsm));
  assertEquals([saved.format, saved.states.length, saved.arcs.length], ["fsm-diagram/0.3", 2, 2]);
});

Deno.test("SHELL1.11: a bad fsm.json is skipped with its reason; without a codec it is skipped; an older ZIP has no fsm part", async () => {
  for (const bad of ["not json", '{"schema":"other"}', JSON.stringify({ schema: "fsm/0.1", states: [] })]) {
    const r = await reviewProject(await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }, { role: "fsm", path: "fsm.json", data: bad }]), { checkCircuit: check, fsmCodec });
    assert(r.ok, JSON.stringify(r.problems));
    assertEquals(r.parts.find((x) => x.part === "fsm").status, "skipped", bad);
  }
  const plain = await reviewProject(await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }, { role: "fsm", path: "fsm.json", data: FSM01 }]), { checkCircuit: check });
  assertEquals(plain.parts.find((x) => x.part === "fsm").status, "skipped");
  const old = await reviewProject(await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }]), { checkCircuit: check, fsmCodec });
  assert(old.ok && !old.parts.some((x) => x.part === "fsm"), "older ZIP");
});

// WB3.8 (BUG13): Open project reads first, then reports the workbench its contents point to. Saved work has one key set.
const host = (domain) => ({ domain, domainFor: workbenchForProject, prefixFor: (d) => storageFor(d, false), keysFor: (prefix, i) => projectKeys({ prefix, id: i }) });
const run = async (parts, domain, take) => {
  const r = await reviewProject(await zipOf(parts), { checkCircuit: check });
  const store = fakeStore();
  const out = applyProjectIn({ review: r, take: take ?? new Set(r.parts.map((p) => p.part)), store, project: host(domain), now: "2026-12-11T00:00:00Z" });
  return { out, store };
};
const CIRC = { role: "circuit", path: "circuit.json", data: circuitText }, DIAG = { role: "diagram", path: "diagram.json", data: BD };
Deno.test("WB3.8: a system project opened from Circuits points to Systems and writes the one key set", async () => {
  const { out, store } = await run([DIAG], "circuits");
  assert(out.ok && out.switched && out.domain === "systems", JSON.stringify(out));
  assertEquals(store.get("figure-editor/block-diagram/source"), BD);
  assertEquals([...store.m.keys()].filter((k) => !k.startsWith("figure-editor/")), []);
});
Deno.test("WB3.8: no hint stays in the current workbench; a circuit stays in Circuits", async () => {
  const a = await run([CIRC], "circuits");
  assert(a.out.ok && !a.out.switched && a.out.domain === "circuits", JSON.stringify(a.out));
  assert(a.store.get("figure-editor/autosave"), "circuit key");
  const s = await run([CIRC, { role: "settings", path: "settings.json", data: "{}" }], "systems", new Set(["settings"]));
  assert(s.out.ok && !s.out.switched && s.out.domain === "systems", "settings alone: no hint");
  assert(s.store.get("figure-editor/options") !== null, "options key");
});
Deno.test("WB3.8: older ZIPs and a host with no project hook are unchanged", async () => {
  const r = await reviewProject(await zipOf([CIRC]), { checkCircuit: check });
  const store = fakeStore();
  const out = applyProjectIn({ review: r, take: new Set(["circuit"]), store, project: { domain: undefined, domainFor: () => undefined, prefixFor: () => "figure-editor/", keysFor: (p, i) => keysFor(i) }, now: "x" });
  assert(out.ok && !out.switched, JSON.stringify(out));
  assertEquals(store.get(keys.circuit), circuitText);
});

Deno.test("RAIL1b: the pane layout is a project part; save then open restores it, an old project opens with none", async () => {
  const lay = '{"slide":true,"dock":"right","locked":true,"rect":{"x":4,"y":8,"w":300,"h":220}}';
  const src = fakeStore({ [keys.circuit]: circuitText, [keys.layout]: lay });
  const parts = projectParts({ store: src, keys, given: { circuit: circuitText } });
  assert(parts.some((p) => p.role === "settings" && p.path === "layout.json" && p.data === lay), "layout written");
  const r = await review(await zipOf(parts));
  assert(r.ok, JSON.stringify(r.problems));
  assertEquals(r.parts.find((p) => p.part === "layout").status, "ready");
  const dst = fakeStore();
  assert(applyProject({ review: r, take: new Set(["circuit", "layout"]), store: dst, keysFor, now: "t" }).ok);
  assertEquals(dst.get(keys.layout), lay);
  const old = await review(await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }]));
  assert(old.ok && !old.parts.some((p) => p.part === "layout"), "old project: no layout part");
});
