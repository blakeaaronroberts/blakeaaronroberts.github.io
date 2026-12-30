// BDHOT1 step 4: the Selection pane edits the linked interface (name, description, signals) in the set Interface Definition reads.
import * as D from "../src/doc.js";
import { createConfig } from "../src/config.js";
import { memoryInterfaces, storageInterfaces } from "../src/links.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { addInterface, newInterfaceSet, problems, readInterfaces } from "../../shared/src/design/index.js";
import { page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const sel = (e) => ({ block: [], edge: [e] });

/** Two arrows between two named blocks. */
function two() {
  let { doc, id: a } = D.addBlock(D.newDoc("t"), "box", [0, 0]);
  let b; ({ doc, id: b } = D.addBlock(doc, "box", [200, 0]));
  doc = D.setBlockField(D.setBlockField(doc, a, "name", "A"), b, "name", "B");
  const r = D.addEdge(doc, { block: a, port: "@e1" }, { block: b, port: "@w1" }), r2 = D.addEdge(r.doc, { block: a, port: "@e2" }, { block: b, port: "@w2" });
  return { doc: r2.doc, a, b, e: r.id, e2: r2.id };
}
const linkedSet = (d) => addInterface(newInterfaceSet(), { type: "bus", from: d.a, to: d.b }).set;

/** The real editor on the page stand-in, one arrow linked to I1 and selected. */
function open(store, { link = true } = {}) {
  const d = two(), p = page(), ed = createEditor(p.root, createConfig(undefined, { interfaces: store }), { actions: false, className: "bd", storage: undefined });
  ed.load("block-diagram", D.serialize(link ? D.setEdgeInterface(d.doc, d.e, "I1") : d.doc));
  ed.select(sel(d.e));
  const change = (field, value) => { const t = { dataset: { field }, value }; p.pane().fire("change", { target: t }); return t; };
  const press = (action, data = {}) => { const el = { dataset: { action, ...data }, closest: (q) => (q === "[data-action]" ? el : null) }; p.pane().fire("click", { target: el }); };
  return { ...d, p, ed, change, press, status: () => p.root.querySelector(".fe-status").textContent, html: () => createConfig(undefined, { interfaces: store }).pane(ed.doc, sel(d.e)).html, row: () => store.read().interfaces.find((i) => i.id === "I1") };
}

Deno.test("the pane shows name, description and signals of the linked interface, and only of a linked one", () => {
  const d = two(), store = memoryInterfaces(linkedSet(d)), c = createConfig(undefined, { interfaces: store });
  assert(!c.pane(d.doc, sel(d.e)).html.includes("if:"), "unlinked: no fields");
  const p = c.pane(D.setEdgeInterface(d.doc, d.e, "I1"), sel(d.e));
  for (const f of ["if:I1:name", "if:I1:description"]) assert(p.html.includes(`data-field="${f}"`), f);
  assert(p.html.includes('data-action="add-signal"'));
  assert(!createConfig().pane(D.setEdgeInterface(d.doc, d.e, "I1"), sel(d.e)).html.includes("if:"), "embedded alone: no fields");
});

Deno.test("name, description and signals are saved to the set; Undo and Redo are one step each", () => {
  const store = memoryInterfaces(linkedSet(two())), t = open(store);
  t.change("if:I1:name", "Memory bus"); t.change("if:I1:description", "Address and data.");
  t.press("add-signal", { interface: "I1" });
  t.change("if:I1:S1:name", "addr"); t.change("if:I1:S1:width", "16"); t.change("if:I1:S1:direction", "reverse");
  eq(t.row().signals, [{ id: "S1", name: "addr", direction: "reverse", width: 16 }]);
  eq([t.row().name, t.row().description], ["Memory bus", "Address and data."]);
  eq(problems(store.read()), []);
  eq(readInterfaces(store.read()).interfaces[0].signals, t.row().signals, "other tools read them");
  t.ed.undo(); eq(t.row().signals[0].direction, "forward");
  t.ed.undo(); eq(t.row().signals[0].width, 1);
  t.ed.undo(); t.ed.undo(); eq(t.row().signals ?? [], []);
  t.ed.undo(); t.ed.undo(); eq(t.row().name ?? "", "");
  assert(!t.ed.canUndo, "six edits, six steps");
  for (let i = 0; i < 6; i++) t.ed.redo();
  eq(t.row().signals, [{ id: "S1", name: "addr", direction: "reverse", width: 16 }]); eq(t.row().name, "Memory bus");
  t.press("remove-signal", { interface: "I1", signal: "S1" }); eq(t.row().signals, []);
  t.press("add-signal", { interface: "I1" }); eq(t.row().signals[0].id, "S2", "an id is not given out again");
  t.ed.undo(); t.ed.undo(); eq(t.row().signals[0].name, "addr");
});

Deno.test("Undo of an interface edit leaves later work in Interface Definition alone", () => {
  const store = memoryInterfaces(linkedSet(two())), t = open(store);
  t.change("if:I1:name", "Bus");
  store.write({ ...store.read(), interfaces: store.read().interfaces.map((i) => ({ ...i, type: "later" })) });
  t.ed.undo(); eq([t.row().name ?? "", t.row().type], ["", "later"]);
});

Deno.test("a bad width, direction or a repeated name is refused, said, and the field goes back", () => {
  const store = memoryInterfaces(linkedSet(two())), t = open(store);
  t.press("add-signal", { interface: "I1" }); t.change("if:I1:S1:name", "clk"); t.press("add-signal", { interface: "I1" });
  const before = JSON.stringify(store.read()), text = D.serialize(t.ed.doc);
  for (const w of ["0", "-3", "1.5", "1e9", "", "8;", "[7:0]", "WIDTH"]) { const el = t.change("if:I1:S1:width", w); eq(el.value, "1", `width "${w}"`); }
  assert(/whole number/i.test(t.status()), t.status());
  eq(t.change("if:I1:S2:name", " clk ").value, "", "repeated name");
  t.change("if:I1:S1:direction", "sideways");
  eq(JSON.stringify(store.read()), before); eq(D.serialize(t.ed.doc), text);
  t.change("if:I1:S1:width", " 8 "); eq(t.row().signals[0].width, 8, "spaces trimmed");
});

Deno.test("problems() finds bad signals; a set without the new fields still opens", () => {
  const set = linkedSet(two()), with_ = (signals) => ({ ...set, interfaces: [{ ...set.interfaces[0], signals }] });
  eq(problems(set), []);
  const ok = { id: "S1", name: "a", direction: "forward", width: 1 };
  eq(problems(with_([ok])), []);
  for (const bad of ["x", [{ ...ok, id: "" }], [ok, ok], [{ ...ok, direction: "in" }], [{ ...ok, width: -3 }], [{ ...ok, width: null }], [null]]) assert(problems(with_(bad)).length, JSON.stringify(bad));
  eq(readInterfaces(set).interfaces[0].signals, []);
});

Deno.test("with nothing saved yet the first interface can be made here; an unreadable save is not written over", () => {
  const box = new Map(), storage = () => ({ getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) });
  const store = storageInterfaces(storage), t = open(store, { link: false });
  assert(t.html().includes('data-action="open-interface"') && !t.html().includes("bd-warn"), "offered, not nagged");
  t.press("open-interface", { edge: t.e });
  eq(t.ed.doc.edges[0].interfaceId, "I1"); eq(store.read().interfaces.length, 1);
  t.ed.undo(); eq(t.ed.doc.edges[0].interfaceId, undefined); eq(store.read().interfaces.length, 0, "Undo takes the stub back");
  t.ed.redo(); eq(t.row().id, "I1", "Redo brings it back");
  const key = [...box.keys()].find((k) => k.endsWith("interfaces")); box.set(key, '{"format":"design-interfaces/9"}');
  const p = createConfig(undefined, { interfaces: store }).pane(t.ed.doc, sel(t.e));
  assert(p.html.includes('data-field="interfaceId"') && !p.html.includes("open-interface"), "unreadable: plain id field");
  t.change("if:I1:name", "x"); eq(box.get(key), '{"format":"design-interfaces/9"}');
});

Deno.test("nothing saved yet: old arrow props of the other arrows move over with the first interface", () => {
  const d = two(), store = memoryInterfaces(), c = createConfig(undefined, { interfaces: store });
  const r = c.onAction(D.setEdgeProps(d.doc, d.e2, { rate: "1 Mbps" }), "open-interface", { edge: d.e }, sel(d.e));
  eq(r.doc.edges.map((e) => e.interfaceId), ["I1", "I2"]); eq(store.read().interfaces[1].properties[0].name, "rate");
});

Deno.test("critic 3: a refused save links nothing, changes nothing and says so", () => {
  const set = linkedSet(two()), store = { ...memoryInterfaces(set), read: () => set, write: () => false }, t = open(store), text = D.serialize(t.ed.doc);
  t.change("interfaceLink", "__new"); eq(D.serialize(t.ed.doc), text); assert(/not keep/i.test(t.status()), t.status());
  const el = t.change("if:I1:name", "x"); eq(el.value, ""); assert(!t.ed.canUndo, "no Undo step for nothing");
});

Deno.test("critic 4: one new interface makes one, not one for every unlinked arrow", () => {
  const d = two(), store = memoryInterfaces(newInterfaceSet()), c = createConfig(undefined, { interfaces: store });
  c.onAction(d.doc, "open-interface", { edge: d.e }, sel(d.e)); eq(store.read().interfaces.length, 1);
});

Deno.test("critic 5: New interface on a linked arrow makes a new one", () => {
  const store = memoryInterfaces(linkedSet(two())), t = open(store);
  t.change("interfaceLink", "__new"); eq(t.ed.doc.edges[0].interfaceId, "I2"); eq(store.read().interfaces.length, 2);
});

Deno.test("critic 7: a pasted arrow drops its link while the first still holds it; after a cut it keeps it", () => {
  const d = two(), c = createConfig(undefined, { interfaces: memoryInterfaces(linkedSet(d)) }), doc = D.setEdgeInterface(d.doc, d.e, "I1");
  const clip = c.copy(doc, { block: [d.a, d.b], edge: [] });
  eq(c.paste(doc, clip, { offset: [20, 20] }).doc.edges.map((e) => e.interfaceId ?? null), ["I1", null, null, null]);
  const cut = c.kinds.block.remove(doc, [d.a, d.b]);
  eq(c.paste(cut, clip, { offset: [20, 20] }).doc.edges.map((e) => e.interfaceId ?? null), ["I1", null]);
});

Deno.test("a field names its interface, so a late change does not land on the new selection; a deleted one is left alone", () => {
  const d = two(), store = memoryInterfaces(linkedSet(d)), t = open(store);
  t.ed.select(sel(t.e2)); t.change("if:I1:name", "Late"); eq(t.row().name, "Late");
  t.ed.select({ block: [t.a], edge: [] }); t.change("if:I1:description", "Later"); eq(t.row().description, "Later");
  store.write(newInterfaceSet()); t.change("if:I1:name", "Gone"); eq(store.read().interfaces, []); assert(/I1/.test(t.status()), t.status());
});

Deno.test("text from the set is escaped; the pane key does not hold typed text", () => {
  const d = two(), set = linkedSet(d), bad = '"><img src=x onerror=alert(1)>';
  const with_ = (name) => ({ ...set, interfaces: [{ ...set.interfaces[0], name, description: name, signals: [{ id: "S1", name, direction: "forward", width: 1 }] }] });
  const show = (name) => createConfig(undefined, { interfaces: memoryInterfaces(with_(name)) }).pane(D.setBlockField(D.setEdgeInterface(d.doc, d.e, "I1"), d.a, "name", bad), sel(d.e));
  assert(!show(bad).html.includes("<img"), "escaped"); eq(show("a").key, show("b").key);
});

Deno.test("a pane button that the edit redraws away gives focus to the canvas, so Ctrl+Z still reaches the editor", () => {
  const t = open(memoryInterfaces(linkedSet(two()))), svg = t.p.svg();
  let focused = 0; svg.focus = () => { focused++; };
  const el = { dataset: { action: "add-signal", interface: "I1" }, isConnected: false, closest: (q) => (q === "[data-action]" ? el : null) };
  t.p.pane().fire("click", { target: el });
  eq(focused, 1);
});

Deno.test("an open arrow (one free end): interface pane, Undo and paste work, and directions use the free end's name", () => {
  let { doc, id: a } = D.addBlock(D.newDoc("t"), "box", [0, 0]);
  doc = D.setBlockField(doc, a, "name", "A");
  const r = D.addEdge(doc, { block: a, port: "@e1" }, { at: [400, 0], name: "Clock <in>" }), s = sel(r.id), store = memoryInterfaces(), p = page();
  const c = createConfig(undefined, { interfaces: store }), ed = createEditor(p.root, c, { actions: false, className: "bd", storage: undefined });
  ed.load("block-diagram", D.serialize(r.doc)); ed.select(s);
  const made = c.onAction(ed.doc, "open-interface", { edge: r.id }, s); ed.commit(made.doc);
  p.pane().fire("change", { target: { dataset: { field: "if:I1:name" }, value: "Clk" } });
  const add = { dataset: { action: "add-signal", interface: "I1" }, closest: (q) => (q === "[data-action]" ? add : null) };
  p.pane().fire("click", { target: add });
  const html = c.pane(ed.doc, s).html;
  assert(html.includes('data-field="freeName"') && html.includes('data-field="if:I1:name"'), "both sets of fields");
  assert(html.includes("Clock &lt;in&gt;") && !html.includes("<in>"), html);
  eq([store.read().interfaces[0].to, store.read().interfaces[0].signals.length], ["outside", 1]);
  const twice = c.paste(ed.doc, c.copy(ed.doc, { block: [a], edge: [] }), { offset: [40, 40] });
  eq(twice.doc.edges.map((e) => e.interfaceId ?? null), ["I1", null]);
  ed.undo(); ed.undo(); eq(store.read().interfaces[0].name ?? "", ""); ed.undo(); eq(store.read().interfaces, []); eq(D.serialize(ed.doc), D.serialize(D.parse(D.serialize(r.doc))));
});

/** The real editor with one open arrow, its interface created from the pane; `tag` is the tag of its block, "Host". */
function openArrow({ tag = "", name = "Battery", create = true, store = memoryInterfaces(newInterfaceSet()) } = {}) {
  let { doc, id: a } = D.addBlock(D.newDoc("t"), "box", [0, 0]);
  doc = D.setBlockField(D.setBlockField(doc, a, "name", "Host"), a, "tag", tag);
  const r = D.addEdge(doc, { block: a, port: "@e1" }, { at: [400, 0], name }), p = page(), c = createConfig(undefined, { interfaces: store });
  const ed = createEditor(p.root, c, { actions: false, className: "bd", storage: undefined });
  ed.load("block-diagram", D.serialize(r.doc)); ed.select(sel(r.id));
  const change = (field, value) => { const t = { dataset: { field }, value }; p.pane().fire("change", { target: t }); return t; };
  const press = (action, data = {}) => { const el = { dataset: { action, ...data }, closest: (q) => (q === "[data-action]" ? el : null) }; p.pane().fire("click", { target: el }); };
  const t = { a, e: r.id, ed, change, press, store, html: () => c.pane(ed.doc, sel(r.id)).html, status: () => p.root.querySelector(".fe-status").textContent, row: () => store.read().interfaces[0], ends: () => { const i = store.read().interfaces[0]; return [i.from, i.fromLabel, i.to, i.toLabel, i.type]; } };
  if (create) press("open-interface", { edge: r.id });
  return t;
}

Deno.test("an open arrow at an outside block: flagged while unlinked, and Create and New make an interface with the system", () => {
  const t = openArrow({ tag: "outside", create: false });
  assert(t.html().includes("bd-warn"), "flagged"); assert(t.html().includes("Free end (inside the system)"), "its free end is the system");
  t.press("open-interface", { edge: t.e });
  eq(t.ed.doc.edges[0].interfaceId, "I1"); eq(t.ends(), ["outside", "Host", "system", undefined, "Battery"]);
  assert(!t.html().includes("bd-warn"), "linked"); t.press("add-signal", { interface: "I1" }); assert(t.html().includes("Host to system"), t.html());
  t.change("interfaceLink", "__new"); eq(t.ed.doc.edges[0].interfaceId, "I2");
  assert(openArrow({ create: false }).html().includes("Free end (outside the system)"), "at a block inside, as before");
});

Deno.test("an arrow between two outside blocks: Create and New say why there is no interface", () => {
  const d = two(), store = memoryInterfaces(newInterfaceSet()), c = createConfig(undefined, { interfaces: store });
  const doc = [d.a, d.b].reduce((x, id) => D.setBlockField(x, id, "tag", "outside"), d.doc);
  for (const r of [c.onAction(doc, "open-interface", { edge: d.e }, sel(d.e)), c.onField(doc, "interfaceLink", "__new", sel(d.e))]) assert(r.error && /outside the system/.test(r.message), JSON.stringify(r));
  eq(store.read().interfaces, []);
});

Deno.test("renaming the free end renames it in the linked interface and its signal directions; one Undo step", () => {
  const t = openArrow(); t.press("add-signal", { interface: "I1" });
  t.change("freeName", "USB");
  eq(t.ends(), [t.a, undefined, "outside", "USB", "USB"]); assert(t.html().includes("Host to USB") && !t.html().includes("Battery"), t.html());
  t.ed.undo(); eq(t.ed.doc.edges[0].to.name, "Battery"); eq(t.ends().slice(3), ["Battery", "Battery"]);
  t.ed.redo(); eq(t.ed.doc.edges[0].to.name, "USB"); eq(t.ends().slice(3), ["USB", "USB"]);
  t.change("freeName", ""); eq(t.ends().slice(3), ["", ""]); t.change("freeName", "HDMI"); eq(t.ends().slice(3), ["HDMI", "HDMI"], "cleared, then named");
});

Deno.test("the rename keeps a type or an outside name set in Interface Definition, and an interface another arrow still names", () => {
  const set = (t, patch) => t.store.write({ ...t.store.read(), interfaces: t.store.read().interfaces.map((i) => ({ ...i, ...patch })) });
  const typed = openArrow(); set(typed, { type: "power" }); typed.change("freeName", "USB"); eq(typed.ends().slice(3), ["USB", "power"]);
  const named = openArrow(); set(named, { toLabel: "Pack" }); named.change("freeName", "USB"); eq(named.ends()[3], "Pack");
  const labelled = openArrow({ create: false }); labelled.change("label", "Battery"); labelled.press("open-interface", { edge: labelled.e }); labelled.change("freeName", "USB"); eq(labelled.ends().slice(3), ["USB", "Battery"], "the type came from the label");
  const shared = openArrow(), r = D.addEdge(shared.ed.doc, { block: shared.a, port: "@e2" }, { at: [400, 60], name: "Battery" });
  shared.ed.commit(D.setEdgeInterface(r.doc, r.id, "I1")); shared.ed.select(sel(shared.e)); shared.change("freeName", "USB"); eq(shared.ends().slice(3), ["Battery", "Battery"]);
});

Deno.test("renaming an outside block renames it in the interfaces of its arrows", () => {
  const t = openArrow({ tag: "outside" });
  t.ed.select({ block: [t.a], edge: [] }); t.change("name", "Laptop"); eq(t.ends(), ["outside", "Laptop", "system", undefined, "Battery"]);
  t.ed.undo(); eq(t.ends()[1], "Host");
});

Deno.test("a rename the browser cannot keep in the interface changes nothing and says so", () => {
  const box = memoryInterfaces(newInterfaceSet()); let full = false;
  const t = openArrow({ store: { ...box, write: (s) => !full && box.write(s) } });
  full = true; t.change("freeName", "USB"); eq(t.ed.doc.edges[0].to.name, "Battery"); assert(/not keep/i.test(t.status()), t.status());
});
