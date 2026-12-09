// TM3: half and quarter cycle changes, with WaveDrom's own rules (period, hscale, and the <...> sub-cycle syntax).

import { drawTiming, lanesOf } from "../src/draw.js";
import { addSignal, empty, expandSubCycle, setCell, setHscale, setProp, stepCount, subCycleOf, toWaveDrom } from "../src/model.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

Deno.test("a half-cycle lane takes one character per half step, and edits land on those characters", () => {
  let v = setProp(addSignal(empty(), "A"), 0, "period", 0.5);
  eq(v.signal[0].period, 0.5);
  eq(v.config.hscale, undefined, "a half cycle is one whole 20 px brick in WaveDrom: no hscale needed");
  v = setCell(v, 0, 3, "1");
  eq(v.signal[0].wave[3], "1");
});

Deno.test("a quarter-cycle lane raises hscale to 2 so every character is a whole WaveDrom brick (2 x period x hscale)", () => {
  const v = setProp(addSignal(empty(), "A"), 0, "period", 0.25);
  eq(v.config.hscale, 2);
  eq(setProp(v, 0, "period", 0.5).config.hscale, 2, "an hscale is never lowered behind the author's back");
  eq(setProp(setHscale(addSignal(empty(), "A"), 4), 0, "period", 0.25).config.hscale, 4, "nor an hscale already large enough");
  eq(setProp(addSignal(empty(), "A"), 0, "period", 0.75).config.hscale, 2, "three quarters needs 1.5 bricks, so hscale 2");
  eq(setProp(addSignal(empty(), "A"), 0, "period", 2).config?.hscale, undefined);
});

Deno.test("the <...> sub-cycle syntax is read as WaveDrom reads it: each character inside is one brick, half a step", () => {
  const s = (w, p) => { const x = subCycleOf(w, p); if (x) delete x.map; return x; };
  eq(s("0<1>0", 1), { wave: "0.10.", period: 0.5 });
  eq(s("01", 1), null, "no sub-cycle syntax: nothing to expand");
  eq(s("p<10>.", 1), { wave: "p.10..", period: 0.5 }, "a dot after > holds a whole step");
  eq(s("0<1>0", 0.5), { wave: "010", period: 0.5 }, "at period 0.5 everything is a brick");
  eq(s("0<1>0", 0.3), { wave: "0<1>0", period: 0.3, unsupported: true }, "a period that is not a whole number of half steps is reported, not guessed");
});

Deno.test("a <...> lane draws like WaveDrom: the same bricks as its expanded form, and the count of steps agrees", () => {
  const src = { signal: [{ name: "D", wave: "0<1>0" }], config: {} };
  const exp = { signal: [{ name: "D", wave: "0.10.", period: 0.5 }], config: {} };
  const a = drawTiming(src, {}), b = drawTiming(exp, {});
  eq(a.geometry.steps, 3);
  eq(a.geometry.steps, b.geometry.steps);
  eq(a.geometry.lanes[0].xs, b.geometry.lanes[0].xs, "the same step edges");
  assert(lanesOf(src)[0].sub === true, "the lane says it has sub-cycle syntax");
  eq(stepCount(src), 3);
});

Deno.test("expandSubCycle rewrites a <...> lane as period 0.5, which WaveDrom draws identically", () => {
  const v = { signal: [{ name: "D", wave: "0<1>0", node: "..a" }, { name: "C", wave: "p..." }] };
  const w = expandSubCycle(v, 0);
  eq(w.signal[0].wave, "0.10.");
  eq(w.signal[0].period, 0.5);
  eq(w.signal[1].wave, "p...", "other lanes untouched");
  eq(expandSubCycle(v, 1), v, "a lane without it is returned as it was");
  eq(toWaveDrom(w).signal[0].period, 0.5);
});
