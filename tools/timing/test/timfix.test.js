// TIMFIX: the Timing Diagram bugs of the 2026-12-29 editor audit.
// Run: quarto run tools/timing/test/run.js
import { addSignal, empty, setHscale, setProp } from "../src/model.js";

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
  eq(at(1, 1e6).signal[0].period, 64, "a period is at most the longest diagram");
  eq(setHscale(at(1.25, 0.5), 1.25).config.hscale, 1.25);
});
