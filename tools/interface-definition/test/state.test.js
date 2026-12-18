// The Interface Definition session: document, Undo, autosave, and moving the old arrow props over (PLAN1 step 4).
import { createSession, STORAGE_NAME } from "../src/state.js";
import { OUTSIDE, interfaceName } from "../../shared/src/design/index.js";
import { TYPES } from "../src/types.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const diagram = (props, label = "CPU_Mem_bus") => JSON.stringify({ format: "block-diagram/0.5", blocks: [{ id: "b1", name: "CPU" }, { id: "b2", name: "Mem" }], edges: [{ id: "e1", from: { block: "b1" }, to: { block: "b2" }, label: { text: label }, props }] });
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };

Deno.test("every edit is one Undo step; Undo and Redo restore it", () => {
  const s = createSession();
  const id = s.addInterface({ from: OUTSIDE, to: "b1", type: "dcpwr" });
  const p = s.addProperty(id, { name: "Vmax" });
  s.editProperty(id, p, { value: "5 V" });
  eq(s.doc.interfaces[0].properties[0].value, "5 V");
  s.undo(); eq(s.doc.interfaces[0].properties[0].value, "");
  s.undo(); eq(s.doc.interfaces[0].properties.length, 0);
  s.redo(); eq(s.doc.interfaces[0].properties.length, 1);
  assert(s.canUndo && s.canRedo);
});

Deno.test("a chosen type fills the common properties of that type once", () => {
  const s = createSession(), id = s.addInterface({ from: "b1", to: "b2", type: "" });
  s.editInterface(id, { type: "dcpwr" });
  const names = s.doc.interfaces[0].properties.map((p) => p.name);
  eq(names, TYPES.find((t) => t.code === "dcpwr").common.map((c) => c.name));
  s.editInterface(id, { type: "acpwr" });
  eq(s.doc.interfaces[0].properties.length, names.length, "changing type keeps what the student has");
});

Deno.test("flags: a new interface has too few properties; the flag list reads the context", () => {
  const s = createSession(), id = s.addInterface({ from: OUTSIDE, to: "b1", type: "other" });
  assert(s.flags().some((f) => f.code === "few-properties" && f.interfaceId === id));
  assert(s.flags().some((f) => f.code === "orphan-interface"));
  s.setContext({ requirements: { customers: [], requirements: [{ id: "R1", customerId: null, statement: "s" }] } });
  s.editInterface(id, { erIds: ["R9"] });
  assert(s.flags().some((f) => f.code === "unknown-er"));
  s.setContext({});
  assert(!s.flags().some((f) => f.code === "unknown-er"), "severed: ER ids are not checked");
});

Deno.test("names are derived from the ends and the block names, never stored", () => {
  const s = createSession(), id = s.addInterface({ from: "b1", to: OUTSIDE, type: "comm" });
  s.setContext({ diagram: JSON.parse(diagram({})) });
  eq(s.name(id), "CPU_outside_comm");
  assert(!JSON.stringify(s.doc).includes("CPU_outside"), "stored");
  eq(interfaceName(s.doc.interfaces[0], null), "b1_outside_comm");
});

Deno.test("save and load round trip; a file that is not an interface set is refused", () => {
  const s = createSession(); s.addInterface({ from: "b1", to: "b2", type: "dsig" });
  const t = createSession(); t.load(s.save());
  eq(t.doc, s.doc);
  let threw = false; try { t.load("{\"format\":\"nope\"}"); } catch { threw = true; }
  assert(threw, "refused"); eq(t.doc, s.doc, "kept");
});

Deno.test("autosave keeps the set and a new session restores it", () => {
  const st = memory(), key = `x/${STORAGE_NAME}`;
  const a = createSession({ storage: () => st, key }); a.addInterface({ from: "b1", to: "b2", type: "dsig" }); a.flush();
  assert(st.m.has(key), "written");
  eq(createSession({ storage: () => st, key }).doc.interfaces.length, 1);
});

Deno.test("legacy: one old diagram autosave is moved over without asking; no Undo step for it", () => {
  const s = createSession({ legacy: () => [diagram({ Vmax: "5V", Vmin: "4V" })] });
  eq(s.pending, null);
  eq(s.doc.interfaces.length, 1);
  eq(s.doc.interfaces[0].properties.map((p) => p.name), ["Vmax", "Vmin"]);
  assert(!s.canUndo, "import is not an edit");
});

Deno.test("legacy: two autosaves that agree import once; two that differ ask, and nothing is imported until answered", () => {
  const same = createSession({ legacy: () => [diagram({ a: "1" }), diagram({ a: "1" })] });
  eq([same.pending, same.doc.interfaces.length], [null, 1]);
  const s = createSession({ legacy: () => [diagram({ a: "1" }), diagram({ a: "2" })] });
  eq(s.doc.interfaces.length, 0);
  eq(s.pending.choices.length, 2);
  s.chooseLegacy(1);
  eq([s.pending, s.doc.interfaces[0].properties[0].value], [null, "2"]);
});

Deno.test("legacy: skipped when the tool already has its own autosave, or when none reads as a diagram; asking can be declined", () => {
  const st = memory(), key = `x/${STORAGE_NAME}`;
  const a = createSession({ storage: () => st, key }); a.addInterface({}); a.flush();
  eq(createSession({ storage: () => st, key, legacy: () => [diagram({ a: "1" })] }).doc.interfaces.length, 1, "own autosave wins");
  eq(createSession({ legacy: () => ["not json", "{}"] }).doc.interfaces.length, 0);
  const s = createSession({ legacy: () => [diagram({ a: "1" }), diagram({ a: "2" })] });
  s.chooseLegacy(null); eq([s.pending, s.doc.interfaces.length], [null, 0]);
});

Deno.test("IF5: commitInterface adds and saves with all properties as one Undo step", () => {
  const s = createSession();
  const id = s.commitInterface(null, { from: "outside", to: "system", type: "other", erIds: ["ER1"], properties: [{ name: "Vmax", value: "5V" }, { name: "I", value: "1A" }] });
  eq(s.doc.interfaces[0].properties.map((p) => p.id), ["P1", "P2"]);
  s.commitInterface(id, { from: "outside", to: "b1", type: "other", erIds: [], properties: [{ id: "P2", name: "I", value: "2A" }, { name: "new", value: "" }] });
  eq(s.doc.interfaces[0].properties.map((p) => [p.id, p.value]), [["P2", "2A"], ["P3", ""]]);
  eq(s.doc.interfaces[0].to, "b1");
  s.undo();
  eq(s.doc.interfaces[0].properties.length, 2);
});
