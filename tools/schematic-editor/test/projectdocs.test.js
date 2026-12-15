// BUG18d: Requirements and Doc Generator parts in the project ZIP.
// (split from projectimport.test.js, whose import of domainForProject no longer resolves)
// Review (refusal reasons, parts, conflicts), staged apply (saves, restore on failure), export then import.
import { reviewProject, applyProject, applyProjectIn, circuitChecker, TRUTH_LIMIT } from "../src/projectimport.js";
import { projectKeys, projectParts, projectZip } from "../src/projectfiles.js";
import { buildProject, FORMAT } from "../../shared/src/project.js";
import { zipStore } from "../../shared/src/zip-write.js";
import * as D from "../src/doc.js";
import { buildFullAdder } from "../examples/full-adder.js";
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


// BUG18d: Requirements and Doc Generator tabs ride in the project ZIP.
const REQ = '{"version":2,"doc":{"version":2,"title":"T","customers":[],"requirements":[{"id":"R1"}]}}';
const DOCG = '{"version":1,"doc":{"format":"doc-generator/1","outlineId":"x","outline":null,"front":{},"sections":{},"repeats":{},"seq":0,"orphans":[]},"sources":{}}';

Deno.test("BUG18d: keys match the tabs' real storage keys", () => {
  const k = projectKeys({ prefix: "figure-editor/", id });
  assertEquals(k.requirements, "figure-editor/requirements/requirements");
  assertEquals(k.docgen, "figure-editor/doc-generator/document");
});

Deno.test("BUG18d: export then import round trip with circuit", async () => {
  const src = fakeStore({ [keys.requirements]: REQ, [keys.docgen]: DOCG });
  const parts = projectParts({ store: src, keys, given: { circuit: circuitText } });
  assertEquals(parts.map((p) => p.role), ["circuit", "requirements", "docgen"]);
  const r = await review(await zipOf(parts));
  assert(r.ok, JSON.stringify(r.problems));
  assertEquals(r.parts.map((p) => [p.part, p.status]), [["circuit", "ready"], ["requirements", "ready"], ["docgen", "ready"]]);
  const dst = fakeStore();
  const a = applyProject({ review: r, take: new Set(["circuit", "requirements", "docgen"]), store: dst, keysFor, now: "t" });
  assert(a.ok);
  assertEquals(dst.get(keys.requirements), REQ);
  assertEquals(dst.get(keys.docgen), DOCG);
});

Deno.test("BUG18d: a ZIP with only requirements and docgen opens (no circuit)", async () => {
  const r = await review(await zipOf([{ role: "requirements", path: "requirements.json", data: REQ }, { role: "docgen", path: "document.json", data: DOCG }]));
  assert(r.ok, JSON.stringify(r.problems));
  assertEquals(r.parts.map((p) => p.part), ["requirements", "docgen"]);
});

Deno.test("BUG18d: a bad requirements file is skipped, not fatal", async () => {
  const r = await review(await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }, { role: "requirements", path: "requirements.json", data: '{"x":1}' }]));
  assert(r.ok);
  assertEquals(r.parts.find((p) => p.part === "requirements").status, "skipped");
});

Deno.test("BUG18d: old ZIP without the new parts is unchanged", async () => {
  const r = await review(await zipOf([{ role: "circuit", path: "circuit.json", data: circuitText }]));
  assert(r.ok);
  assertEquals(r.parts.map((p) => p.part), ["circuit"]);
});
