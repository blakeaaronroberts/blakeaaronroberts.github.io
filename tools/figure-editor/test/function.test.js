// The Function section's DOM-free parts: building a circuit from functions and matching it against them.
import { circuitFunctions, exportFiles, machineFunctions, matchOf, STARTER } from "../src/function.js";
import { buildCircuit } from "../../shared/src/logic/build.js";
import { fromExpression, fromTable } from "../../shared/src/logic/model/logic/index.mjs";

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

Deno.test("a constant output builds as a supply symbol, not an error (INT6)", () => {
  const c = buildCircuit([fn("F", ["A"], "11")]);
  assert(c.elements.length === 1 && c.elements[0].type === "vdd", JSON.stringify(c.elements));
});

// INT1: the three gate styles, each checked by the Circuit Analyzer (circuitFunctions) against the function's table.
const styled = [fn("F", ["A", "B", "C"], "10101011"), fn("G", ["A", "B", "C"], "0110100-"), fn("H", ["A", "B"], "0111"), fn("K", ["A", "B"], "1000"), fn("L", ["A", "B"], "0011")];
for (const style of ["sop", "pos", "nand"]) {
  Deno.test(`style ${style}: every function builds to an equivalent circuit, from the gates of that style`, () => {
    const allowed = { sop: /^(and|or|not)_gate$/, pos: /^(and|or|not)_gate$/, nand: /^nand_gate$/ }[style];
    for (const f of styled) {
      const c = buildCircuit([f], { style });
      assert(c.elements.every((e) => allowed.test(e.type)), `${style} ${f.output}: ${c.elements.map((e) => e.type)}`);
      assert(matchOf(JSON.stringify(c), [f]).state === "matches", `${style} ${f.output}: ${matchOf(JSON.stringify(c), [f]).text}`);
    }
    const list = [fn("S", ["A", "B"], "0110"), fn("C", ["A", "B"], "0001")];
    const both = buildCircuit(list, { style });
    assert(new Set(both.elements.map((e) => e.id)).size === both.elements.length, `${style}: element ids are unique`);
    assert(matchOf(JSON.stringify(both), list).state === "matches", `${style}: two outputs`);
    assert(JSON.stringify(buildCircuit(list, { style })) === JSON.stringify(both), `${style}: building again gives the same circuit`);
  });
}

Deno.test("an expression such as A&B | ~C builds, in each style, to a circuit the Analyzer reads back as the same function", () => {
  const f = fromExpression("A&B | ~C", { id: "F", output: "F" });
  for (const style of ["sop", "pos", "nand"]) {
    const text = JSON.stringify(buildCircuit([f], { style }));
    assert(circuitFunctions(text).functions[0].table === f.table, `${style}: ${circuitFunctions(text).functions?.[0]?.table} vs ${f.table}`);
  }
  // AB + C' as NAND-NAND: (AB)' and ((AB)' C)'; the complemented single literal needs no inverter.
  assert(buildCircuit([f], { style: "nand" }).elements.length === 2, `NAND: ${buildCircuit([f], { style: "nand" }).elements.length} gates`);
});

Deno.test("an unknown style is refused", () => {
  let message = "";
  try { buildCircuit([fn("F", ["A", "B"], "0001")], { style: "nor" }); } catch (e) { message = e.message; }
  assert(/style/.test(message), message);
});

Deno.test("a circuit with no function still gets a starter function to write over", () => {
  assert(circuitFunctions(JSON.stringify({ schema: "circuit/0.3", id: "e", elements: [], ports: [], wires: [], nets: {} })).message);
  assert(STARTER.length === 1 && STARTER[0].variables.join() === "A,B" && STARTER[0].table === "0000");
});

Deno.test("the Export menu's function files come from the written function, else the circuit", () => {
  const text = JSON.stringify(buildCircuit([fn("F", ["A", "B"], "0001")]));
  assert(/A.*B.*F/.test(exportFiles("table-markdown", text, null).files[0].text));
  assert(exportFiles("forms-verilog", text, [fn("G", ["A", "B"], "0111")]).files[0].text.includes("assign G"));
  assert(exportFiles("function-files", text, null).files[0].file === "F.function.json");
});

// WB1.4 (D4): a state machine's next-state and output functions, for the read-only views.
Deno.test("a state machine gives its next-state and output functions; a combinational circuit does not", () => {
  const ff = Deno.readTextFileSync(new URL("../../shared/src/logic/model/examples/d_flipflop.json", import.meta.url));
  const m = machineFunctions(ff);
  assert(m.functions?.length > 0, JSON.stringify(m));
  assert(m.functions.some((f) => /_next$/.test(f.output)), m.functions.map((f) => f.output).join());
  assert(circuitFunctions(ff).message, "a flip-flop has no combinational function");
  const gates = JSON.stringify(buildCircuit([fn("F", ["A", "B"], "0001")]));
  assert(/not a state machine/.test(machineFunctions(gates).message), machineFunctions(gates).message);
});
