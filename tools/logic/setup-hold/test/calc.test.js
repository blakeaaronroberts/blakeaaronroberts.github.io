// L2.4: setup and hold timing, with values worked out by hand.
import { timing, readNumbers, timingFigure } from "../src/calc.js";
import { STEP, fill } from "../src/strings.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const near = (a, b) => assert(Math.abs(a - b) < 1e-9, `expected ${b}, got ${a}`);

const P = { tc: 300, tpcq: 80, tccq: 40, tpd: 120, tcd: 20, tsetup: 30, thold: 25, skew: 10 };

Deno.test("setup: needs 80 + 120 + 30 - 10 = 220, slack 80", () => {
  const r = timing(P);
  eq([r.setupNeed, r.setupSlack, r.setupOk, r.minPeriod], [220, 80, true, 220]);
  near(r.fmax, 1 / 220);
});

Deno.test("hold: 40 + 20 - 25 - 10 = slack 25", () => {
  const r = timing(P);
  eq([r.holdArrive, r.holdSlack, r.holdOk], [60, 25, true]);
});

Deno.test("a short period fails setup; large skew fails hold", () => {
  eq(timing({ ...P, tc: 200 }).setupSlack, -20);
  eq(timing({ ...P, tc: 200 }).setupOk, false);
  const h = timing({ ...P, skew: 50 });
  eq([h.holdSlack, h.holdOk], [-15, false]);
});

Deno.test("skew: a late capture clock helps setup and hurts hold by the same amount; an early one does the reverse", () => {
  const at = (skew) => { const r = timing({ ...P, skew }); return [r.setupNeed, r.setupSlack, r.holdSlack]; };
  eq(at(0), [230, 70, 35]);
  eq(at(20), [210, 90, 15]);
  eq(at(-20), [250, 50, 55]);
});

Deno.test("skew at or above the path delay: setup sets no least period", () => {
  for (const skew of [230, 250]) {
    const r = timing({ ...P, skew });
    eq([r.setupNeed, r.setupSlack, r.minPeriod], [230 - skew, 70 + skew, 0]);
    assert(r.fmax === Infinity, "no highest rate");
  }
});

Deno.test("the setup step shows skew subtracted", () => {
  const s = timing(P).steps[0];
  eq(fill(STEP[s.key], s.params), "Setup needs: 80 + 120 + 30 - 10 = 220");
});

Deno.test("steps name each sum", () => {
  const r = timing(P);
  assert(r.steps.length === 4 && r.steps.every((s) => s.key && s.params), "four steps");
});

Deno.test("readNumbers rejects bad input", () => {
  const ok = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, String(v)]));
  eq(readNumbers(ok).tc, 300);
  assert(readNumbers({ ...ok, tc: "0" }).error, "period 0");
  assert(readNumbers({ ...ok, tpd: "abc" }).error, "text");
  assert(readNumbers({ ...ok, tcd: "-1" }).error, "negative");
  eq(readNumbers({ ...ok, skew: "-10" }).skew, -10, "skew may be negative");
  assert(readNumbers({ ...ok, tccq: "50", tpcq: "40" }).error, "min above max");
});

Deno.test("figure: svg, tokens only, no hard-coded colours", () => {
  const svg = timingFigure(timing(P), P);
  assert(svg.startsWith("<svg") && svg.includes("var(--fig-ink"), "svg with tokens");
  assert(!/#[0-9a-fA-F]{3,6}\b|rgb\(/.test(svg), "no literal colours");
  assert(svg.includes("setup") && svg.includes("hold"), "labels");
});

Deno.test("figure: the drawing has a name", () => {
  const name = /^<svg[^>]* aria-label="([^"]+)"/;
  assert(name.test(timingFigure(timing(P), P)), "a default name");
  eq(name.exec(timingFigure(timing(P), P, { aria: "Named" }))?.[1], "Named");
});
