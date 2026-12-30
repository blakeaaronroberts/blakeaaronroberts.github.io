// FSM2.12 (WB3d): "Open in FSM Editor" in the Workbench host. The circuit is read as a state machine (the suite's readMachine, as
// the FSM Editor's own reverse path does); a circuit that is not one is refused with a sentence and nothing is stored or shown.
//   fsmOfCircuit(text)            { text } fsm/0.1 text, or { error } a sentence
//   openInFsm(circuit, host)      true when handed over; host: { inPlace, load, show, stash, go, say }
//     inPlace: the FSM tab is on screen: load the machine into it and show it (load may be async; a refusal is { cannotShow })
//     otherwise: stash the circuit for the FSM page's ?handoff loader and go there (the page reads it once)
import { readMachine } from "../../shared/src/logic/machine.js";
import { circuitOf, docOfSv, fromFsm, toFsmText } from "../../fsm-editor/src/index.js";

export const STRINGS = { open: "Open in FSM Editor", noCircuit: "There is no circuit to hand over.", noStorage: "This browser would not keep the hand-off.", noSv: "There is no SystemVerilog to hand over." };

/** A circuit read as a state machine: { text } (fsm/0.1), or { error } with a sentence that says why it is not one. */
export function fsmOfCircuit(text) {
  let circuit;
  try { circuit = JSON.parse(String(text)); } catch { return { error: "This is not a circuit file." }; }
  const m = readMachine(circuit);
  if (m.refusal || !m.fsm) return { error: m.refusal ?? "This circuit could not be read as a state machine." };
  return { text: JSON.stringify({ ...m.fsm, schema: "fsm/0.1" }) };
}

/** A selected SystemVerilog source (the FSM Editor's own text) as fsm/0.1: { text }, or { error } a sentence. */
export function fsmOfSv(sv) {
  if (typeof sv !== "string" || !sv.trim()) return { error: STRINGS.noSv };
  try { return { text: toFsmText(docOfSv(sv)) }; } catch (e) { return { error: String(e.message ?? e) }; }
}

/** The FSM page from a Workbench address, with ?handoff. */
export function fsmPageUrl(page) {
  const here = new URL(page), at = here.pathname.indexOf("/tools/");
  const url = new URL(`${here.pathname.slice(0, at < 0 ? 0 : at)}/tools/fsm-editor/`, here.origin);
  url.searchParams.set("handoff", "1");
  return url;
}

export async function openInFsm(source, { inPlace, load, show, stash, go, say }) {
  const isSv = source && typeof source === "object";   // { sv } a selected SystemVerilog source; a string is a circuit
  if (!isSv && (typeof source !== "string" || !source.trim())) { say(STRINGS.noCircuit, true); return false; }
  const read = isSv ? fsmOfSv(source.sv) : fsmOfCircuit(source);   // refuse first: nothing is written for a source that is not a machine
  if (read.error) { say(read.error, true); return false; }
  if (inPlace) {
    const r = await load(read.text);
    if (r?.cannotShow) { say(String(r.message ?? read.error ?? "The FSM Editor could not show this machine."), true); return false; }
    show();
    return true;
  }
  let circuit = source;
  if (isSv) {   // the hand-off store carries circuits: the FSM page reads the machine back from this one
    try { circuit = JSON.stringify(circuitOf(docOfSv(source.sv))); } catch (e) { say(String(e.message ?? e), true); return false; }
  }
  if (!stash({ format: "circuit", text: circuit })) { say(STRINGS.noStorage, true); return false; }
  go();
  return true;
}

/** BUG35: a machine (fsm/0.1 text) as a circuit for the Workbench: { text } circuit JSON, or { error } a sentence (incomplete machine, option with no circuit). */
export function circuitOfFsmText(fsmText, options = {}) {
  try { return { text: JSON.stringify(circuitOf(fromFsm(JSON.parse(String(fsmText))), options)) }; }
  catch (e) { return { error: String(e.message ?? e) }; }
}
