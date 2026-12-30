// Undo and redo for the stimulus grid (SIM1.4): whole scenarios, because every edit returns a new scenario and none
// is changed in place. The page keeps this; the trace stays the single source. No DOM.
//
//   const h = createHistory(limit = 200)
//   h.push(before)      record the scenario an edit is about to replace; a new edit clears redo
//   h.undo(current)     the scenario before the last edit (current goes to redo), or null when there is none
//   h.redo(current)     the scenario the last undo replaced (current goes back to undo), or null
//   h.canUndo, h.canRedo, h.size, h.clear()

/** Undo and redo over whole values, at most `limit` steps back. */
export function createHistory(limit = 200) {
  let past = [], future = [];
  return {
    push(before) { past.push(before); if (past.length > limit) past.shift(); future = []; },
    undo(current) { if (!past.length) return null; future.push(current); return past.pop(); },
    redo(current) { if (!future.length) return null; past.push(current); return future.pop(); },
    clear() { past = []; future = []; },
    get canUndo() { return past.length > 0; },
    get canRedo() { return future.length > 0; },
    get size() { return past.length; },
  };
}
