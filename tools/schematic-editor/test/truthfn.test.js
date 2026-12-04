// INT3: the timing pane's truth grid as a view of the one function (rows of the grid <-> function/0.1 objects).

import { functionsFromRows, rowsFromFunctions } from "../src/truthfn.js";
import { assertEquals } from "./helpers.js";

const ha = [["A", "B", "S", "C"], ["0", "0", "0", "0"], ["0", "1", "1", "0"], ["1", "0", "1", "0"], ["1", "1", "0", "1"]];

Deno.test("grid rows become one function per output column, X is a don't care", () => {
  const r = functionsFromRows(ha, 2);
  assertEquals(r.functions.map((f) => [f.output, f.variables.join(), f.table]), [["S", "A,B", "0110"], ["C", "A,B", "0001"]]);
  const x = functionsFromRows([["A", "B", "F"], ["0", "0", "0"], ["0", "1", "x"], ["1", "0", "1"], ["1", "1", "-"]], 2);
  assertEquals(x.functions[0].table, "0-1-");
});

Deno.test("the reverse: functions become rows, X for a don't care, names through the heading rule", () => {
  const { functions } = functionsFromRows(ha, 2);
  assertEquals(rowsFromFunctions(functions), ha);
  const dc = functionsFromRows([["A", "F"], ["0", "X"], ["1", "1"]], 1).functions;
  assertEquals(rowsFromFunctions(dc, (n) => `<${n}>`), [["<A>", "<F>"], ["0", "X"], ["1", "1"]]);
});

Deno.test("a grid that is not a truth table says why", () => {
  assertEquals(typeof functionsFromRows([["A", "B", "F"], ["0", "0", "0"]], 2).error, "string");
  assertEquals(typeof functionsFromRows(ha, 4).error, "string");
  assertEquals(typeof functionsFromRows([["A", "F"], ["0", "2"], ["1", "1"]], 1).error, "string");
  assertEquals(typeof functionsFromRows([["A", "F"], ["1", "0"], ["0", "1"]], 1).error, "string", "rows out of order");
});
