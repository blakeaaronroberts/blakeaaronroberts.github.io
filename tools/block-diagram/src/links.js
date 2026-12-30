// Where the Block Diagram finds the interface set to link arrows to (BUG18h). The set belongs to the Interface Definition tool;
// this file only reads and writes its autosave, so the diagram works without it (embedded alone: no store, no dropdown).
//   store = { read() -> interface set | null, write(set) -> whether it was kept, fresh() -> true when nothing is saved yet, watch(fn) -> stop }
//   Interface Definition may be open in the same page: it writes what it holds before a read, and hears of a write (design/merge.js).
import { problems } from "../../shared/src/design/schema.js";
import { flushSet, joinSet, setChanged } from "../../shared/src/design/merge.js";

/** The Interface Definition tool's autosave key. */
export const INTERFACES_KEY = "interface-definition/interfaces";

const parse = (t) => { try { const o = JSON.parse(t); return problems(o).length ? null : o; } catch { return null; } };

/** The set kept in browser storage (`storage()` gives a Storage or null). An unreadable save reads as null. */
/** BUG27: the key under the same host prefix as the diagram's own ("figure-editor/block-diagram/" in the Workbench, "block-diagram/" alone). */
export const interfacesKeyFor = (storage) => (typeof storage === "string" && /(^|\/)block-diagram\/$/.test(storage) ? storage.replace(/block-diagram\/$/, "") + INTERFACES_KEY : INTERFACES_KEY);

export function storageInterfaces(storage = () => globalThis.localStorage, key = INTERFACES_KEY) {
  const s = () => { try { return storage(); } catch { return null; } };
  const listeners = new Set();
  let busy = false;
  const self = { changed() { if (!busy) for (const fn of [...listeners]) fn(); } };
  const text = () => { busy = true; try { flushSet(key, self); return s()?.getItem(key); } catch { return undefined; } finally { busy = false; } };
  return {
    read: () => parse(text()),
    /** Nothing saved yet (a set may be started); a save that cannot be read is not fresh, so it is never written over. */
    fresh: () => text() === null,
    write(set) {
      try { const box = s(); if (!box) return false; box.setItem(key, JSON.stringify(set)); } catch { return false; }
      setChanged(key, self);
      return true;
    },
    /** Hear that another editor in this page, or another tab, wrote the set. */
    watch(fn, win = globalThis.window) {
      const onStorage = (e) => { if (e.key === key) fn(); }, leave = joinSet(key, self);
      listeners.add(fn); win?.addEventListener?.("storage", onStorage);
      return () => { listeners.delete(fn); leave(); win?.removeEventListener?.("storage", onStorage); };
    },
  };
}

/** A store held in memory (tests, and callers that keep the set themselves). */
export function memoryInterfaces(set = null) {
  let cur = set;
  return { read: () => cur, fresh: () => cur === null, write: (s) => { cur = s; return true; }, watch: () => () => {} };
}
