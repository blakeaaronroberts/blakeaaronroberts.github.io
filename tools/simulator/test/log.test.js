// The run log's wording, coverage summary and bug report.
import { bugReport, coverageText, logLines, logText, noModelNote, shownAt } from "../src/log.js";
import { createPlayback } from "../src/playback.js";
import { run } from "../src/scenario.js";
import { describe } from "../../shared/src/sim/simulate.mjs";
import { assert, assertEquals, circuit, flipflopScenario, latchScenario } from "./fixtures.js";

const latch = () => run(circuit("nand_sr_latch"), latchScenario()).trace;
const ff = () => run(circuit("d_flipflop"), flipflopScenario()).trace;

Deno.test("the NAND latch's log: steps, changes as 'prev -> new', a step with no change, and the end", () => {
  assertEquals(logText(logLines(latch())).split("\n").slice(3), [
    "-- step 0 (t=0 to 1)  Q held at 1",
    "t=0  Sn  X -> 1", "t=0  Rn  X -> 1", "t=0  Q   X -> 1", "t=0  Qn  X -> 0",
    "-- step 1 (t=1 to 2)  released: the latch keeps 1", "t=1  no change",
    "-- step 2 (t=2 to 3)  reset", "t=2  Rn  1 -> 0", "t=2  Q   1 -> 0", "t=2  Qn  0 -> 1",
    "-- step 3 (t=3 to 4)  hold", "t=3  Rn  0 -> 1",
    "-- end of run at t=4", "",
  ]);
});

Deno.test("the flip-flop's log shows the clock edge and Q taking D", () => {
  const text = logText(logLines(ff()));
  assert(text.includes("t=1  CLK  0 -> 1\nt=1  Q    X -> 1\nt=1  Qn   X -> 0\n"), text);
  assert(/^trace\/0\.1  circuit d_flipflop_demo  scenario ff_run\n6 signals, 6 steps, end t=6\n/.test(text), text);
});

Deno.test("a third example: the full adder's log has one line per net change and no output duplicates by default", () => {
  const c = circuit("full_adder_gates"), inputs = c.ports.filter((p) => p.dir === "in").map((p) => p.id);
  const scenario = { schema: "scenario/0.2", id: "fa", circuit: c.id, inputs, steps: [{ duration: 1, values: Object.fromEntries(inputs.map((n) => [n, "1"])) }] };
  const trace = run(c, scenario).trace;
  const nets = logLines(trace).filter((l) => l.kind === "change"), all = logLines(trace, { signals: "all" }).filter((l) => l.kind === "change");
  assert(nets.length > 0 && all.length > nets.length, `${nets.length} net lines, ${all.length} with outputs`);
  assert(nets.every((l) => !l.text.split(/\s+/)[1].includes(".")), "no element.pin in the default log");
});

Deno.test("elements without a model are named in the log, never skipped silently", () => {
  const c = circuit("d_flipflop");
  c.elements.push({ id: "x1", type: "alu", at: [20, 0] });
  const d = describe(c);
  assertEquals(d.notSimulated, [{ id: "x1", type: "alu" }]);
  const lines = logLines(ff(), { notSimulated: d.notSimulated });
  assertEquals(lines.filter((l) => l.kind === "note").map((l) => l.text), [noModelNote(d.notSimulated[0])]);
  assertEquals(noModelNote({ id: "x1", type: "alu" }), "note: x1 (alu) has no simulation model; nothing drives its outputs.");
});

Deno.test("the log grows with the cursor, and the filter narrows it by name", () => {
  const pb = createPlayback(ff()), lines = logLines(pb.trace);
  assertEquals(shownAt(lines, -1).every((l) => l.index === -1), true, "before the run: header only");
  pb.seek(1);
  const upTo = shownAt(lines, pb.index);
  assert(upTo.some((l) => l.text.startsWith("-- step 1")) && !upTo.some((l) => l.text.startsWith("-- step 2")));
  const clk = logLines(pb.trace, { match: "clk" }).filter((l) => l.kind === "change");
  assertEquals(clk.length, 6);
  assert(clk.every((l) => /CLK/.test(l.text)));
});

Deno.test("a loop warning is a 'warning:' line in its step", () => {
  const trace = { ...latch(), warnings: [{ kind: "loop", step: 2, signals: ["Q", "Qn"], message: "did not settle" }] };
  const w = logLines(trace).filter((l) => l.kind === "warning");
  assertEquals(w.map((l) => l.text), ["warning: loop in step 2: Q, Qn: did not settle"]);
  assertEquals(w[0].index, 2);
});

Deno.test("the bug report holds the scenario and the trace (and the circuit when asked), as JSON that reads back", () => {
  const scenario = latchScenario(), trace = latch();
  const text = bugReport({ scenario, trace, delays: false });
  assert(text.startsWith("simulator report: scenario nand_latch_forced_start, circuit examples/nand_sr_latch.json\nunit delays: off\n"));
  const [, s, t] = text.split(/\n\n(?:scenario|trace|circuit):\n/);
  assertEquals(JSON.parse(s), scenario);
  assertEquals(JSON.parse(t), trace);
  assert(!/\ncircuit:\n/.test(text));
  assert(/\ncircuit:\n/.test(bugReport({ scenario, trace, circuit: circuit("nand_sr_latch") })));
});

Deno.test("the coverage line names each type with no model and its count, or says everything simulates", () => {
  assertEquals(coverageText([]), "Every element in this circuit simulates.");
  assertEquals(coverageText([{ id: "u2", type: "register" }, { id: "u1", type: "adder" }, { id: "u3", type: "register" }]),
    "Not simulated: adder (1), register (2). Nothing drives their outputs.");
});
