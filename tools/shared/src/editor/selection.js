// The shared selection: {kind: [ids]} over the kinds a tool declares. Pure: every operation returns a new selection and
// none changes its input. A tool declares its kinds once (`defineSelection(["elements", "wires", ...])`) and uses the
// operations it gets: none, total, only (a plain click), toggle (Shift+click), union (a box that adds), prune (after an
// edit or an Undo), has, equal. Ids are whatever the tool uses (strings, or label indexes).

/**
 * defineSelection(kinds) gives { kinds, none, total, has, only, toggle, union, prune, equal }.
 *  only(kind, id): that one item. toggle(sel, kind, id): add it, or take it out if it is in.
 *  union(a, b): every item in either, in a's order first. prune(sel, live): keep what `live[kind](id)` says exists.
 */
export function defineSelection(kinds) {
  if (!Array.isArray(kinds) || !kinds.length) throw new Error("defineSelection: give the kinds as a list");
  const list = Object.freeze([...kinds]);
  const none = () => Object.fromEntries(list.map((k) => [k, []]));
  const total = (sel) => list.reduce((n, k) => n + (sel[k]?.length ?? 0), 0);
  const has = (sel, kind, id) => !!sel[kind]?.includes(id);
  const only = (kind, id) => {
    if (!list.includes(kind)) throw new Error(`selection: unknown kind ${kind}`);
    return { ...none(), [kind]: [id] };
  };
  const toggle = (sel, kind, id) => {
    if (!list.includes(kind)) throw new Error(`selection: unknown kind ${kind}`);
    return { ...sel, [kind]: has(sel, kind, id) ? sel[kind].filter((x) => x !== id) : [...(sel[kind] ?? []), id] };
  };
  const union = (a, b) => Object.fromEntries(list.map((k) => [k, [...new Set([...(a[k] ?? []), ...(b[k] ?? [])])]]));
  const prune = (sel, live) => Object.fromEntries(list.map((k) => [k, (sel[k] ?? []).filter((id) => (live[k] ? live[k](id) : true))]));
  const equal = (a, b) => list.every((k) => {
    const x = a[k] ?? [], y = b[k] ?? [];
    return x.length === y.length && x.every((id, i) => id === y[i]);
  });
  return Object.freeze({ kinds: list, none, total, has, only, toggle, union, prune, equal });
}
