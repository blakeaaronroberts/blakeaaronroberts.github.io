// TIMFIX: the Timing Diagram bugs of the 2026-12-29 editor audit.
// Run: quarto run tools/timing/test/run.js
import { apply, stepsAfterDrag } from "../src/commands.js";
import { addSignal, connect, dataAt, empty, insertSteps, isCalculatedCell, nextLetter, removeSignal, setCalculatedLevels, setCell, setHscale, setLevelsAt, setProp, setSteps, stepCount } from "../src/model.js";
import { nodesOf } from "../src/nodes.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("a period on a diagram whose step width is a fraction ends: the next whole step width that fits, or none", () => {
  const at = (h, p) => setProp({ ...addSignal(empty(), "A"), config: { steps: 8, hscale: h } }, 0, "period", p);
  eq([at(1.25, 0.5).config.hscale, at(1.25, 0.5).signal[0].period], [2, 0.5]);
  eq(at(1.1, 2).config.hscale, 2);
  eq(at(1.25, 2).config.hscale, 1.25, "5 bricks a character is whole already");
  eq(at(7.5, 0.75).config.hscale, 8);
  eq(at(1, 0.33).config.hscale, 1, "no step width up to 8 fits: left alone");
  eq(at(1e300, 0.33).config.hscale, 1e300, "a pasted huge step width ends too");
  eq(at(-1.5, 0.25).config.hscale, 2, "a negative one counts as 1");
  for (const h of [7.9, 0.3, 1.33, 0.001, "1.25"]) for (const p of [0.25, 0.5, 1.5]) assert(at(h, p).signal[0].period === p, `step width ${h}, period ${p}`);
  eq(at(1, 1e6).signal[0].period, 8, "a period is at most what its box offers");
  eq(setHscale(at(1.25, 0.5), 1.25).config.hscale, 1.25);
});

// ---- added output steps and lanes are calculated ----
const CIRCUIT = JSON.stringify({ schema: "circuit/0.2", elements: [{ id: "not1", type: "not_gate", at: [4, 0] }, { id: "and1", type: "and_gate", at: [9, 0] }],
  ports: [{ id: "A", dir: "in", at: [0, 0] }, { id: "Y", dir: "out", at: [20, 0] }],
  nets: { A: ["A", "not1.A"], mid: ["not1.Y", "and1.A"], loose: ["and1.B"], Y: ["and1.Y", "Y"] } });

Deno.test("steps added to a calculated lane are calculated too; a hand-set step stays hand-set", () => {
  let v = setCalculatedLevels({ signal: [{ name: "A", wave: "0101" }], config: { steps: 4 } }, { Y: { 0: "1", 1: "0", 2: "1", 3: "0" } });
  v = setCell(v, 1, 1, "1");   // hand-set
  const more = setSteps(v, 6);
  eq(more.signal.map((s) => s.wave), ["0101..", "111000"], "the drawing shows the same levels held");
  eq([0, 1, 2, 3, 4, 5].map((i) => isCalculatedCell(more.signal[1], i)), [true, false, true, true, true, true]);
  eq(more.signal[0].calculated, undefined, "an input lane gets no marks");
  const calc = setCalculatedLevels(more, { Y: { 0: "1", 1: "0", 2: "1", 3: "0", 4: "1", 5: "0" } });
  eq(calc.signal[1].wave, "111010", "the new steps take the calculation, the hand-set one does not");
  const inserted = insertSteps(v, 4, 2);
  eq([4, 5].map((i) => isCalculatedCell(inserted.signal[1], i)), [true, true], "the canvas's Insert too");
  eq(isCalculatedCell(insertSteps(v, 2, 1).signal[1], 2), false, "inserted after a hand-set step: it holds that step");
});

Deno.test("a lane added for a net the circuit drives starts calculated, an input's does not", () => {
  for (const mergeConnected of [false, true]) {
    const nodes = nodesOf(CIRCUIT, { mergeConnected }).nodes, driven = nodes.filter((n) => n.driven).map((n) => n.name);
    eq(driven.sort(), ["Y", "mid"], `mergeConnected ${mergeConnected}`);
  }
  const v = apply(empty(), { op: "add", names: ["A", "Y"], all: true, driven: ["Y"] }).value;
  eq([v.signal[0], v.signal[1].wave], [{ name: "A", wave: "0......." }, "00000000"]);
  const calc = setCalculatedLevels(v, { Y: { 0: "1", 7: "1" } });
  eq(calc.signal[1].wave, "10000001");
  const hand = apply(v, { op: "set", lane: 1, step: 2, value: "1" }).value;
  eq([1, 2, 3].map((i) => isCalculatedCell(hand.signal[1], i)), [true, false, true], "a step set by hand is hand-set, its neighbours are not");
  eq(setCalculatedLevels(hand, { Y: { 2: "0" } }).signal[1].wave[2], "1", "and Calculate keeps it");
});

// ---- long diagrams ----
Deno.test("a diagram longer than 64 steps is never cut by adding steps", () => {
  const v = { signal: [{ name: "A", wave: "01".repeat(50) }, { name: "B", wave: "0" }], config: { steps: 100 } };
  assert(setSteps(v, 101) === v, "no more steps, none lost");
  const r = apply(v, { op: "steps", count: 101 });
  assert(r.value === v && r.status === "64 steps at most.", r.status);
  eq([stepCount({ signal: [], config: { steps: 1e9 } }), addSignal({ signal: [], config: { steps: 1e9 } }, "A").signal[0].wave.length], [64, 64], "an empty source with a huge count");
  eq(stepCount(setSteps(v, 99)), 99, "one fewer is one fewer");
  eq(stepCount(apply(v, { op: "steps", count: 99 }).value), 99);
  eq([stepsAfterDrag({ stepW: 40 }, 100, 0), stepsAfterDrag({ stepW: 40 }, 100, 80), stepsAfterDrag({ stepW: 40 }, 100, -40), stepsAfterDrag({ stepW: 40 }, 60, 400)], [100, 100, 99, 64], "the end handle");
  const pushed = setLevelsAt(v, 100, { B: "1" });
  assert(pushed.value === v && pushed.updated === 0, "a frame past the end changes nothing");
  eq(setLevelsAt(v, 80, { A: "Z" }).value.signal[0].wave.length, 100);
  eq(stepCount(setSteps({ signal: [{ name: "A", wave: "0" }] }, 90)), 64, "a shorter one still stops at 64");
  const ins = apply(v, { op: "insert", at: 3 });
  assert(ins.value === v && ins.status === "64 steps at most.");
  eq(apply({ signal: [{ name: "A", wave: "0".repeat(63) }] }, { op: "insert", at: 3, count: 5 }).status, "Added 1 step at step 4.");
});

// ---- data labels written as one string ----
Deno.test("WaveDrom's one-string data keeps whole labels when a step is set", () => {
  const v = { signal: [{ name: "D", wave: "=.=.", data: "add sub" }] };
  eq([dataAt(v.signal[0], 0), dataAt(v.signal[0], 3)], ["add", "sub"]);
  eq(setCell(v, 0, 1, "=", "mul").signal[0].data, "add mul sub");
  eq(setCell(v, 0, 0, "0").signal[0].data, "sub");
  eq(setCell(v, 0, 1, "=", "two words").signal[0].data, ["add", "two words", "sub"], "a label with a space needs the list form");
  eq(setCell({ signal: [{ name: "D", wave: "=...", data: 5 }] }, 0, 1, "0").signal[0].wave, "=0..", "data that is not text does not throw");
});

// ---- arrows of a removed lane ----
Deno.test("removing a lane removes its arrows; the next arrow gets a letter no arrow uses", () => {
  const v = { signal: [{ name: "A", wave: "01", node: "a" }, { name: "B", wave: "01", node: ".b" }, { name: "C", wave: "01", node: "c" }], edge: ["a->b", "b~>c keep", "junk"] };
  const r = removeSignal(v, 0);
  eq(r.edge, ["b~>c keep", "junk"]);
  eq(connect(r, { lane: 0, step: 0 }, { lane: 1, step: 1 }).edge, ["b~>c keep", "junk", "a->d"]);
  eq(removeSignal({ ...v, edge: ["a->b"] }, 0).edge, undefined);
  eq(removeSignal({ ...v, signal: [...v.signal, { name: "D", wave: "01", node: "a" }] }, 0).edge.length, 3, "a letter another lane also has keeps its arrow");
  const old = { signal: [{ name: "B", wave: "01", node: ".b" }], edge: ["a->b"] };   // saved before this fix
  eq(nextLetter(old), "c", "a letter only a leftover arrow names is not given out");
});

// ---- found by the critic ----
Deno.test("a lane in WaveDrom's <...> syntax gains and loses whole steps, never its closing bracket", () => {
  const v = { signal: [{ name: "A", wave: "01<0101>1" }, { name: "B", wave: "0" }] };
  eq(stepCount(v), 5);
  const more = setSteps(v, 6);
  eq([more.signal[0].wave, more.signal[0].period, stepCount(more)], ["0.1.01011...", 0.5, 6]);
  const long = { signal: [{ name: "A", wave: `<${"01".repeat(60)}>` }] };
  eq([stepCount(long), stepCount(apply(long, { op: "steps", count: 61 }).value), stepCount(setSteps(long, 59))], [60, 61, 59]);
  const odd = { signal: [{ name: "A", wave: "0<01>1", period: 0.75 }, { name: "B", wave: "0..." }] };
  eq(setSteps(odd, 20).signal[0].wave, "0<01>1", "one that cannot be written plainly is left alone");
});

Deno.test("a named lane with no wave takes a level; an arrow with no letter left says why", () => {
  eq(setCell({ signal: [{ name: "A" }], config: { steps: 4 } }, 0, 1, "1").signal[0].wave, ".1..");
  const letters = [..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"], v = { signal: [{ name: "A", wave: "01" }], edge: letters.map((c) => `${c}->${c}`) };
  eq(apply(v, { op: "connect", from: { lane: 0, step: 0 }, to: { lane: 0, step: 1 } }).status, "No node letters left (52 in use).");
});
