// BDHOT1 step 4: the interface set is edited by two tools (Interface Definition, Block Diagram) and by two browser tabs.
// Real session and real Block Diagram store on one storage: no edit is lost and no id is used twice.
import { toMarkdown } from "../src/exports.js";
import { createSession } from "../src/state.js";
import { storageInterfaces } from "../../block-diagram/src/links.js";
import { addInterface, addProperty, removeInterface } from "../../shared/src/design/index.js";
import { rebaseSet } from "../../shared/src/design/merge.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const KEY = "interface-definition/interfaces";
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };
const win = () => { const l = {}; return { l, addEventListener: (t, f) => { l[t] = f; }, removeEventListener: (t) => { delete l[t]; } }; };
const ids = (set) => set.interfaces.map((i) => i.id);
const types = (set) => set.interfaces.map((i) => i.type);
const setName = (set, id, name) => ({ ...set, interfaces: set.interfaces.map((i) => (i.id === id ? { ...i, name } : i)) });

function both({ attach = true } = {}) {
  const box = memory(), storage = () => box, s = createSession({ key: KEY, storage }), w = win();
  const detach = attach ? s.attach(w, null) : () => {};
  return { box, s, w, bd: storageInterfaces(storage, KEY), detach };
}

Deno.test("an interface made in the Block Diagram survives the next edit in Interface Definition, with its own id", () => {
  const { s, bd, detach } = both();
  s.addInterface({ type: "one" }); s.flush();
  bd.write(addInterface(bd.read(), { type: "two" }).set);
  s.addInterface({ type: "three" }); s.flush();
  eq(ids(bd.read()), ["I1", "I2", "I3"]); eq(types(bd.read()), ["one", "two", "three"]);
  detach();
});

Deno.test("an unsaved Interface Definition edit is written before the Block Diagram reads, so neither is lost", () => {
  const { s, bd, detach } = both();
  const id = s.addInterface({ type: "one" }); s.flush();
  s.editInterface(id, { type: "changed" });   // still waiting for the autosave
  const set = bd.read();
  eq(types(set), ["changed"], "the Block Diagram sees it");
  bd.write(setName(set, id, "Bus")); s.flush();
  eq(bd.read().interfaces[0].name, "Bus"); eq(types(bd.read()), ["changed"]);
  detach();
});

Deno.test("Undo and Redo in Interface Definition keep what the Block Diagram wrote", () => {
  const { s, bd, detach } = both();
  const id = s.addInterface({ type: "one" }); s.editInterface(id, { type: "two" }); s.flush();
  bd.write(setName(addInterface(bd.read(), { type: "stub" }).set, id, "Bus"));
  s.undo(); s.flush();
  eq(types(bd.read()), ["one", "stub"]); eq(bd.read().interfaces[0].name, "Bus");
  s.redo(); s.flush();
  eq(types(bd.read()), ["two", "stub"]); eq(bd.read().interfaces[0].name, "Bus");
  detach();
});

Deno.test("a write from another tab is merged at the next save and shown on the storage event", () => {
  const { box, s, w, detach } = both(), other = createSession({ key: KEY, storage: () => box });
  s.addInterface({ type: "one" }); s.flush();
  const tab = createSession({ key: KEY, storage: () => box });
  let told = 0; s.subscribe(() => { told++; });
  tab.addInterface({ type: "tab" });
  box.setItem(KEY, JSON.stringify(tab.doc));   // as another tab would: nothing in this page is told
  w.l.storage({ key: KEY });
  eq(types(s.doc), ["one", "tab"]); assert(told > 0, "the open form redraws");
  s.addInterface({ type: "three" }); other.addInterface({ type: "four" }); s.flush(); other.flush(); tab.flush();
  eq(new Set(ids(s.doc)).size, s.doc.interfaces.length, "no id twice");
  s.addProperty("I1", { name: "x" }); s.flush();
  eq(types(JSON.parse(box.getItem(KEY))).sort(), ["four", "one", "tab", "three"]);
  detach();
});

Deno.test("a stub taken back by the Block Diagram's Undo leaves Interface Definition too", () => {
  const { s, bd, detach } = both();
  s.addInterface({ type: "one" }); s.flush();
  bd.write(addInterface(bd.read(), { type: "stub" }).set); eq(ids(s.doc), ["I1", "I2"]);
  bd.write(removeInterface(bd.read(), "I2")); s.addInterface({ type: "new" }); s.flush();
  eq(types(bd.read()), ["one", "new"]); eq(ids(bd.read()), ["I1", "I3"], "an id is not given out again");
  detach();
});

Deno.test("a refused save does not make the session drop its own edits", () => {
  const { box, s } = both({ attach: false });
  s.addInterface({ type: "one" }); s.flush();
  const real = box.setItem; box.setItem = () => { throw new Error("full"); };
  s.editInterface("I1", { type: "two" }); s.flush();
  box.setItem = real;
  s.addInterface({ type: "three" }); s.flush();
  eq(types(JSON.parse(box.getItem(KEY))), ["two", "three"]);
});

Deno.test("rebaseSet: field by field, ours wins a clash, a clashing new id is renumbered", () => {
  const base = addInterface({ format: "design-interfaces/0.1", seq: 0, interfaces: [] }, { type: "a" }).set;
  const theirs = setName(addInterface(base, { type: "theirs" }).set, "I1", "T");
  const ours = addProperty(addInterface(base, { type: "ours" }).set, "I1", { name: "p" }).set;
  const { set } = rebaseSet(base, theirs, ours);
  eq(set.interfaces.map((i) => [i.id, i.type]), [["I1", "a"], ["I2", "theirs"], ["I3", "ours"]]);
  eq(set.interfaces[0].name, "T"); eq(set.interfaces[0].properties.length, 1);
  assert(set.seq >= 3, "counter past every id");
  eq(rebaseSet(base, setName(base, "I1", "T"), setName(base, "I1", "O")).set.interfaces[0].name, "O");
});

Deno.test("arrow props moved over from an old diagram are saved, so the Block Diagram links to them and makes no second copy", () => {
  const diagram = JSON.stringify({ format: "block-diagram/0.5", blocks: [{ id: "b1", name: "A" }, { id: "b2", name: "B" }], edges: [{ id: "e1", from: { block: "b1" }, to: { block: "b2" }, label: null, props: { rate: "1" } }] });
  const box = memory(), s = createSession({ key: KEY, storage: () => box, legacy: () => [diagram] }), stop = s.attach(win(), null);
  eq(ids(storageInterfaces(() => box, KEY).read()), ["I1"]);
  stop();
});

Deno.test("signals made in the Block Diagram are read, kept by an edit here, and exported", () => {
  const box = memory(), s = createSession({ key: KEY, storage: () => box }), stop = s.attach(win(), null), bd = storageInterfaces(() => box, KEY);
  const id = s.addInterface({ type: "bus", from: "b1", to: "b2" }), set = bd.read();
  bd.write({ ...set, interfaces: [{ ...set.interfaces[0], name: "Bus", description: "Data", signals: [{ id: "S1", name: "d", direction: "reverse", width: 8 }] }] });
  s.commitInterface(id, { type: "spi" });
  const now = bd.read().interfaces[0];
  eq([now.type, now.name, now.signals.length], ["spi", "Bus", 1]);
  const md = toMarkdown(s.doc);
  assert(md.includes("- Name: Bus") && md.includes("| d | b2 to b1 | 8 |"), md);
  stop();
});

Deno.test("critic 10: an id taken back by Undo is not given out again, so an arrow linked to it never points at another interface", () => {
  const box = memory(), s = createSession({ key: KEY, storage: () => box }), stop = s.attach(win(), null);
  s.addInterface({ type: "a" }); eq(s.addInterface({ type: "b" }), "I2");
  s.undo(); eq(ids(s.doc), ["I1"]); eq(s.addInterface({ type: "c" }), "I3");
  s.undo(); s.undo(); s.redo(); eq(s.addInterface({ type: "d" }), "I4", "after Redo too");
  stop();
});
