import { createSession, STORAGE_NAME } from "../src/state.js";
import { FLAW_PAIRS, roundFor } from "../src/flaws.js";
import { checkTraits, newRequirement } from "../src/core.js";
import { meta } from "../src/index.js";
import { metaProblems } from "../../shared/src/tool.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

const sys = () => {
  const s = createSession();
  s.startDraft("system", ["performance"]);
  s.setStatement("The system will cost no more than $15.");
  return s;
};

Deno.test("meta is complete", () => eq(metaProblems(meta), []));

Deno.test("add needs a statement, never traits", () => {
  const s = createSession();
  s.startDraft("system", ["economic"]);
  eq(s.commit(), null);
  s.setStatement("fast");                       // fails every trait, still added
  eq(s.commit(), "R1");
  eq(s.doc.requirements.length, 1);
});

Deno.test("slots assemble the statement until edited", () => {
  const s = createSession();
  s.startDraft("system", ["energy"]);
  s.setField("qualityMetric", "no more than 10W");
  s.setField("qualifier", "averaged over an hour");
  eq(s.statement(), "no more than 10W averaged over an hour");
  s.setStatement("Mine.");
  s.setField("qualifier", "x");
  eq(s.statement(), "Mine.");
  s.resetStatement();
  eq(s.statement(), "no more than 10W x");
});

Deno.test("live checks follow the draft; judgement needs confirmation", () => {
  const s = sys();
  assert(!s.checks().traits.traceable.ok);
  s.setSource({ stakeholder: "Sponsor" });
  assert(s.checks().traits.traceable.ok);
  assert(!s.checks().traits.abstract.ok);
  s.confirm("abstract", true);
  assert(s.checks().traits.abstract.ok);
});

Deno.test("customer drafts have no traits", () => {
  const s = createSession();
  s.startDraft("customer");
  s.setStatement("It must be cheap.");
  eq(s.checks().applicable, false);
});

Deno.test("edit, save, delete are one undo step each", () => {
  const s = sys();
  s.commit();
  s.edit("R1");
  s.setStatement("The system will cost no more than $20.");
  s.commit();
  eq(s.doc.requirements[0].statement, "The system will cost no more than $20.");
  s.undo();
  eq(s.doc.requirements[0].statement, "The system will cost no more than $15.");
  s.remove("R1");
  eq(s.doc.requirements.length, 0);
  s.undo();
  eq(s.doc.requirements.length, 1);
  s.redo();
  eq(s.doc.requirements.length, 0);
});

Deno.test("refine adds a linked child in one step, with a growing id", () => {
  const s = createSession();
  s.startDraft("customer");
  s.setSource({ stakeholder: "Shelter" });
  s.setStatement("It must be cheap.");
  s.commit();
  const kid = s.refine("R1");
  eq(kid, "R2");
  const r = s.doc.requirements[1];
  eq([r.kind, r.source.parentId, r.source.stakeholder], ["system", "R1", "Shelter"]);
  eq(s.editingId, "R2");
  assert(s.checks().traits.traceable.ok);
  s.undo();
  eq(s.doc.requirements.length, 1);
  eq(s.refine("nope"), null);
  s.remove("R1");
  eq(s.refine("R1"), null);
});

Deno.test("only customer requirements refine", () => {
  const s = sys();
  s.commit();
  eq(s.refine("R1"), null);
});

Deno.test("rows summarise traits", () => {
  const s = sys();
  s.setSource({ stakeholder: "Sponsor" });
  s.commit();
  const [row] = s.rows();
  eq([row.id, row.applicable, row.met < 4, row.failing.includes("verifiable")], ["R1", true, true, true]);
});

Deno.test("autosave round trip, versioned; bad data ignored", () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const a = createSession({ storage: () => storage, key: `t/${STORAGE_NAME}` });
  a.startDraft("system", ["energy"]);
  a.setStatement("Uses no more than 10W.");
  a.commit();
  a.flush();
  const raw = JSON.parse(mem.get(`t/${STORAGE_NAME}`));
  eq(raw.version, 1);
  const b = createSession({ storage: () => storage, key: `t/${STORAGE_NAME}` });
  eq(b.doc.requirements.length, 1);
  mem.set(`t/${STORAGE_NAME}`, "{nonsense");
  eq(createSession({ storage: () => storage, key: `t/${STORAGE_NAME}` }).doc.requirements.length, 0);
  mem.set(`t/${STORAGE_NAME}`, JSON.stringify({ version: 99, doc: raw.doc }));
  eq(createSession({ storage: () => storage, key: `t/${STORAGE_NAME}` }).doc.requirements.length, 0);
});

Deno.test("JSON save and load; load is one undo step", () => {
  const a = sys();
  a.commit();
  const text = a.save();
  const b = createSession();
  b.load(text);
  eq(b.doc.requirements.length, 1);
  b.undo();
  eq(b.doc.requirements.length, 0);
  let threw = false;
  try { b.load("{}"); } catch { threw = true; }
  assert(threw);
});

Deno.test("subscribers hear every change", () => {
  const s = createSession();
  let n = 0;
  s.subscribe(() => n++);
  s.startDraft("system", ["energy"]);
  s.setStatement("x");
  s.commit();
  assert(n >= 3);
});

Deno.test("flaw pairs: the flawed one fails its trait, the better one does not fail on form", () => {
  const mk = (text) => { const r = newRequirement("X", "system", ["performance"]); r.statement = text; r.statementEdited = true; r.source.stakeholder = "S"; return r; };
  for (const p of FLAW_PAIRS) {
    if (p.trait === "verifiable") continue;           // verifiability depends on the test the student records
    const bad = checkTraits(mk(p.bad)).traits[p.trait], good = checkTraits(mk(p.good)).traits[p.trait];
    assert(!bad.ok && bad.auto, `bad should fail on form: ${p.bad}`);
    assert(good.auto || good.reason.startsWith("Needs your confirmation"), `good should not fail on form: ${p.good} (${good.reason})`);
  }
});

Deno.test("verifiable pair: the long test needs a substitute", () => {
  const r = newRequirement("X", "system", ["reliability"]);
  r.statement = FLAW_PAIRS[3].bad; r.statementEdited = true; r.verification.method = "Run it";
  const t = checkTraits(r, { maxVerifyDays: 30 }).traits.verifiable;
  assert(!t.ok && /substitute/.test(t.reason));
});

Deno.test("rounds alternate sides and know the flawed one", () => {
  for (let i = 0; i < 8; i++) {
    const r = roundFor(i);
    eq(r.options[r.flawedIndex], r.pair.bad);
  }
  assert(roundFor(0).flawedIndex !== roundFor(1).flawedIndex);
  eq(roundFor(FLAW_PAIRS.length).pair, FLAW_PAIRS[0]);
});

Deno.test("view and exports loader load (syntax and imports)", async () => {
  const v = await import("../src/view.js");
  assert(typeof v.createView === "function");
  const x = await (await import("../src/exports-loader.js")).loadExports();
  eq(JSON.parse(x.toJson({ version: 1, title: "", requirements: [] })).version, 1);
  let threw = false;
  try { if (!x.ready.csv) x.toCsv({}); } catch { threw = true; }
  assert(threw || x.ready.csv);
});
