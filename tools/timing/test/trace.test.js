// E3.6: a simulator trace (trace/0.1) to a WaveDrom value. The waves below are worked out by hand from the committed
// traces in test/traces/ (made once from tools/simulator/examples/ by the simulator's engine); nothing is read back from
// the code under test.
import { fromTrace, traceSignals } from "../src/trace.js";
import { drawTiming } from "../src/draw.js";
import { parseSource } from "../src/wave.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b) => assert(JSON.stringify(a) === JSON.stringify(b), `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const read = (name) => JSON.parse(Deno.readTextFileSync(new URL(`./traces/${name}.trace.json`, import.meta.url)));
const waves = (v) => v.signal.map((s) => [s.name, s.wave]);
const throws = (fn, re) => { try { fn(); } catch (e) { assert(re.test(e.message), `threw "${e.message}"`); return; } throw new Error("did not throw"); };

Deno.test("half adder: the ports and nets become lanes, one character a step, repeats as dots; no labels, no head", () => {
  const v = fromTrace(read("half_adder"));
  eq(waves(v), [["A", "0.1."], ["B", "0101"], ["Cout", "0..1"], ["S", "01.0"]]);
  assert(!("head" in v), "no step has a label");
});

Deno.test("D latch: X starts as x, step labels go to the head's tock, spaces in a label as underscores, unlabelled steps numbered", () => {
  const v = fromTrace(read("d_latch_transparent"));
  eq(waves(v), [["CLK", "01.0.1"], ["D", "0.1.0."], ["Q", "x01..0"], ["Qn", "x10..1"]]);
  eq(v.head, { tock: "closed,_state_unknown open:_follows_D 2 closed:_holds_1 D_changes,_latch_holds open_again" });
});

Deno.test("counter: element outputs (U1.Q, bus_slice1.Y) are left out, bit nets (n1.0) and ports stay as their own lanes", () => {
  const t = read("counter_4bit");
  const v = fromTrace(t);
  eq(v.signal.map((s) => s.name), ["CLK", "EN", "Q_0", "Q_1", "Q_2", "Q_3", "RST", "n1.0", "n1.1", "n1.2", "n1.3"]);
  const w = Object.fromEntries(waves(v));
  eq(w.CLK, "01010101010101");
  eq(w.EN, "1.......0.1...");
  eq(w.Q_0, "10.1.0.1...0..");
  eq(w["n1.0"], w.Q_0);
  eq(w.RST, "0...........1.");
  eq(v.head.tock.split(" ").length, 14);
  eq(traceSignals(t, { outputs: true }).length, t.signals.length);
});

Deno.test("signals picks and orders lanes; an unknown name is refused; X and Z in any case, anything else as x", () => {
  const t = read("half_adder");
  eq(waves(fromTrace(t, { signals: ["S", "A"] })), [["S", "01.0"], ["A", "0.1."]]);
  throws(() => fromTrace(t, { signals: ["nope"] }), /no signal "nope"/);
  const z = { schema: "trace/0.1", signals: ["a"], steps: [{ values: { a: "Z" } }, { values: { a: "X" } }, { values: { a: "?" } }, { values: {} }] };
  eq(waves(fromTrace(z)), [["a", "zx.."]]);
});

Deno.test("a trace that is not trace/0.1, or has no steps or no signals, is refused in words", () => {
  throws(() => fromTrace({ schema: "scenario/0.2" }), /not a trace\/0\.1/);
  throws(() => fromTrace(null), /not a trace\/0\.1/);
  throws(() => fromTrace({ schema: "trace/0.1", signals: ["a"], steps: [] }), /no steps/);
  throws(() => fromTrace({ schema: "trace/0.1", signals: [], steps: [{ values: {} }] }), /no signals/);
});

Deno.test("a single labelled step has no head (a lone label cannot be told from a number); the result reads back and draws", () => {
  const one = fromTrace({ schema: "trace/0.1", signals: ["a"], steps: [{ label: "only", values: { a: "1" } }] });
  assert(!("head" in one));
  for (const name of ["half_adder", "d_latch_transparent", "counter_4bit"]) {
    const v = fromTrace(read(name));
    const back = parseSource(JSON.stringify(v));
    assert(back.ok, `${name} reads back`);
    const svg = drawTiming(back.value).svg ?? drawTiming(back.value);
    assert(String(svg).includes("<svg"), `${name} draws`);
  }
});

Deno.test("the tool lists trace/0.1 as a format it loads (not one it saves) and exports fromTrace", async () => {
  const m = await import("../src/index.js");
  assert(m.meta.reads.includes("trace/0.1") && m.meta.reads.includes("wavedrom"), "reads");
  assert(!m.meta.writes.includes("trace/0.1"), "writes");
  assert(m.fromTrace === fromTrace, "exported");
});
