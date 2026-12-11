// ER2: requirement core. Run: quarto run tools/logic/requirements/test/run.js
import { CATEGORIES, KINDS, TRAITS, newRequirement, newDocument, assembleStatement, toJSON, fromJSON, migrateToV2, fieldsFor, IEEE_HINTS } from "../src/model.js";
import { checkTraits, checkDocument, hasNumberWithUnit, longestDurationDays } from "../src/traits.js";
import { WORD_LISTS } from "../src/words.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), `${m ?? ""} got ${JSON.stringify(a)} want ${JSON.stringify(b)}`);

// Build a requirement from a finished statement, source set, method set, all judgement ticks given.
function mk(statement, { kind = "system", categories = ["performance"], tick = true, source = true } = {}) {
  const r = newRequirement("ER-1", kind, categories);
  r.statement = statement; r.statementEdited = true;
  if (source) r.source.stakeholder = "Project partner";
  r.verification.method = "Bench test";
  for (const t of TRAITS) r.traits[t].confirmed = tick;
  return r;
}

Deno.test("schema: ten categories with the document's fields", () => {
  eq(CATEGORIES.map((c) => c.label), ["Performance", "Project", "Functional", "Usability", "Reliability/Availability", "Economic", "Energy", "Environmental", "Health and Safety", "Manufacturability"]);
  eq(CATEGORIES.find((c) => c.id === "usability").fields.map((f) => f.label), ["user group", "what the user group is able to do", "quality metric", "qualifier"]);
  eq(CATEGORIES.find((c) => c.id === "functional").fields.map((f) => f.label), ["functions/abilities", "input conditions", "output conditions"]);
  eq(CATEGORIES.find((c) => c.id === "healthSafety").fields.map((f) => f.label), ["action", "qualifier for detection", "action causing a safety need"]);
  eq(KINDS.map((k) => k.id), ["customer", "system", "project", "constraint"]);
  for (const t of TRAITS) assert(IEEE_HINTS[t].url === null && IEEE_HINTS[t].text, "hint");
});

Deno.test("fields dedupe across categories and come from the kind otherwise", () => {
  const r = newRequirement("a", "system", ["economic", "energy"]);
  eq(fieldsFor(r).map((f) => f.key), ["qualityMetric", "qualifier"]);
  eq(fieldsFor(newRequirement("b", "constraint")).map((f) => f.key), ["imposedBy", "why"]);
});

Deno.test("the document's good examples pass every automatic check", () => {
  for (const c of CATEGORIES) {
    const r = mk(c.example, { categories: [c.id], tick: false });
    const res = checkTraits(r);
    for (const t of ["abstract", "unambiguous", "verifiable"]) assert(res.traits[t].auto === false && res.traits[t].reason.startsWith("Needs your confirmation"), `${c.id} ${t}: ${res.traits[t].reason}`);
    const ok = mk(c.example, { categories: [c.id] });
    assert(checkTraits(ok).allMet, `${c.id} all met: ${JSON.stringify(checkTraits(ok).traits)}`);
  }
});

Deno.test("bad: 'transmit long distances' flags Unambiguous; good '100 feet' passes", () => {
  const bad = checkTraits(mk("The system can transmit long distances."));
  assert(bad.traits.unambiguous.ok === false && bad.traits.unambiguous.auto === true, "flag");
  assert(bad.traits.unambiguous.reason.includes("long distances"), bad.traits.unambiguous.reason);
  const good = checkTraits(mk("The system can transmit at least 100'."));
  assert(good.traits.unambiguous.ok === true, good.traits.unambiguous.reason);
  assert(checkTraits(mk("The system can transmit at least 100 feet.")).traits.unambiguous.ok, "100 feet");
});

Deno.test("bad: 802.11 flags Abstract; good '100 feet' passes", () => {
  const bad = checkTraits(mk("The system must use an 802.11 wireless network."));
  assert(bad.traits.abstract.ok === false && bad.traits.abstract.auto === true && bad.traits.abstract.reason.includes("802.11"), "abstract");
  assert(checkTraits(mk("The system will communicate over at least 100 feet.")).traits.abstract.ok, "good");
});

Deno.test("traceable: no source fails, stakeholder or existing parent passes, missing parent fails", () => {
  assert(checkTraits(mk("x 5 V", { source: false })).traits.traceable.ok === false, "none");
  assert(checkTraits(mk("x 5 V")).traits.traceable.ok, "stakeholder");
  const r = mk("x 5 V", { source: false }); r.source.parentId = "ER-9";
  assert(checkTraits(r, { ids: new Set(["ER-9"]) }).traits.traceable.ok, "parent");
  assert(!checkTraits(r, { ids: new Set(["ER-2"]) }).traits.traceable.ok, "missing parent");
});

Deno.test("traceable is automatic (the source is picked, not judged)", () => {
  eq(checkTraits(mk("x 5 V")).traits.traceable.auto, true);
});

Deno.test("comparatives need a reference", () => {
  assert(!checkTraits(mk("X must be bigger.")).traits.unambiguous.ok, "bare");
  assert(checkTraits(mk("X must be bigger than 4 inches.")).traits.unambiguous.ok, "referenced");
  assert(!checkTraits(mk("The system will be faster than.")).traits.unambiguous.ok, "faster than");
});

Deno.test("vague customer words flag; customer requirements are not checked", () => {
  assert(!checkTraits(mk("The system must be cheap and 5 V.")).traits.unambiguous.ok, "cheap");
  eq(checkTraits(mk("It must be cheap.", { kind: "customer", categories: [] })).applicable, false);
});

Deno.test("no number with a unit fails; functional and constraint are exempt", () => {
  assert(!checkTraits(mk("The system will respond quickly enough.")).traits.unambiguous.ok, "no number");
  assert(checkTraits(mk("It must run on Android OS.", { kind: "constraint", categories: [] })).traits.unambiguous.ok, "constraint");
  assert(hasNumberWithUnit("within 100ms") && hasNumberWithUnit("no more than $15") && hasNumberWithUnit("5% or .05G") && hasNumberWithUnit("by the 1st of December"), "units");
  assert(!hasNumberWithUnit("section 3"), "bare number");
});

Deno.test("verifiable: needs a method; long duration needs a substitute; trait result shape", () => {
  const r = mk("The system will operate for 9 months without a failure.", { categories: ["reliability"] });
  r.verification.method = "";
  assert(checkTraits(r).traits.verifiable.ok === false, "no method");
  r.verification.method = "Run test";
  assert(checkTraits(r, { maxVerifyDays: 60 }).traits.verifiable.ok === false, "over limit");
  assert(checkTraits(r, { maxVerifyDays: 60 }).traits.verifiable.reason.includes("substitute"), "reason");
  assert(checkTraits(r, { maxVerifyDays: 400 }).traits.verifiable.ok, "within limit");
  r.verification.substitute = "Accelerated thermal cycling";
  assert(checkTraits(r, { maxVerifyDays: 60 }).traits.verifiable.ok, "substitute");
  eq(Object.keys(checkTraits(r).traits.verifiable).sort(), ["auto", "ok", "reason"]);
  eq(longestDurationDays("for 9 months"), 270);
  eq(longestDurationDays("no time here"), null);
});

Deno.test("judgement traits stay unmet without the student's tick, even if form passes", () => {
  const res = checkTraits(mk("The system will measure 5 V within 100ms.", { tick: false }));
  eq(res.allMet, false);
  eq(res.failing, ["abstract", "unambiguous", "verifiable"]);
  for (const t of ["abstract", "unambiguous", "verifiable"]) eq(res.traits[t].auto, false);
});

Deno.test("statement assembles from filled fields; edits win", () => {
  const r = newRequirement("a", "system", ["reliability"]);
  r.fields = { action: "will operate", duration: "for 9 months", qualityMetric: "without a failure" };
  eq(assembleStatement(r), "will operate for 9 months without a failure");
  r.statement = "The system will operate for 9 months without a failure."; r.statementEdited = true;
  eq(assembleStatement(r), r.statement);
});

Deno.test("JSON round trip and version check; checkDocument", () => {
  const d = newDocument("T"); d.requirements.push(mk("x 5 V"));
  eq(fromJSON(toJSON(d)), d);
  let threw = false; try { fromJSON('{"version":99,"requirements":[]}'); } catch { threw = true; } assert(threw, "version");
  eq(checkDocument(d).length, 1);
});

Deno.test("word lists: every word has a source and is unapproved", () => {
  for (const [name, list] of Object.entries(WORD_LISTS)) for (const e of list) assert(e.word && e.source && e.approved === false, `${name} ${e.word}`);
});

const v1doc = () => {
  const c = newRequirement("R1", "customer"); c.fields = { stakeholder: "Users want quiet." };
  const e = newRequirement("R2", "functional"); e.statement = "The system shall emit under 40 dB."; e.statementEdited = true;
  e.source.parentId = "R1"; e.verification = { method: "test", condition: "at 1 m", substitute: "" }; e.notes = "n";
  return { version: 1, title: "T", requirements: [c, e] };
};
const v2doc = () => ({ version: 2, title: "T2", customers: [{ id: "C1", text: "Quiet." }],
  requirements: [{ id: "R1", customerId: "C1", statement: "The system shall emit under 40 dB.", opener: "shall" }] });

Deno.test("fromJSON accepts v1 and v2, rejects others", () => {
  eq(fromJSON(JSON.stringify(v1doc())).version, 1);
  eq(fromJSON(JSON.stringify(v2doc())), v2doc());
  let threw = false; try { fromJSON('{"version":3,"requirements":[]}'); } catch { threw = true; } assert(threw);
});
Deno.test("v2 round trip and assembleStatement returns statement", () => {
  eq(fromJSON(toJSON(v2doc())), v2doc());
  eq(assembleStatement(v2doc().requirements[0]), "The system shall emit under 40 dB.");
});
Deno.test("migrateToV2: v1 to v2 with _legacy", () => {
  const m = migrateToV2(v1doc());
  eq(m.version, 2); eq(m.customers, [{ id: "C1", text: "Users want quiet." }]);
  eq(m.requirements.length, 1);
  const r = m.requirements[0];
  eq([r.id, r.customerId, r.statement, r.verification], ["R2", "C1", "The system shall emit under 40 dB.", "test, at 1 m"]);
  eq(r._legacy.notes, "n"); eq(r._legacy.source.parentId, "R1");
  eq(migrateToV2(m), m);
  eq(fromJSON(toJSON(m)), m);
});
