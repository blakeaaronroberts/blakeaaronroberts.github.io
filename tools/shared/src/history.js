// Undo and redo of whole values, shared by the tools (E3.1, Blake's decision 4 on 2026-12-03; the pattern of the
// simulator's SIM1.4 history, which may adopt this file in its own batch). Every edit returns a new value and none is
// changed in place, so the history keeps values, not diffs. Bounded. One entry per gesture. No DOM.
//
//   const h = createHistory({ limit = 200, same = Object.is })   (or createHistory(limit))
//   h.push(before)        record the value an edit is about to replace; a new edit clears redo
//   h.record(before, after)  push(before) only if the edit changed something (same(before, after) is false)
//   h.begin(before)       a gesture starts (a drag: many previews); a second begin inside it keeps the first value
//   h.end(after)          the gesture ends: one entry if it changed something
//   h.cancel()            the gesture is dropped: returns its start value to restore (undefined if none)
//   h.undo(current)       the value before the last edit (current goes to redo), or null; inside a gesture it drops
//                         the gesture and returns its start, with nothing added to redo
//   h.redo(current)       the value the last undo replaced (current goes back to undo), or null
//   h.clear()             a load: both stacks and any gesture are emptied
//   h.canUndo, h.canRedo, h.size, h.redoSize, h.inGesture, h.limit

const NONE = Symbol("no gesture");

export function createHistory(options = {}) {
  const o = typeof options === "number" ? { limit: options } : options ?? {};
  const limit = Math.max(1, Math.floor(Number(o.limit ?? 200)) || 1), same = typeof o.same === "function" ? o.same : Object.is;
  let past = [], future = [], pending = NONE;
  const push = (before) => { past.push(before); if (past.length > limit) past.splice(0, past.length - limit); future = []; };
  const record = (before, after) => { if (same(before, after)) return false; push(before); return true; };
  return {
    push,
    record,
    begin(before) { if (pending === NONE) pending = before; },
    end(after) { if (pending === NONE) return false; const b = pending; pending = NONE; return record(b, after); },
    cancel() { if (pending === NONE) return undefined; const b = pending; pending = NONE; return b; },
    undo(current) {
      if (pending !== NONE) { const b = pending; pending = NONE; return b; }
      if (!past.length) return null;
      future.push(current);
      return past.pop();
    },
    redo(current) { if (pending !== NONE || !future.length) return null; past.push(current); return future.pop(); },
    clear() { past = []; future = []; pending = NONE; },
    get canUndo() { return past.length > 0 || pending !== NONE; },
    get canRedo() { return future.length > 0; },
    get size() { return past.length; },
    get redoSize() { return future.length; },
    get inGesture() { return pending !== NONE; },
    limit,
  };
}
