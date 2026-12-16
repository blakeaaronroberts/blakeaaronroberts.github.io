// BUG28b: the FSM tab follows the Workbench circuit until the machine is edited by hand (the Function section's convention).
//   read()   { text } fsm/0.1 of the circuit, or { error } (a circuit that is not a machine: nothing happens)
//   load(t)  loads text into the FSM section (may be async)
// update() loads when the machine changed and nothing was edited by hand; markEdited() stops following for good.
export function createFsmFollow({ read, load }) {
  let edited = false, last = null;
  return {
    get edited() { return edited; },
    markEdited() { edited = true; },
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
