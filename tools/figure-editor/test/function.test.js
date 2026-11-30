// The Function section's DOM-free parts: building a circuit from functions and matching it against them.
import { circuitFunctions, exportFiles, matchOf } from "../src/function.js";
import { buildCircuit } from "../../shared/src/logic/build.js";
import { fromTable } from "../../shared/src/logic/model/logic/index.mjs";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const fn = (output, variables, table) => fromTable({ id: output, output, variables, table });

Deno.test("a circuit built from one function matches it", () => {
  const f = fn("F", ["A", "B", "C"], "00010111");
  const text = JSON.stringify(buildCircuit([f]));
  assert(circuitFunctions(text).functions[0].table === "00010111");
  assert(matchOf(text, [f]).text === "Circuit matches the function");
});

Deno.test("several outputs share inputs and inverters and all match", () => {
  const list = [fn("S", ["A", "B"], "0110"), fn("C", ["A", "B"], "0001"), fn("N", ["A", "B"], "1000")];
  const c = buildCircuit(list);
  assert(c.ports.filter((p) => p.dir === "in").length === 2);
  assert(new Set(c.elements.map((e) => e.id)).size === c.elements.length);
  const m = matchOf(JSON.stringify(c), list);
  assert(m.state === "matches", m.text);
});

Deno.test("a differing function names the rows; none written follows the circuit", () => {
  const text = JSON.stringify(buildCircuit([fn("F", ["A", "B"], "0001")]));
  assert(matchOf(text, [fn("F", ["A", "B"], "0111")]).text === "Circuit differs from the function at rows 1, 2");
  assert(matchOf(text, [fn("G", ["A", "B"], "0001")]).state === "matches");   // one output each: names need not agree
  assert(matchOf(text, null).state === "follows");
});

Deno.test("a constant output cannot be built", () => {
  let message = "";
  try { buildCircuit([fn("F", ["A"], "11")]); } catch (e) { message = e.message; }
  assert(/constant/.test(message), message);
});

Deno.test("the Export menu's function files come from the written function, else the circuit", () => {
  const text = JSON.stringify(buildCircuit([fn("F", ["A", "B"], "0001")]));
  assert(/A.*B.*F/.test(exportFiles("table-markdown", text, null).files[0].text));
  assert(exportFiles("forms-verilog", text, [fn("G", ["A", "B"], "0111")]).files[0].text.includes("assign G"));
  assert(exportFiles("function-files", text, null).files[0].file === "F.function.json");
});
