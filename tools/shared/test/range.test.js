// The fader fill helper (E2.2).
import { bindRanges, fillRange, rangePercent } from "../src/range.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b) => assert(a === b, `expected ${b}, got ${a}`);

Deno.test("rangePercent places the value in the range, clamped to 0..100", () => {
  eq(rangePercent(50, 0, 100), 50);
  eq(rangePercent(144, 12, 360), (144 - 12) / (360 - 12) * 100);
  eq(rangePercent(-5, 0, 10), 0);
  eq(rangePercent(99, 0, 10), 100);
  eq(rangePercent("2.4", "1", "10"), (2.4 - 1) / 9 * 100);
  eq(rangePercent(0, -50, 50), 50);
});

Deno.test("rangePercent is 0 for an empty range or a value that is not a number", () => {
  eq(rangePercent(5, 5, 5), 0);
  eq(rangePercent(5, 10, 0), 0);
  eq(rangePercent("x", 0, 10), 0);
  eq(rangePercent(NaN, 0, 10), 0);
});

const fakeInput = (value, min = "", max = "") => {
  const props = {};
  return { value, min, max, props, style: { setProperty: (k, v) => { props[k] = v; } }, matches: (s) => s === ".ui-range" };
};

Deno.test("fillRange writes --p from the input's own value, min and max; empty min and max mean 0 and 100", () => {
  const a = fakeInput("25"); fillRange(a); eq(a.props["--p"], "25%");
  const b = fakeInput("2400", "80", "10000"); fillRange(b); eq(b.props["--p"], `${+((2400 - 80) / (10000 - 80) * 100).toFixed(3)}%`);
});

Deno.test("bindRanges fills now, refills on input, and can be undone", () => {
  const a = fakeInput("10", "0", "100"), listeners = [];
  const root = {
    querySelectorAll: () => [a],
    addEventListener: (t, f) => listeners.push([t, f]),
    removeEventListener: (t, f) => { const i = listeners.findIndex((l) => l[0] === t && l[1] === f); if (i >= 0) listeners.splice(i, 1); },
  };
  const undo = bindRanges(root);
  eq(a.props["--p"], "10%");
  a.value = "80"; listeners[0][1]({ target: a });
  eq(a.props["--p"], "80%");
  undo();
  eq(listeners.length, 0);
});
