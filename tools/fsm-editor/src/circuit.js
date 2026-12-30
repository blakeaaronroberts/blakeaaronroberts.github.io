// The circuit of a machine (FSM2.7): D flip-flops and gates, built by the suite's toCircuit. No DOM.
// D circuits only (Blake, D3); JK, T and SR stay equations, tables and SystemVerilog. The suite's circuit has a rising clock edge and a
// synchronous, active-high reset input, so options that change those are refused here with a sentence, not dropped.
import { toCircuit } from "../../shared/src/logic/model/fsm/circuit.mjs";
import { analyze, flagText } from "./analysis.js";
import { defaultOptions, toCompleteFsm } from "./doc.js";

const FF_NAMES = { jk: "JK", t: "T", sr: "SR" };

/**
 * circuit/0.2 for the machine. options: { flipflop, id, title } (flipflop defaults to the machine's). Throws a plain sentence when the
 * machine is incomplete, or an option has no circuit. An input marked don't care stays in its state in the circuit.
 */
export function circuitOf(doc, options = {}) {
  const m = doc.machine, o = { ...defaultOptions(), ...(m.options ?? {}) }, ff = options.flipflop ?? m.flipflop ?? "d";
  if (ff !== "d") {
    const n = FF_NAMES[ff] ?? String(ff).toUpperCase();
    throw new Error(`A ${n} flip-flop has no circuit symbol yet. Use D flip-flops for a circuit; ${n} equations and SystemVerilog are available.`);
  }
  if (o.clockEdge === "falling") throw new Error("The circuit uses rising-edge flip-flops; a falling clock edge is available in SystemVerilog only.");
  if (o.resetStyle === "async") throw new Error("The circuit resets synchronously; an asynchronous reset is available in SystemVerilog only.");
  if (o.resetLevel === "low") throw new Error("The circuit's reset input is active-high; an active-low reset is available in SystemVerilog only.");
  if (o.registeredOutputs?.length) throw new Error(`The circuit does not register outputs (${o.registeredOutputs.join(", ")}); registered outputs are not available yet.`);
  const a = analyze(doc);
  if (!a.readable || !a.complete || flagText(doc).length) throw new Error(flagText(doc)[0] ?? a.problems[0] ?? "The machine is not complete, so there is no circuit.");
  return toCircuit(toCompleteFsm(doc), { flipflop: "d", ...(options.id ? { id: options.id } : {}), ...(options.title ? { title: options.title } : {}) });
}
