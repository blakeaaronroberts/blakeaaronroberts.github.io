// F22.2: hierarchy. Open a module instance to edit its body, fold it back into `modules`, keep every instance's pins
// equal to its module's ports, and never let a module contain itself. Fixture: circuit-model's SystemVerilog demo
// (examples/sv_demo.json at the pinned tag): demo > adder > full_adder > half_adder, and load_register.

import * as D from "../src/doc.js";
import { canPlace, closeModule, instanceOf, instanceParams, moduleTex, openModule, syncInstances, usesOf } from "../src/hierarchy.js";
import { resolveLogic } from "../src/simlevels.js";
import { checkCircuit } from "../../shared/test/model/formats.mjs";
import { assert, assertEquals, assertThrows, pack } from "./helpers.js";

const demoText = await Deno.readTextFile(new URL("../../shared/test/model/sv_demo.json", import.meta.url));
const schema = JSON.parse(await Deno.readTextFile(new URL("../../shared/test/model/circuit.schema.json", import.meta.url)));
const problems = (doc) => { const r = checkCircuit(schema, JSON.parse(D.serialize(doc, pack))); return Array.isArray(r) ? r : r?.errors ?? []; };
const demo = () => D.parse(demoText).doc;
// A module body with its keys sorted and each net's members sorted: a net is a set, its order means nothing.
const sorted = (body) => JSON.parse(JSON.stringify({ ...body, nets: Object.fromEntries(Object.entries(body.nets ?? {}).map(([k, v]) => [k, [...v].sort()])) },
  (_, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x)));
const pinsOf = (el) => Object.values(el.params.pins).flat();

Deno.test("opening an instance gives its module's body as a document that keeps the file's modules", () => {
  const top = demo();
  const add = top.elements.find((e) => e.id === "add");
  assertEquals(instanceOf(add), "adder");
  const inside = openModule(top, "adder");
  assertEquals(inside.id, "adder");
  assertEquals(inside.elements.map((e) => e.id), top.modules.adder.elements.map((e) => e.id));
  assertEquals(inside.ports.map((p) => p.id), top.modules.adder.ports.map((p) => p.id));
  assertEquals(inside.modules, top.modules);
  assertThrows(() => openModule(top, "nothing"), /no module nothing/);
});

Deno.test("folding an unedited module back writes the same body (same fields and values) and the file still validates", () => {
  const top = demo();
  for (const name of Object.keys(top.modules)) {
    const { doc, synced } = closeModule(top, openModule(top, name), name, pack);
    assertEquals(sorted(doc.modules[name]), sorted(top.modules[name]), name);
    assertEquals(synced, []);
    assertEquals(doc.groups, undefined, `${name}: no editor data appears`);
  }
});

Deno.test("an element added inside a module is saved in that module, and the file passes the pinned validator", () => {
  const top = demo();
  const ha = openModule(top, "half_adder");
  const { doc: edited } = D.addElement(ha, pack, "not_gate", [40, -30]);
  const { doc } = closeModule(top, edited, "half_adder", pack);
  assertEquals(doc.modules.half_adder.elements.length, top.modules.half_adder.elements.length + 1);
  assertEquals(doc.modules.full_adder, top.modules.full_adder);
  assertEquals(problems(doc), []);
  assertEquals(JSON.parse(D.serialize(doc, pack)).schema, "circuit/0.4");
});

Deno.test("a port added inside a module becomes a pin on every instance of it, at every level", () => {
  const top = demo();
  const ha = openModule(top, "half_adder");
  const { doc: edited } = D.addPort(ha, pack, [-20, -40], "in");
  const added = edited.ports.at(-1).id;
  const { doc, synced } = closeModule(top, edited, "half_adder", pack);
  assertEquals(synced.map((s) => [s.inside, s.id, s.added, s.removed]), [["full_adder", "h1", [added], []], ["full_adder", "h2", [added], []]]);
  for (const el of doc.modules.full_adder.elements.filter((e) => instanceOf(e) === "half_adder")) {
    assertEquals(el.params.pins.left.at(-1), added);
    assertEquals(new Set(pinsOf(el)), new Set(doc.modules.half_adder.ports.map((p) => p.id)));
  }
  assertEquals(problems(doc), []);
});

Deno.test("a port removed inside a module leaves its instances' wires with a free end where the pin was", () => {
  let top = demo();
  const inside = openModule(top, "adder");   // the top level's own instance `add` follows
  const gone = inside.ports.find((p) => p.dir === "in").id;
  const edited = D.deleteSelection(inside, pack, { elements: [], wires: [], ports: [gone], labels: [] });
  const where = D.endpoint(top, pack, `add.${gone}`).at;
  const { doc, synced } = closeModule(top, edited, "adder", pack);
  assertEquals(synced.map((s) => [s.inside, s.id, s.removed]), [[null, "add", [gone]]]);
  const add = doc.elements.find((e) => e.id === "add");
  assert(!pinsOf(add).includes(gone));
  const freed = doc.wires.filter((w) => [w.from, w.to].some((e) => D.isPoint(e) && e[0] === where[0] && e[1] === where[1]));
  assertEquals(freed.length, 1, "the wire that was on the pin now ends where it was");
  assert(!doc.wires.some((w) => w.from === `add.${gone}` || w.to === `add.${gone}`));
  assertEquals(problems(doc), []);
});

Deno.test("nested: an edit two levels down reaches the top when each level folds in turn", () => {
  const top = demo();
  const adder = openModule(top, "adder");
  const fa = openModule(adder, "full_adder");
  const { doc: edited } = D.addElement(fa, pack, "not_gate", [40, -40]);
  const back1 = closeModule(adder, edited, "full_adder", pack).doc;
  const back2 = closeModule(top, back1, "adder", pack).doc;
  assertEquals(back2.modules.full_adder.elements.length, top.modules.full_adder.elements.length + 1);
  for (const name of ["s1", "c1", "c2"]) assertEquals(back2.modules.full_adder.nets[name], top.modules.full_adder.nets[name], `the edited module keeps net ${name}`);
  assertEquals(sorted(back2.modules.adder), sorted(top.modules.adder));
  assertEquals(problems(back2), []);
});

Deno.test("editor data made inside a module is kept for it, and comes back when it is opened again", () => {
  const top = demo();
  const inside = { ...openModule(top, "half_adder"), groups: { net_labels: { w1: "x" } } };
  const { doc } = closeModule(top, inside, "half_adder", pack);
  assertEquals(doc.groups.module_data, { half_adder: { net_labels: { w1: "x" } } });
  assertEquals(doc.modules.half_adder.groups, top.modules.half_adder.groups, "a module entry never holds editor data");
  assertEquals(openModule(doc, "half_adder").groups.net_labels, { w1: "x" });
  const saved = D.parse(D.serialize(doc, pack)).doc;
  assertEquals(saved.groups.module_data, doc.groups.module_data);
  assertEquals(problems(doc), []);
});

Deno.test("a module may not contain itself, directly or through another module", () => {
  const { modules } = demo();
  assertEquals([...usesOf(modules, "adder")].sort(), ["full_adder", "half_adder"]);
  assert(canPlace(modules, "adder", null));
  assert(canPlace(modules, "half_adder", "full_adder"));
  assert(canPlace(modules, "load_register", "adder"));
  assert(!canPlace(modules, "adder", "adder"));
  assert(!canPlace(modules, "full_adder", "half_adder"));
  assert(!canPlace(modules, "adder", "half_adder"));
  assert(!canPlace(modules, "missing", null));
});

Deno.test("a new instance has the module's inputs on the left and outputs on the right, and the file stays valid", () => {
  const top = demo();
  const params = instanceParams("half_adder", top.modules.half_adder);
  assertEquals(params.module, "half_adder");
  assertEquals(params.label, moduleTex("half_adder"));
  assertEquals(params.label, "$\\texttt{half\\_adder}$");
  assertEquals(params.pins, { left: ["a", "b"], right: ["s", "c"] });
  const r = D.addElement(top, pack, "block", [0, 20], 0, params);
  assertEquals(syncInstances(r.doc, pack).synced, [], "a new instance already matches its module");
  assertEquals(problems(r.doc), []);
  assertEquals(resolveLogic(r.doc, pack).elements.length, r.doc.elements.length, "levels still calculate with the new instance");
});

Deno.test("SCHFIX: a port tapped onto a wire stays in its module's net when a block inside gets a new pin", () => {
  const point = (at) => ({ kind: "point", at });
  let top = D.newDoc();
  top.schema = "circuit/0.4";
  const a = { elements: [], ports: [{ id: "x", dir: "in", at: [0, 0] }, { id: "y", dir: "out", at: [8, 0] }], nets: {}, wires: [], junctions: [], labels: [] };
  top.modules = { A: a, B: { elements: [], ports: [], nets: {}, wires: [], junctions: [], labels: [] } };
  let b = openModule(top, "B");
  b = D.addElement(b, pack, "block", [0, 0], 0, instanceParams("A", a)).doc;
  const wire = D.addWire(b, pack, { kind: "pin", ref: "blk1.y" }, point([40, 0]));
  const y = D.endpoint(wire.doc, pack, "blk1.y").at[1];
  b = D.addPort(wire.doc, pack, [30, y], "out", wire.id);
  const port = b.id;
  // A second wire soldered across the first, with a port of its own: also on the net.
  const across = D.addWire(b.doc, pack, point([20, -20]), point([20, 20]));
  const end = D.addPort(across.doc, pack, [20, -20], "in");
  top = closeModule(top, D.connectWiresAt(end.doc, pack, [20, y], [wire.id, across.id]), "B", pack).doc;
  const nets = (body) => Object.values(body.nets).map((r) => [...r].sort());
  assertEquals(nets(top.modules.B), [["blk1.y", port, end.id].sort()]);
  for (const [dir, at] of [["in", [0, 8]], ["out", [8, 8]]]) {   // a new pin on y's side moves y, and its wire with it
    const edited = D.addPort(openModule(top, "A"), pack, at, dir).doc;
    const { doc, synced } = closeModule(top, edited, "A", pack);
    assertEquals(synced.length, 1);
    assertEquals(nets(doc.modules.B), nets(top.modules.B), dir);
    assertEquals(Object.values(D.deriveNets(openModule(doc, "B"), pack)).map((r) => [...r].sort()), nets(top.modules.B), `${dir}: opened again`);
    assertEquals(doc.modules.B.groups, undefined, "a module entry never holds editor data");
  }
});
