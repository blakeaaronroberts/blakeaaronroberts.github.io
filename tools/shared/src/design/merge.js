// Two editors of one interface set (BDHOT1 step 4): Interface Definition holds the set in memory, the Block Diagram edits it in
// storage. `rebaseSet` is pure. The small register below lets the editors open in one page see each other. No DOM, no storage.
const json = (v) => JSON.stringify(v);
const number = (id) => parseInt(String(id).slice(1), 10) || 0;
const top = (set) => Math.max(set.seq ?? 0, ...set.interfaces.map((i) => number(i.id)));

/**
 * What another editor did to the set (`base`, the last set both knew, to `theirs`), applied to our copy `ours`.
 * Interface by interface and field by field: a field only they changed is theirs, a field we changed too stays ours. An interface
 * they removed goes unless we changed it. An interface new on both sides under one id: ours gets a new id.
 * Returns { set, apply }; `apply(snapshot)` makes the same change to an Undo snapshot. `snapshots` are those, so no id clashes.
 */
export function rebaseSet(base, theirs, ours, snapshots = []) {
  const was = new Map(base.interfaces.map((i) => [i.id, i])), now = new Map(theirs.interfaces.map((i) => [i.id, i])), mine = new Map(ours.interfaces.map((i) => [i.id, i]));
  const added = theirs.interfaces.filter((i) => !was.has(i.id)), renamed = new Map();
  let seq = Math.max(...[base, theirs, ours, ...snapshots].map(top));
  const gone = new Set(base.interfaces.filter((i) => !now.has(i.id) && (!mine.has(i.id) || json(mine.get(i.id)) === json(i))).map((i) => i.id));
  const patch = new Map();   // id -> the fields that are theirs
  for (const [id, i] of now) {
    const old = was.get(id), cur = mine.get(id);
    if (!old) continue;
    const keys = [...new Set([...Object.keys(old), ...Object.keys(i)])].filter((k) => json(old[k]) !== json(i[k]) && (!cur || json(cur[k]) === json(old[k])));
    if (keys.length) patch.set(id, keys);
  }
  const rename = (i) => {
    const t = now.get(i.id);
    if (!t || was.has(i.id) || json(t) === json(i)) return i;
    if (!renamed.has(i.id)) renamed.set(i.id, `I${++seq}`);
    return { ...i, id: renamed.get(i.id) };
  };
  const apply = (set) => {
    const kept = set.interfaces.filter((i) => !gone.has(i.id)).map((i) => {
      if (!patch.has(i.id)) return rename(i);
      const next = { ...i }, t = now.get(i.id);
      for (const k of patch.get(i.id)) if (t[k] === undefined) delete next[k]; else next[k] = t[k];
      return next;
    });
    const have = new Set(kept.map((i) => i.id)), at = kept.findIndex((i) => !was.has(i.id)), fresh = added.filter((i) => !have.has(i.id));
    kept.splice(at < 0 ? kept.length : at, 0, ...fresh);
    return { ...set, interfaces: kept };
  };
  const done = (set) => { const r = apply(set); return { ...r, seq: Math.max(seq, top(r)) }; };
  const set = done(ours);
  return { set, apply: done };
}

// ---- the editors open in this page, by storage key ----
const open = new Map();

/** Join the editors of the set under `key`: `flush()` writes what is waiting, `changed()` hears that another wrote. Returns leave(). */
export function joinSet(key, editor) {
  if (!open.has(key)) open.set(key, new Set());
  open.get(key).add(editor);
  return () => { open.get(key)?.delete(editor); };
}
const others = (key, me) => [...(open.get(key) ?? [])].filter((e) => e !== me);
/** Before reading the stored set: the others write what they still hold. */
export const flushSet = (key, me = null) => { for (const e of others(key, me)) e.flush?.(); };
/** After writing it. */
export const setChanged = (key, me = null) => { for (const e of others(key, me)) e.changed?.(); };
