// The session: edits as single Undo steps, autosave, and version 1 autosaves.
import { createSession, STORAGE_NAME } from "../src/state.js";
import { meta } from "../src/index.js";
import { metaProblems } from "../../shared/src/tool.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const mem = () => { const m = new Map(); return { m, storage: () => ({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }) }; };

Deno.test("meta is complete", () => eq(metaProblems(meta), []));

Deno.test("customers CRUD, one undo step each", () => {
  const s = createSession();
  eq(s.addCustomer("It must be cheap."), "C1");
  eq(s.addCustomer("It must be small."), "C2");
  assert(s.editCustomer("C1", "Cheap."));
  eq(s.doc.customers[0].text, "Cheap.");
  s.undo();
  eq(s.doc.customers[0].text, "It must be cheap.");
  assert(s.removeCustomer("C2"));
  eq(s.doc.customers.length, 1);
  s.undo();
  eq(s.doc.customers.length, 2);
  assert(!s.editCustomer("C9", "x") && !s.removeCustomer("C9"));
  eq(s.addCustomer("n"), "C3");
});

Deno.test("ER add, edit, move, delete under a customer; one undo step each", () => {
  const s = createSession();
  const c = s.addCustomer("Cheap");
  const d = s.addCustomer("Small");
  eq(s.addER({ customerId: c, statement: "" }), null);
  eq(s.addER({ customerId: "C9", statement: "x" }), null);
  eq(s.addER({ customerId: c, statement: "fast", opener: "bogus" }), null);
  eq(s.addER({ customerId: c, statement: "The system shall cost under $15.", opener: "shall" }), "R1");
  eq(s.addER({ statement: "loose" }), "R2");
  eq(s.groups().map((g) => [g.customer?.id ?? null, g.ers.map((r) => r.id)]), [["C1", ["R1"]], ["C2", []], [null, ["R2"]]]);
  assert(s.editER("R1", { statement: "The system shall cost under $20.", customerId: d }));
  eq(s.doc.requirements[0].customerId, "C2");
  assert(!s.editER("R1", { statement: "  " }) && !s.editER("R9", {}) && !s.editER("R1", { customerId: "C9" }));
  s.undo();
  eq([s.doc.requirements[0].statement, s.doc.requirements[0].customerId], ["The system shall cost under $15.", "C1"]);
  assert(s.removeER("R1") && !s.removeER("R1"));
  eq(s.doc.requirements.length, 1);
  s.undo();
  eq(s.doc.requirements.length, 2);
  s.redo();
  eq(s.doc.requirements.length, 1);
});

Deno.test("removing a customer keeps its ERs, ungrouped; undo restores", () => {
  const s = createSession();
  const c = s.addCustomer("Cheap");
  s.addER({ customerId: c, statement: "The system shall cost under $15." });
  s.removeCustomer(c);
  eq(s.doc.requirements[0].customerId, null);
  eq(s.groups().length, 1);
  s.undo();
  eq(s.doc.requirements[0].customerId, "C1");
});

Deno.test("check passes through to the live checker; never blocks", () => {
  const s = createSession();
  assert(s.check("").empty);
  assert(!s.check("fast").empty);
  assert(s.addER({ statement: "fast" }));
});

Deno.test("autosave v2 round trip; bad data ignored", () => {
  const { m, storage } = mem(), key = `t/${STORAGE_NAME}`;
  const a = createSession({ storage, key });
  const c = a.addCustomer("Cheap");
  a.addER({ customerId: c, statement: "The system shall cost under $15.", opener: "shall" });
  a.flush();
  const raw = JSON.parse(m.get(key));
  eq([raw.version, raw.doc.version], [2, 2]);
  const b = createSession({ storage, key });
  eq([b.doc.customers.length, b.doc.requirements.length], [1, 1]);
  m.set(key, "{nonsense");
  eq(createSession({ storage, key }).doc.requirements.length, 0);
  m.set(key, JSON.stringify({ version: 99, doc: raw.doc }));
  eq(createSession({ storage, key }).doc.requirements.length, 0);
});

Deno.test("v1 autosave migrates to v2 and keeps _legacy", () => {
  const { m, storage } = mem(), key = `t/${STORAGE_NAME}`;
  const v1 = { version: 1, title: "Old", requirements: [
    { id: "R1", kind: "customer", categories: [], fields: {}, statement: "Customers want it small", statementEdited: true, source: {}, verification: {}, notes: "n" },
    { id: "R2", kind: "system", categories: ["energy"], fields: {}, statement: "The system shall use under 10 W.", statementEdited: true, source: { parentId: "R1" }, verification: {}, notes: "keep" } ] };
  m.set(key, JSON.stringify({ version: 1, doc: v1 }));
  const s = createSession({ storage, key });
  eq(s.doc.version, 2);
  eq(s.doc.customers.length, 1);
  eq(s.doc.requirements.length, 1);
  eq(s.doc.requirements[0].customerId, "C1");
  eq(s.doc.requirements[0]._legacy.notes, "keep");
  s.addER({ statement: "x" });
  s.flush();
  eq(JSON.parse(m.get(key)).version, 2);
  assert(s.doc.requirements[0]._legacy !== undefined);
});

Deno.test("JSON save and load; v1 text loads; load is one undo step", () => {
  const a = createSession();
  a.addER({ statement: "The system shall cost under $15." });
  const b = createSession();
  b.load(a.save());
  eq(b.doc.requirements.length, 1);
  b.undo();
  eq(b.doc.requirements.length, 0);
  b.load(JSON.stringify({ version: 1, title: "", requirements: [{ id: "R1", kind: "system", categories: [], fields: {}, statement: "The system shall x.", source: {}, verification: {} }] }));
  eq(b.doc.version, 2);
  let threw = false;
  try { b.load("{}"); } catch { threw = true; }
  assert(threw);
});

Deno.test("subscribers hear every change", () => {
  const s = createSession();
  let n = 0;
  s.subscribe(() => n++);
  s.addCustomer("a");
  s.addER({ statement: "x" });
  s.setTitle("t");
  eq(n, 3);
});
