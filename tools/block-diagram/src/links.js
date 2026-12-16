// Where the Block Diagram finds the interface set to link arrows to (BUG18h). The set belongs to the Interface Definition tool;
// this file only reads and writes its autosave, so the diagram works without it (embedded alone: no store, no dropdown).
//   store = { read() -> interface set | null, write(set) }
import { problems } from "../../shared/src/design/schema.js";

/** The Interface Definition tool's autosave key. */
export const INTERFACES_KEY = "interface-definition/interfaces";

const parse = (t) => { try { const o = JSON.parse(t); return problems(o).length ? null : o; } catch { return null; } };

/** The set kept in browser storage (`storage()` gives a Storage or null). An unreadable save reads as null. */
export function storageInterfaces(storage = () => globalThis.localStorage) {
  const s = () => { try { return storage(); } catch { return null; } };
  return {
    read() { try { return parse(s()?.getItem(INTERFACES_KEY)); } catch { return null; } },
    write(set) { try { s()?.setItem(INTERFACES_KEY, JSON.stringify(set)); } catch { /* storage refused: the link is still kept in the diagram */ } },
  };
}

/** A store held in memory (tests, and callers that keep the set themselves). */
export function memoryInterfaces(set) {
  let cur = set;
  return { read: () => cur, write: (s) => { cur = s; } };
}
