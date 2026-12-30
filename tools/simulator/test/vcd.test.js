// The VCD (value change dump) export.
import { traceToVcd } from "../src/vcd.js";
import { run } from "../src/scenario.js";
import { assert, assertEquals, assertThrows, circuit, latchScenario } from "./fixtures.js";

const small = { schema: "trace/0.1", signals: ["A", "U1.Y", "sum.0"], end: 3, steps: [{ index: 0, start: 0, end: 3, values: {} }],
  changes: [{ t: 0, signal: "A", value: "0" }, { t: 2, signal: "A", value: "1" }, { t: 2, signal: "U1.Y", value: "Z" }] };

Deno.test("vcd: header, one 1-bit wire per signal, X before time 0, changes in time order, end time", () => {
  const v = traceToVcd(small);
  assert(v.startsWith("$date"), "header first");
  assert(/\$timescale 1 ns \$end/.test(v), "timescale");
  assertEquals((v.match(/\$var wire 1 /g) ?? []).length, 3);
  assert(v.includes("$var wire 1 ! A $end"), "ids start at !");
  assert(v.includes("$enddefinitions $end"), "enddefs");
  const body = v.slice(v.indexOf("$enddefinitions"));
  assert(body.indexOf("$dumpvars") < body.indexOf("#0"), "initial values first");
  assert(/\$dumpvars\nx!\nx"\nx#\n\$end/.test(body), "all x initially");
  assert(/#2\n1!\nz"\n/.test(body), "t=2 changes, z lowercase");
  assert(body.trimEnd().endsWith("#3"), "ends at trace end");
});

Deno.test("vcd: names lose spaces; fractional times are scaled to ps; never above 94 ids per char", () => {
  const t = { schema: "trace/0.1", signals: ["a b"], end: 1.5, steps: [], changes: [{ t: 0.5, signal: "a b", value: "1" }] };
  const v = traceToVcd(t);
  assert(v.includes("a_b"), "space replaced");
  assert(/\$timescale 1 ps/.test(v) && v.includes("#500\n1!") && v.trimEnd().endsWith("#1500"), "scaled");
  const many = { schema: "trace/0.1", signals: Array.from({ length: 200 }, (_, i) => `s${i}`), end: 1, steps: [], changes: [] };
  const ids = [...traceToVcd(many).matchAll(/\$var wire 1 (\S+) /g)].map((m) => m[1]);
  assertEquals(new Set(ids).size, 200);
  assert(ids.every((i) => /^[!-~]+$/.test(i)), "printable ids");
});

Deno.test("vcd: real latch run gives every change once, and rejects non-traces", () => {
  const trace = run(circuit("nand_sr_latch"), latchScenario()).trace;
  const v = traceToVcd(trace);
  const body = v.slice(v.indexOf("$dumpvars"));
  const n = body.split("\n").filter((l) => /^[01xz]\S+$/.test(l)).length;
  assertEquals(n, trace.signals.length + trace.changes.length);
  assertThrows(() => traceToVcd({ schema: "x" }), /not a trace/);
  assertThrows(() => traceToVcd(null), /not a trace/);
});
