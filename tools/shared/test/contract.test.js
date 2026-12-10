// W2: the shared contract test (interface 1, tools/shared/src/tool.js). Every module is checked the same way, with no DOM:
// its meta is complete; a format it does not declare is refused; each format it both reads and writes loads back to the same
// state; each cannot-show code it declares comes with a message, and it returns no code it does not declare. The change gate
// that keeps a load from echoing is checked here once; each mount uses it (seen in the browser: see the W2 Status cell).
// Run: quarto run tools/shared/test/run.js

import { CANNOT_SHOW, FORMATS, INTERFACE, cannotShow, changeEvent, changes, emitter, metaProblems, shown } from "../src/tool.js";
import { functionFile } from "../src/logic/export.js";
import { fromExpression, parse, toCircuit } from "../src/logic/model/logic/index.mjs";
import * as truthTable from "../../logic/truth-table/src/index.js";
import * as kmap from "../../logic/kmap/src/index.js";
import * as solver from "../../logic/solver/src/index.js";
import * as analyze from "../../logic/analyze/src/index.js";
import * as schematic from "../../schematic-editor/src/index.js";
import * as timing from "../../timing/src/index.js";
import * as figureEditor from "../../figure-editor/src/index.js";
import * as numberSystems from "../../logic/number-systems/src/index.js";
import { TOOLS } from "../src/tools.js";
import * as editorCore from "./editor-config.js";   // EC1.7: the shared editor core's test adapter

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const assertEquals = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const assertThrows = (fn, re, m = "") => { try { fn(); } catch (e) { assert(re.test(e.message), `${m} threw "${e.message}", expected ${re}`); return; } throw new Error(`${m} did not throw`); };

const here = new URL(".", import.meta.url);
const schema = JSON.parse(await Deno.readTextFile(new URL("../src/logic/model/schema/function.schema.json", here)));
const example = (name) => Deno.readTextFileSync(new URL(`../src/logic/model/examples/${name}.json`, here));
const ctx = { schema };

// ---- fixtures ----
const fn = (text, name, variables) => fromExpression(text, { id: name, output: name, variables });
const ABC = ["A", "B", "C"];
const majority = functionFile(fn("AB + AC + BC", "M", ABC));
const halfAdder = JSON.stringify([fn("A ^ B", "S", ["A", "B"]), fn("AB", "C", ["A", "B"])]);
const withDontCares = JSON.stringify({ schema: "function/0.1", id: "G", output: "G", variables: ["A", "B"], table: "1-01" });
const fiveInputs = functionFile(fn("AB + CDE", "F", ["A", "B", "C", "D", "E"]));
const nineInputs = JSON.stringify({ schema: "function/0.1", id: "W", output: "W", variables: [..."ABCDEFGHI"], table: "0".repeat(512) });
const nineInputCircuit = JSON.stringify(toCircuit(parse("A + B + C + D + E + F + G + H + I"), { id: "wide", output: "Y" }));

/** What each module is given: texts it must show, texts per cannot-show code, and texts for its round trips. */
const MODULES = [
  { mod: truthTable, shows: [["function", majority], ["function", halfAdder], ["function", withDontCares]], cannot: { "too-many-inputs": ["function", nineInputs] },
    trips: [majority, halfAdder, withDontCares] },
  { mod: kmap, shows: [["function", majority], ["function", withDontCares]], cannot: { "too-many-inputs": ["function", fiveInputs] },
    trips: [majority, halfAdder, withDontCares, fiveInputs] },
  { mod: solver, shows: [["function", majority], ["function", halfAdder]], cannot: { "too-many-inputs": ["function", nineInputs] }, trips: [] },
  { mod: analyze, shows: [["circuit", example("full_adder_gates")], ["circuit", example("comparator_2bit")]],
    cannot: { "sequential": ["circuit", example("d_flipflop")], "not-combinational": ["circuit", example("nand_sr_latch")], "not-a-state-machine": ["circuit", example("full_adder_gates"), { machineOnly: true }], "too-many-inputs": ["circuit", nineInputCircuit] }, trips: [] },
];
const coreDoc = JSON.stringify({ boxes: [{ id: 1, name: "A", x: 0, y: 10 }], notes: [], next: 2 });
MODULES.push({ mod: editorCore, shows: [["block-diagram", coreDoc]], cannot: {}, trips: [coreDoc] });
const ALL = [truthTable, kmap, solver, analyze, schematic, timing, figureEditor, numberSystems];

Deno.test("every module's meta is complete, and its id is the one the Tools menu uses", () => {
  const ids = TOOLS.map((t) => t.id);
  for (const m of ALL) {
    assertEquals(metaProblems(m.meta), [], `${m.meta?.id}:`);
    assert(ids.includes(m.meta.id), `${m.meta.id} is in tools.js`);
    assert(typeof m.mount === "function", `${m.meta.id} exports mount`);
  }
  assertEquals(new Set(ALL.map((m) => m.meta.id)).size, ALL.length, "ids are unique");
});

Deno.test("the editor core's adapter has a complete meta and mounts", () => {
  assertEquals(metaProblems(editorCore.meta), [], "editor-core-test:");
  assert(typeof editorCore.mount === "function");
});

Deno.test("a format a module does not declare is refused, for load and for save", () => {
  for (const { mod } of MODULES) {
    for (const f of FORMATS.filter((f) => !mod.meta.reads.includes(f))) assertThrows(() => mod.formats.read(f, "{}", ctx), /does not load/, `${mod.meta.id} load ${f}:`);
    for (const f of FORMATS.filter((f) => !mod.meta.writes.includes(f))) assertThrows(() => mod.formats.write(f, null, ctx), /does not save/, `${mod.meta.id} save ${f}:`);
  }
});

Deno.test("each module shows what it is given, and text it cannot read throws with the reason", () => {
  for (const { mod, shows } of MODULES) {
    for (const [format, text] of shows) assertEquals(mod.formats.read(format, text, ctx).result, shown(), `${mod.meta.id}:`);
    const format = mod.meta.reads[0];
    assertThrows(() => mod.formats.read(format, "not json", ctx), /./, `${mod.meta.id} reading "not json":`);
  }
});

Deno.test("each cannot-show code a module declares comes with a message, and no other code is returned", () => {
  for (const { mod, shows, cannot } of MODULES) {
    assertEquals(Object.keys(cannot).sort(), [...mod.meta.cannotShow].sort(), `${mod.meta.id} has a fixture for each code it declares:`);
    for (const [code, [format, text, opts]] of Object.entries(cannot)) {
      const r = mod.formats.read(format, text, { ...ctx, ...opts }).result;
      assertEquals([r.shown, r.code], [false, code], `${mod.meta.id} ${code}:`);
      assert(typeof r.message === "string" && r.message.length > 10, `${mod.meta.id} ${code} has a message (${r.message})`);
    }
    for (const [format, text] of shows) assert(mod.formats.read(format, text, ctx).result.shown, `${mod.meta.id}`);
  }
});

Deno.test("the analyzer names the nets and the reason when a circuit is not combinational", () => {
  const r = analyze.formats.read("circuit", example("nand_sr_latch")).result;
  assert(/^Not combinational: /.test(r.message), r.message);
  assert(r.detail.nets.length > 0 && r.detail.reasons.length > 0, JSON.stringify(r.detail));
  const ff = analyze.formats.read("circuit", example("d_flipflop")).result;
  assertEquals([ff.code, ff.detail.reasons[0].kind], ["sequential", "sequential"]);
});

Deno.test("the analyzer writes a state machine as an fsm file, shows one when machineOnly, and refuses what is not one", () => {
  const ff = analyze.formats.read("circuit", example("d_flipflop"), { machineOnly: true });
  assertEquals(ff.result, shown());
  const file = JSON.parse(analyze.formats.write("fsm", ff.state));
  assertEquals(file.schema, "fsm/0.1");
  assertThrows(() => analyze.formats.write("fsm", analyze.formats.read("circuit", example("full_adder_gates")).state), /no state machine/);
  const plain = analyze.formats.read("circuit", example("d_flipflop")).result;   // without machineOnly it is the same refusal as before
  assertEquals(plain.code, "sequential");
});

Deno.test("each format a module both reads and writes loads back to the same state", () => {
  for (const { mod, trips } of MODULES) {
    const both = mod.meta.reads.filter((f) => mod.meta.writes.includes(f));
    assert(both.length === 0 || trips.length > 0, `${mod.meta.id} has round-trip fixtures`);
    for (const f of both) {
      for (const text of trips) {
        const first = mod.formats.read(f, text, ctx).state;
        const written = mod.formats.write(f, first, ctx);
        const again = mod.formats.read(f, written, ctx).state;
        assertEquals(again, first, `${mod.meta.id} ${f}:`);
        assertEquals(mod.formats.write(f, again, ctx), written, `${mod.meta.id} ${f} writes the same text again:`);
      }
    }
  }
});

Deno.test("the analyzer writes the function of the circuit it was given; the K-map writes what it could not map", () => {
  const { state } = analyze.formats.read("circuit", example("full_adder_gates"));
  const fns = JSON.parse(analyze.formats.write("function", state));
  assert(Array.isArray(fns) && fns.length === 2, "two outputs");
  assertEquals(truthTable.formats.read("function", JSON.stringify(fns), ctx).result, shown(), "the truth table shows it");
  for (const name of ["d_flipflop", "nand_sr_latch"]) assertThrows(() => analyze.formats.write("function", analyze.formats.read("circuit", example(name)).state), /no function/, name);
  const wide = kmap.formats.read("function", fiveInputs, ctx);
  assertEquals(JSON.parse(kmap.formats.write("function", wide.state, ctx)).table, JSON.parse(fiveInputs).table);
});

// ---- the shared parts of interface 1 ----

Deno.test("the change gate: no echo of a format being loaded, a derived format still reported, nothing unchanged, nothing unheard", () => {
  const bus = emitter({ origin: "t" }), seen = [];
  const events = changes(bus, "t");
  assertEquals(events.report("function", "k0", "x"), false, "no listener: nothing is emitted");
  bus.on("change", (p) => seen.push([p.format, p.text, p.origin]));
  assertEquals(events.report("function", "k0", "x"), false, "same content as last time");
  events.loading("function", () => { events.report("function", "k1", "loaded"); events.report("circuit", undefined, "derived"); });
  assertEquals(seen, [["circuit", "derived", "t"]], "the load of function echoed nothing, the derived circuit was reported");
  assertEquals(events.report("function", "k1", "again"), false, "the loaded content, drawn again, is not a change");
  assertEquals(events.report("function", "k2", "edited"), true);
  events.report("circuit", undefined, "a"); events.report("circuit", undefined, "b");
  assertEquals(seen.slice(1), [["function", "edited", "t"], ["circuit", "a", "t"], ["circuit", "b", "t"]], "no key: every report outside a load is a change");
  assertThrows(() => events.loading("function", () => { throw new Error("bad file"); }), /bad file/);
  assertEquals(events.report("function", "k3", "after"), true, "a load that threw does not leave the gate shut");
});

Deno.test("a change event's text may be read on demand, and is made once", () => {
  let made = 0;
  const p = changeEvent("circuit", () => { made++; return "text"; }, "schematic-editor");
  assertEquals(made, 0);
  assertEquals([p.text, p.text, p.format, p.origin, made], ["text", "text", "circuit", "schematic-editor", 1]);
  assertEquals(Object.keys(p).sort(), ["format", "origin", "text"]);
  const bus = emitter({ origin: "kmap" }), got = [];
  bus.on("change", (x) => got.push(x.origin));
  bus.emit("change", { format: "function" }); bus.emit("change", { format: "function", origin: "other" });
  assertEquals(got, ["kmap", "other"], "the bus stamps its origin only where none is given");
});

Deno.test("load results and meta checks", () => {
  assertEquals(shown(), { shown: true });
  assertEquals(cannotShow("too-many-inputs", "Too many."), { shown: false, code: "too-many-inputs", message: "Too many." });
  assertEquals(cannotShow("source-errors", "Line 3.", { lines: [3] }).detail, { lines: [3] });
  assertThrows(() => cannotShow("too-big", "x"), /unknown cannot-show code/);
  assertThrows(() => cannotShow("too-many-inputs", " "), /needs a message/);
  assertEquals(CANNOT_SHOW, ["sequential", "not-combinational", "not-a-state-machine", "too-many-inputs", "source-errors", "dont-care-rows"]);
  const good = { id: "x", name: "X", interface: INTERFACE, reads: ["circuit"], writes: [], options: [], cannotShow: [] };
  assertEquals(metaProblems(good), []);
  assertEquals(metaProblems({ ...good, interface: 0 }).length, 1);
  assertEquals(metaProblems({ ...good, reads: ["netlist"] }), ['reads: "netlist" is not a shared format']);
  assertEquals(metaProblems({ ...good, cannotShow: ["nope"], options: undefined }).length, 2);
  assertEquals(metaProblems({ ...good, id: "Has Space" }).length, 1);
});
