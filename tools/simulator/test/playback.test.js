// Stepping a finished run forward and back.
import { createPlayback } from "../src/playback.js";
import { run } from "../src/scenario.js";
import { assert, assertEquals, assertThrows, circuit, flipflopScenario, latchScenario } from "./fixtures.js";

const latch = () => run(circuit("nand_sr_latch"), latchScenario()).trace;
const ff = () => run(circuit("d_flipflop"), flipflopScenario()).trace;
/** Every signal's level at the cursor, as a plain object. */
const snap = (pb) => Object.fromEntries(pb.levels());

Deno.test("the cursor starts before the run with every signal X, and step reaches each instant", () => {
  const pb = createPlayback(latch());
  assertEquals([pb.index, pb.t, pb.atStart], [-1, null, true]);
  assert([...pb.levels().values()].every((v) => v === "X"), "all X before time 0");
  for (let i = 0; i < pb.length; i++) assertEquals(pb.next().moved, true);
  assertEquals([pb.atEnd, pb.next().moved], [true, false]);
});

Deno.test("step back undoes step: every instant of three examples round-trips to the same levels", () => {
  for (const trace of [latch(), ff(), run(circuit("full_adder_gates"), { schema: "scenario/0.2", id: "fa", circuit: "fa", inputs: ["A", "B", "Cin"].filter((n) => circuit("full_adder_gates").ports.some((p) => p.id === n)), steps: [{ duration: 1, values: Object.fromEntries(circuit("full_adder_gates").ports.filter((p) => p.dir === "in").map((p) => [p.id, "0"])) }] }).trace]) {
    const pb = createPlayback(trace), forward = [snap(pb)];
    while (pb.next().moved) forward.push(snap(pb));
    const back = [snap(pb)];
    while (pb.prev().moved) back.push(snap(pb));
    assertEquals(back.reverse(), forward, `${trace.circuit}: back is forward in reverse`);
  }
});

Deno.test("the levels at the last instant are the trace's last step values", () => {
  for (const trace of [latch(), ff()]) {
    const pb = createPlayback(trace);
    pb.last();
    assertEquals(snap(pb), trace.steps[trace.steps.length - 1].values);
    pb.reset();
    assertEquals([pb.index, pb.t], [-1, null]);
  }
});

Deno.test("seek is by index and runTo is by time", () => {
  const pb = createPlayback(ff());
  pb.seek(3);
  const at3 = snap(pb);
  pb.last(); pb.seek(3);
  assertEquals(snap(pb), at3, "the same levels whichever way the cursor arrived");
  assertEquals([pb.runTo(2.5), pb.t], [2, 2]);
  assertEquals(pb.runTo(-1), -1, "before the first instant");
  assertEquals(pb.runTo(99), pb.length - 1);
  assertEquals(pb.seek(999), pb.length - 1, "seek stops at the ends");
});

Deno.test("step and back move by scenario step", () => {
  const slow = flipflopScenario(); slow.steps.forEach((s) => { s.duration = 4; });
  const delayed = run(circuit("d_flipflop"), slow, { delays: true }).trace;
  const pb = createPlayback(delayed);
  assert(pb.length > delayed.steps.length, "with delays an instant is not always a step start");
  pb.nextStep(); assertEquals(pb.stepIndex, 0);
  pb.nextStep(); assertEquals([pb.stepIndex, pb.instants[pb.index].stepStart], [1, true]);
  pb.next();   // inside step 1, if it has a change after its start
  const inside = pb.instants[pb.index].step === 1 && !pb.instants[pb.index].stepStart;
  if (inside) { pb.prevStep(); assertEquals(pb.instants[pb.index].stepStart, true, "back goes to the step's start first"); }
  pb.prevStep(); assertEquals(pb.stepIndex, 0);
  pb.prevStep(); assertEquals(pb.index, -1);
  pb.last(); pb.nextStep(); assertEquals(pb.atEnd, true);
});

Deno.test("a breakpoint on a net and a level stops run there, and again when asked", () => {
  const pb = createPlayback(ff());
  const id = pb.addBreakpoint({ signal: "Q", level: "1" });
  const a = pb.advance();
  assertEquals([a.hit?.id, pb.level("Q")], [id, "1"]);
  const t = pb.t;
  const b = pb.advance();   // Q rises once only in this scenario, so there is no second hit
  assertEquals([b.hit, b.end, pb.atEnd], [null, true, true]);
  assert(t <= pb.t);
  pb.reset();
  assertEquals(pb.removeBreakpoint(id), true);
  assertEquals(pb.advance().hit, null, "a removed breakpoint does not stop");
});

Deno.test("a breakpoint with no level stops on any change of the net; limit stops a run early", () => {
  const pb = createPlayback(ff());
  pb.addBreakpoint({ signal: "CLK" });
  let hits = 0;
  while (!pb.atEnd) { if (pb.advance().hit) hits++; }
  assertEquals(hits, 6, "CLK changes from X to 0 at t=0, then at each of the five later steps");
  pb.reset(); pb.clearBreakpoints();
  assertEquals(pb.advance(2).moved, 2);
});

Deno.test("breakpoints are checked against the trace's signals", () => {
  const pb = createPlayback(latch());
  assertThrows(() => pb.addBreakpoint({ signal: "nope" }), /not a signal/);
  assertThrows(() => pb.addBreakpoint({ signal: "Q", level: "2" }), /level must be/);
});
