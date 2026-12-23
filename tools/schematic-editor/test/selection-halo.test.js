// A selected wire is outlined with a dashed ink line, not the accent blue that a floating (Z) wire and the
// net highlight use (UXREV3 aesthetic 7). The outline is pure: view.js builds it, the test reads it.

import { selectedWireOutline } from "../src/view.js";
import { assert, assertEquals } from "./helpers.js";

const points = [[0, 0], [10, 0]];

Deno.test("a selected wire outline is a dashed ink line wider than the wire", () => {
  const s = selectedWireOutline("w1", points, { ink: "#111111", lw: 0.2 });
  assert(s.includes('data-selected-wire="w1"'), s);
  assert(s.includes('stroke="#111111"'), s);
  assert(/stroke-dasharray="[\d.]+ [\d.]+"/.test(s), s);
  assert(s.includes('stroke-width="0.8"'), s);
});

Deno.test("the selection outline never uses the accent colour", () => {
  const s = selectedWireOutline("w1", points, { ink: "#111111", lw: 0.2 });
  assert(!s.includes("accent"), s);
  assert(!/stroke="#(?!111111)/.test(s), s);
});

Deno.test("the outline follows the wire's path", () => {
  const s = selectedWireOutline("w2", points, { ink: "#000", lw: 0.2 });
  assertEquals(typeof s, "string");
  assert(s.includes('d="'), s);
});
