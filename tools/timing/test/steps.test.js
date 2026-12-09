// BUG1: one shared step count. The drawing, the end handle, the Edit view's Steps buttons and the frames all count the same steps.

import { apply } from "../src/commands.js";
import { drawTiming } from "../src/draw.js";
import { addSignal, charCount, empty, setCell, setSteps, stepCount, toWaveDrom } from "../src/model.js";
import { stepLevels } from "../src/steplevels.js";
import { stepsOf, lanesOf } from "../src/draw.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const waves = (v) => v.signal.map((s) => s.wave);

Deno.test("the step count is the count the drawing shows, whatever the lanes' periods", () => {
  const v = { signal: [{ name: "CLK", wave: "lP......", period: 2 }, { name: "D", wave: "0.....1.......0...10..1...0.....", period: 0.5 }] };
  const drawn = drawTiming(toWaveDrom(v), {}).geometry.steps;
  eq(stepCount(v), drawn, "model and drawing agree");
  eq(drawn, 16);
  eq(charCount(v), 32, "the longest wave is still its own count");
  const frames = Math.max(...lanesOf(toWaveDrom(v)).map((l) => stepLevels(stepsOf(l.wave), l.period, l.phase, l.delay).levels.length));
  eq(frames, drawn, "the frames the Workbench derives are the same steps");
});

Deno.test("the end handle and the Edit view's Steps buttons are one operation", () => {
  let v = addSignal(addSignal(empty(), "A"), "B");
  v = setCell(v, 1, 3, "1");
  const viaHandle = apply(v, { op: "steps", count: 11 }).value, viaButton = setSteps(v, 11);
  eq(waves(viaHandle), waves(viaButton));
  eq([stepCount(viaHandle), stepCount(viaButton)], [11, 11]);
  const back = apply(viaHandle, { op: "steps", count: 5 }).value;
  eq([stepCount(back), charCount(back)], [5, 5], "what the handle did, the Edit view sees");
  eq(stepCount(setSteps(back, 7)), 7, "and the other way round");
});

Deno.test("setSteps counts drawn steps: a lane of period 2 needs half the characters, and every lane then shows the new count", () => {
  const v = { signal: [{ name: "C", wave: "p.......", period: 2 }, { name: "D", wave: "0......." }] };
  eq(stepCount(v), 16);
  const more = setSteps(v, 20);
  eq(waves(more), ["p.........", "0..................."]);
  eq(stepCount(more), 20);
  const fewer = setSteps(more, 6);
  eq(waves(fewer), ["p..", "0....."]);
  eq(stepCount(fewer), 6, "no lane is left wider than the count");
  eq(apply(v, { op: "steps", count: 4 }).value.signal[0].wave, "p.");
});

Deno.test("cutting steps takes the nodes and arrows beyond the end with them", () => {
  const v = { signal: [{ name: "A", wave: "01010101", node: ".a.....b" }, { name: "B", wave: "01010101", node: "..c" }], edge: ["a~>b", "c~>a"] };
  const cut = setSteps(v, 4);
  eq(cut.signal[0].node, ".a");
  eq(cut.signal[1].node, "..c");
  eq(cut.edge, ["c~>a"], "only the arrow whose ends survive stays");
});

Deno.test("a diagram whose waves differ in length is padded to one count", () => {
  const v = { signal: [{ name: "A", wave: "01" }, { name: "B", wave: "0101010" }] };
  const a = setSteps(v, 7);
  eq(waves(a), ["01.....", "0101010"]);
  eq(apply(v, { op: "steps", count: 9 }).value.signal.map((s) => s.wave.length), [9, 9]);
});
