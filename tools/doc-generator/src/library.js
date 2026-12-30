// "My outlines" (DG2.4): the person's saved outlines, kept in this browser. No DOM.
//   Storage: one key holding { version: 1, outlines: [{ id, name, version, outline, updated }] }. Read again before every change, so
//   two tabs do not drop each other's entries; the same entry changed in both is last write wins. An envelope of another version, or
//   unreadable text, is never overwritten.
//   const lib = createLibrary({ key, storage, now })   key: none = kept for this visit only
//   lib.list()  lib.get(id)  lib.save(outline)  lib.add(outline)  lib.rename(id, name)  lib.duplicate(id)  lib.remove(id)
//   Changes return { id, outline, error }.
import { S, fill } from "./strings.js";
import { projectSlug } from "../../shared/src/projectname.js";
import { outlineProblems } from "./outline.js";
import { cleanOutline } from "./outline-io.js";

export const LIBRARY_VERSION = 1;
const FOREIGN = S.problem.libraryForeign;
const FULL = S.problem.libraryFull;
const GONE = S.problem.libraryGone;

/** The "My outlines" list. `key` null keeps it in memory only. Methods are listed in the header. */
export function createLibrary({ key, storage = () => globalThis.localStorage, now = () => Date.now() } = {}) {
  let memory = null;
  const store = () => (key ? storage() : { getItem: () => memory, setItem: (_, v) => { memory = v; } });
  /** The stored entries, or null when they must not be touched. */
  const read = () => {
    try {
      const raw = store()?.getItem(key) ?? null;
      if (raw === null) return [];
      const env = JSON.parse(raw);
      return env?.version === LIBRARY_VERSION && Array.isArray(env.outlines) ? env.outlines : null;
    } catch { return null; }
  };
  const usable = (e) => !!e && typeof e.id === "string" && outlineProblems(e.outline).length === 0;
  const view = (e) => ({ id: e.id, name: e.outline.name, version: e.version, updated: e.updated, outline: cleanOutline(e.outline) });
  const fail = (error) => ({ id: null, outline: null, error });
  const change = (fn) => {
    const all = read();
    if (!all) return fail(FOREIGN);
    const r = fn(all);
    if (r.error) return fail(r.error);
    try { store().setItem(key, JSON.stringify({ version: LIBRARY_VERSION, outlines: r.all })); } catch { return fail(FULL); }
    return { id: r.id, outline: r.outline ?? null, error: null };
  };
  const freeId = (all, outline) => {
    const base = /^u-[A-Za-z0-9_-]+$/.test(outline.id) ? outline.id : `u-${projectSlug(outline.name)}`;
    let id = base, n = 1;
    while (all.some((e) => e?.id === id)) id = `${base}-${++n}`;
    return id;
  };
  /** Put `outline` under `id` (replacing that entry, or appending), at `version`. */
  const put = (all, id, outline, version) => {
    const o = { ...cleanOutline(outline), id, version };
    const entry = { id, name: o.name, version, outline: o, updated: now() };
    const i = all.findIndex((e) => e?.id === id);
    return { all: i < 0 ? [...all, entry] : all.map((e, k) => (k === i ? entry : e)), id, outline: o };
  };
  const checked = (outline, fn) => { const p = outlineProblems(outline); return p.length ? fail(p[0]) : change(fn); };
  const find = (all, id) => all.find((e) => e?.id === id && usable(e));
  const list = () => (read() ?? []).filter(usable).map(view);

  return {
    list,
    get: (id) => list().find((e) => e.id === id) ?? null,
    /** Update the entry with this outline's id (the version goes up), else add one. */
    save: (outline) => checked(outline, (all) => {
      const old = find(all, outline.id);
      return old ? put(all, old.id, outline, Math.max(old.version ?? 1, outline.version ?? 1) + 1) : put(all, freeId(all, outline), outline, outline.version ?? 1);
    }),
    /** Always a new entry (import). */
    add: (outline) => checked(outline, (all) => put(all, freeId(all, outline), outline, outline.version ?? 1)),
    rename: (id, name) => change((all) => {
      const e = find(all, id);
      if (!e) return { error: GONE };
      if (!String(name ?? "").trim()) return { error: S.problem.needsName };
      return put(all, id, { ...e.outline, name: String(name) }, (e.version ?? 1) + 1);
    }),
    duplicate: (id) => change((all) => {
      const e = find(all, id);
      if (!e) return { error: GONE };
      const copy = { ...e.outline, name: fill(S.copyName, { name: e.outline.name }) };
      return put(all, freeId(all, { ...copy, id: "" }), copy, 1);
    }),
    remove: (id) => change((all) => ({ all: all.filter((e) => e?.id !== id), id })),
  };
}
