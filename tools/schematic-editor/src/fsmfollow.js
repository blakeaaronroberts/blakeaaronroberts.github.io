// BUG28b: the FSM tab follows the Workbench circuit until the machine is edited by hand (the Function section's convention).
//   read()   { text } fsm/0.1 of the circuit, or { error } (a circuit that is not a machine: nothing happens)
//   load(t)  loads text into the FSM section (may be async)
// BUG35: the link runs both ways: a machine edit is built into the circuit (pushed()), a circuit change loads into the machine.
// A machine edit that cannot be built (incomplete machine) markEdited()s, so the circuit does not overwrite it until a build works.
// update() loads when the machine changed and nothing was edited by hand; markEdited() stops following for good.
import { fill, FSMFOLLOW } from "./strings.js";
export function createFsmFollow({ read, load }) {
  let edited = false, last = null;
  return {
    get edited() { return edited; },
    markEdited() { edited = true; },
    /** BUG35: the machine's edit was built into the circuit: follow again, and take that circuit's own reading as already shown. */
    pushed() { edited = false; const r = read(); if (r && !r.error && r.text) last = r.text; },
    async update() {
      if (edited) return false;
      const r = read();
      if (!r || r.error || !r.text || r.text === last) return false;
      last = r.text;
      await load(r.text);
      return true;
    },
  };
}

/** BUG35b: the line shown in the FSM tab when a machine edit cannot be built into the circuit ("" when it can). The circuit stays as it was. */
export function unbuiltNote(error) {
  const why = String(error ?? "").trim();
  return why ? fill(FSMFOLLOW.theCircuitIsUnchanged, { why }) : "";
}
