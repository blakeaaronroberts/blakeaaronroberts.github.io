// The version 2 document shape, and reading version 1 documents.
import { migrate, parseDocument } from "../src/migrate.js";
import { OPENERS, PROPERTIES, STANDARD, newDocument, newCustomer, newER, toJson, problems, VERSION } from "../src/model.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const throws = (f) => { try { f(); } catch { return; } throw new Error("expected throw"); };

const v1 = {
  version: 1, title: "Scale",
  requirements: [
    { id: "R1", kind: "customer", categories: [], fields: { stakeholder: "Pat", vagueWord: "small", worldview: "w" }, statement: "Customers want it small", statementEdited: true, source: {}, verification: {}, status: "draft", notes: "n" },
    { id: "R2", kind: "system", categories: ["energy", "economic"], fields: {}, statement: "The system shall use under 10 W.", statementEdited: true,
      source: { stakeholder: "Pat", parentId: "R1" }, verification: { method: "meter", condition: "1 h", substitute: "x" }, traits: { abstract: { confirmed: true } }, status: "ok", notes: "keep" },
    { id: "R3", kind: "project", categories: [], fields: {}, statement: "The project shall finish.", statementEdited: true, source: { parentId: "R99" }, verification: {} },
  ],
};

Deno.test("v2 model shape", () => {
  eq(VERSION, 2);
  eq(OPENERS.map((o) => o.id), ["shall", "must", "users"]);
  eq(OPENERS.map((o) => o.text), ["The system shall", "The system must", "9 out of 10 users"]);
  eq(PROPERTIES.map((p) => p.label), ["Necessary", "Appropriate", "Unambiguous", "Complete", "Singular", "Feasible", "Verifiable", "Correct", "Conforming"]);
  assert(/29148:2018/.test(STANDARD.cite) && /1233/.test(STANDARD.predecessor));
  eq(problems(newDocument("t")), []);
});

Deno.test("v1 to v2: customers, parentId map, dropped fields", () => {
  const d = migrate(v1);
  eq(d.version, 2);
  eq(d.title, "Scale");
  eq(d.customers, [{ id: "C1", text: "Customers want it small" }]);
  eq(d.requirements.map((r) => [r.id, r.customerId]), [["R2", "C1"], ["R3", null]]);
  const r = d.requirements[0];
  eq(r.statement, "The system shall use under 10 W.");
  eq(r.verification, "meter, 1 h");
  eq(r.type, "Energy");
  for (const k of ["stakeholder", "notes", "status", "fields", "traits", "source", "kind", "categories"]) assert(!(k in r), `${k} not dropped`);
  eq(r._legacy.notes, "keep");
  eq(r._legacy.source.parentId, "R1");
  eq(problems(d), []);
});

Deno.test("v2 round trip is identity", () => {
  const d = migrate(v1);
  eq(parseDocument(toJson(d)), d);
  const s = toJson(newDocument("x"));
  eq(toJson(parseDocument(s)), s);
});

Deno.test("v1 text input migrates; v2 passes", () => {
  eq(parseDocument(JSON.stringify(v1)), migrate(v1));
  const d = newDocument("t");
  d.customers.push(newCustomer("C1", "Need"));
  d.requirements.push(newER("R1", { customerId: "C1", statement: "The system must work.", opener: "must" }));
  eq(parseDocument(toJson(d)), d);
});

Deno.test("bad input", () => {
  throws(() => parseDocument("not json"));
  throws(() => parseDocument("null"));
  throws(() => parseDocument("[]"));
  throws(() => parseDocument(JSON.stringify({ version: 3, requirements: [] })));
  throws(() => parseDocument(JSON.stringify({ version: 2, customers: [], requirements: "x" })));
  throws(() => migrate(null));
  throws(() => parseDocument(JSON.stringify({ version: 2, customers: [], requirements: [{ id: "R1", customerId: "C9", statement: "s" }] })));
});

Deno.test("problems finds dup ids, bad opener, non-string statement", () => {
  const d = newDocument("t");
  d.requirements.push(newER("R1", { statement: "a" }), newER("R1", { statement: "b" }));
  assert(problems(d).length >= 1);
  const e = newDocument(""); e.requirements.push({ id: "R1", customerId: null, statement: 3, opener: "bogus" });
  assert(problems(e).length >= 2);
});

Deno.test("empty v1 migrates", () => eq(migrate({ version: 1, title: "", requirements: [] }), { version: 2, title: "", customers: [], requirements: [] }));
