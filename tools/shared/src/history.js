// Undo and redo of whole values, shared by the tools (E3.1, Blake's decision 4 on 2026-12-03; the pattern of the
// simulator's SIM1.4 history, which may adopt this file in its own batch). Every edit returns a new value and none is
// changed in place, so the history keeps values, not diffs. Bounded. One entry per gesture. No DOM.
//
//   const h = createHistory({ limit = 200, same = Object.is, encode, decode })   (or createHistory(limit))
//                         encode/decode (default: none) store each value as encode(value) and give back decode(stored);
//                         the schematic editor passes JSON.stringify/JSON.parse so a snapshot can never change later.
//                         With a codec, values given back are new objects, so linkHistory's identity marks do not apply.
//   h.push(before)        record the value an edit is about to replace; a new edit clears redo
//   h.record(before, after)  push(before) only if the edit changed something (same(before, after) is false)
//   h.begin(before)       a gesture starts (a drag: many previews); a second begin inside it keeps the first value
//   h.end(after)          the gesture ends: one entry if it changed something
//   h.cancel()            the gesture is dropped: returns its start value to restore (undefined if none)
//   h.undo(current)       the value before the last edit (current goes to redo), or null; inside a gesture it drops
//                         the gesture and returns its start, with nothing added to redo
//   h.redo(current)       the value the last undo replaced (current goes back to undo), or null
//   h.clear()             a load: both stacks and any gesture are emptied
//   h.stash()             a copy of both stacks ({ past, future }, stored form), for restore; the history is unchanged
//   h.restore(state)      put back stacks from stash() (null: empty); any gesture is kept
//   h.canUndo, h.canRedo, h.size (= h.depth, the undo steps), h.redoSize, h.inGesture, h.limit

const NONE = Symbol("no gesture");

export function createHistory(options = {}) {
  const o = typeof options === "number" ? { limit: options } : options ?? {};
  const limit = Math.max(1, Math.floor(Number(o.limit ?? 200)) || 1), same = typeof o.same === "function" ? o.same : Object.is;
  const id = (v) => v, encode = typeof o.encode === "function" ? o.encode : id, decode = typeof o.decode === "function" ? o.decode : id;
  let past = [], future = [], pending = NONE;   // stored (encoded) values
  const store = (stored) => { past.push(stored); if (past.length > limit) past.splice(0, past.length - limit); future = []; };
  const push = (before) => store(encode(before));
  const record = (before, after) => { if (same(before, after)) return false; push(before); return true; };
  const take = () => { const b = pending; pending = NONE; return decode(b); };
  return {
    push,
    record,
    begin(before) { if (pending === NONE) pending = encode(before); },
    end(after) {
      if (pending === NONE) return false;
      const b = pending, before = take();
      if (same(before, after)) return false;
      store(b);
      return true;
    },
    cancel() { return pending === NONE ? undefined : take(); },
    undo(current) {
      if (pending !== NONE) return take();
      if (!past.length) return null;
      future.push(encode(current));
      return decode(past.pop());
    },
    redo(current) { if (pending !== NONE || !future.length) return null; past.push(encode(current)); return decode(future.pop()); },
    clear() { past = []; future = []; pending = NONE; },
    stash() { return { past: past.slice(), future: future.slice() }; },
    restore(state) { past = state?.past ? state.past.slice(-limit) : []; future = state?.future ? state.future.slice() : []; },
    get canUndo() { return past.length > 0 || pending !== NONE; },
    get canRedo() { return future.length > 0; },
    get size() { return past.length; },
    get depth() { return past.length; },
    get redoSize() { return future.length; },
    get inGesture() { return pending !== NONE; },
    limit,
  };
}

// FX3: a link between a history and another tool's history, for an edit that changes both (a timing lane renamed with its
// circuit net label). The edit is marked as the transition before -> after; undoing or redoing exactly that transition also
// calls the other tool's own undo or redo, so one Undo reverts both. Marks are by object identity, so a later edit that
// reuses the same value does not trigger it. No DOM.
//
//   const link = linkHistory(h, { undo: () => ..., redo: () => ... })
//   link.mark(before, after)   the edit just recorded with h.record(before, after) also changed the other tool
//   link.undo(current), link.redo(current)   as h.undo / h.redo, plus the other tool's undo or redo for a marked step
export function linkHistory(h, { undo = () => false, redo = () => false } = {}) {
  const marks = new WeakMap();
  const obj = (v) => v !== null && (typeof v === "object" || typeof v === "function");
  return {
    mark(before, after) { if (obj(before) && obj(after) && before !== after) marks.set(before, after); },
    undo(current) {
      const gesture = h.inGesture, prev = h.undo(current);
      if (prev !== null && !gesture && obj(prev) && marks.get(prev) === current) undo();
      return prev;
    },
    redo(current) {
      const next = h.redo(current);
      if (next !== null && obj(current) && marks.get(current) === next) redo();
      return next;
    },
  };
}
