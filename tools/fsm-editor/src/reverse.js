// The reverse path (FSM2.12): a circuit or SystemVerilog read into a machine document. No DOM.
// A circuit is read by the suite's readMachine (circuit-model's circuitToFsm); text from the Workbench or the schematic hand-off arrives
// the same way. SystemVerilog is read by sv.js (text this tool wrote). Both refuse with a plain sentence, never a half-made drawing.
import { readMachine } from "../../shared/src/logic/machine.js";
import { take } from "../../shared/src/handoff.js";
import { fromFsm, setSource } from "./doc.js";
import { fromSv } from "./sv.js";

/** A document from circuit text (circuit/0.x JSON). Throws a sentence when the circuit is not a state machine. */
export function docOfCircuit(text) {
  let circuit;
  try { circuit = JSON.parse(String(text)); } catch { throw new Error("This is not a circuit file."); }
  const m = readMachine(circuit);
  if (m.refusal || !m.fsm) throw new Error(m.refusal ?? "This circuit could not be read as a state machine.");
  const fsm = { ...m.fsm, schema: "fsm/0.1" };
  const doc = fromFsm(fsm);
  return setSource(doc, "diagram", false);
}

/** A document from SystemVerilog this tool wrote. */
export const docOfSv = (text) => fromSv(text).doc;

/** A document from a file's text: a circuit (JSON) or SystemVerilog. */
export const docOfText = (text) => (/^\s*[{[]/.test(String(text)) ? docOfCircuit(text) : docOfSv(text));

/** The hand-off waiting in `storage`, as { doc } or { error } or null when there is none or it is not a circuit. */
export function docOfHandoff(storage) {
  const got = take(storage);
  if (!got || got.format !== "circuit") return null;
  try { return { doc: docOfCircuit(got.text) }; } catch (e) { return { error: String(e.message ?? e) }; }
}

/** On a page opened with ?handoff, load the waiting circuit into `tool` (an FSM Editor). Returns a sentence to show, or "" when none. */
export async function openHandoff(tool, storage) {
  const got = docOfHandoff(storage);
  if (!got) return "";
  if (got.error) return got.error;
  const { toFsmText } = await import("./doc.js");
  const r = tool.load("fsm", toFsmText(got.doc));
  return r?.cannotShow ? String(r.message ?? "") : "";
}
