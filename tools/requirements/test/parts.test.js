// Typed sentence parts: the sentence they make, and what a draft may leave open.
import { newPart, statementOf, partsFromStatement, measureProblems, moveItem, PART_KINDS, partOk } from "../src/parts.js";
import { newDocument, newCustomer, newER, problems, crIdsOf, approvalWarnings } from "../src/model.js";
import { migrate } from "../src/migrate.js";
import { createSession } from "../src/state.js";
import { check } from "../src/check.js";
import { readRequirements } from "../../shared/src/design/read.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("parts derive a statement", () => {
  const parts = [newPart("opener", { id: "shall" }), newPart("action", { text: "respond" }), newPart("measure", { cmp: "within", value: "200", unit: "ms" }), newPart("text", { text: "to a request" })];
  eq(statementOf(parts), "The system shall respond within 200 ms to a request");
  eq(statementOf([newPart("condition", { lead: "when", text: "powered" })]), "when powered");
  eq(PART_KINDS.length, 11);
  eq(partsFromStatement("  be fast "), [{ kind: "text", text: "be fast" }]);
  eq(partsFromStatement(" "), []);
});

Deno.test("measure needs value and unit; draft allowed, approval warns", () => {
  const parts = [newPart("measure", { cmp: "at most", value: "5", unit: "" })];
  eq(measureProblems(parts), [{ index: 0, missing: ["unit"] }]);
  const er = { id: "R1", customerIds: [], parts, statement: "at most 5" };
  assert(approvalWarnings(er).length >= 2, "measure and CR link");
  eq(approvalWarnings({ id: "R1", customerIds: ["C1"], parts: [newPart("measure", { cmp: "at most", value: "5", unit: "kg" })] }), []);
});

Deno.test("moveItem", () => eq(moveItem([1, 2, 3], 0, 1), [2, 1, 3]));

Deno.test("many CRs and approval validate; old files unchanged in meaning", () => {
  const d = newDocument("t");
  d.customers.push(newCustomer("C1", "a"), newCustomer("C2", "b"));
  d.requirements.push(newER("R1", { customerIds: ["C1", "C2"], statement: "The system shall x", approval: { by: "Pat", date: "2026-12-15" } }));
  eq(problems(d), []);
  eq(d.requirements[0].customerId, "C1");
  eq(crIdsOf(d.requirements[0]), ["C1", "C2"]);
  d.requirements[0].customerIds = ["C9"];
  assert(problems(d).length === 1);
  const old = { version: 2, title: "", customers: [{ id: "C1", text: "a" }], requirements: [{ id: "R1", customerId: "C1", statement: "The system shall y", opener: "shall" }] };
  const m = migrate(old);
  eq(m, old, "unchanged");
  eq(crIdsOf(m.requirements[0]), ["C1"]);
  const r = readRequirements(d);
  eq(r.ers[0].approval, { by: "Pat", date: "2026-12-15" });
});

Deno.test("session: customerIds, parts, approval, one undo step each", () => {
  const s = createSession();
  const a = s.addCustomer("a"), b = s.addCustomer("b");
  const id = s.addER({ customerIds: [a, b], parts: [newPart("opener", { id: "must" }), newPart("action", { text: "run" })] });
  const er = () => s.doc.requirements[0];
  eq([er().statement, er().opener, er().customerId, er().customerIds], ["The system must run", "must", a, [a, b]]);
  eq(s.addER({ customerIds: ["C9"], statement: "x" }), null);
  const w = s.setApproval(id, { by: "Pat", date: "2026-12-15" });
  assert(w.ok && w.warnings.length === 0, JSON.stringify(w));
  eq(er().approval, { by: "Pat", date: "2026-12-15" });
  s.setApproval(id, null);
  assert(!er().approval, "cleared");
  s.removeCustomer(b);
  eq(er().customerIds, [a]);
  s.undo(); eq(er().customerIds, [a, b]);
  assert(!s.setApproval("R9", {}).ok);
  const warn = s.setApproval(id, { by: "P", date: "d" }); // still approves: warn only
  assert(warn.ok);
});

Deno.test("checker: two sections; CR link is a site hint", () => {
  const c = check("The system shall respond within 200 ms.", { crCount: 0 });
  assert(c.sections.site.flags.some((f) => f.rule === "crLink"), "crLink");
  assert(!check("The system shall respond within 200 ms.", { crCount: 1 }).flags.some((f) => f.rule === "crLink"));
  assert(!check("The system shall respond within 200 ms.").flags.some((f) => f.rule === "crLink"), "no context, no hint");
  eq(c.sections.site.properties.every((p) => p.auto), true);
  eq(c.sections.student.items.map((i) => i.id), ["necessary", "feasible", "correct", "level", "oneMeaning", "nothingMissing", "singular", "testable"]);
  eq(check("").sections.student.items.length, 8);
});

Deno.test("PLAN1F: tolerance and mode chips read as text; old parts and statements unchanged", () => {
  const old = [newPart("opener", { id: "shall" }), newPart("action", { text: "respond" }), newPart("measure", { cmp: "within", value: "2", unit: "s" })];
  const before = statementOf(old);
  const parts = [...old, newPart("tolerance", { text: "+/- 5 %" }), newPart("mode", { text: "in standby" })];
  eq(statementOf(parts), `${before} +/- 5 % in standby`);
  eq(statementOf(old), before);
  eq(newPart("tolerance"), { kind: "tolerance", text: "" });
  eq(partOk(newPart("mode")), true);
});

import { parseSentence as _ps, statementOf as _so } from "../src/parts.js";
Deno.test("ER9: parseSentence places opener, condition and time chips", () => {
  const p = _ps("The system shall log data when power fails within 2 s");
  if (JSON.stringify(p.map((x) => x.kind)) !== JSON.stringify(["opener", "text", "condition", "time"])) throw new Error(JSON.stringify(p));
  if (_so(p) !== "The system shall log data when power fails within 2 s") throw new Error(_so(p));
  if (_ps("  ").length !== 0) throw new Error("empty");
  if (_ps("be fast")[0].kind !== "text") throw new Error("plain text");
});
