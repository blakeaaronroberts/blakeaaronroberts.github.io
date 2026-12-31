// The figure library (SLIDES2 S2d): figures made in one tool and reused in a deck, kept in IndexedDB. No DOM at import.
//
//   const lib = openLibrary()                     // { own: true } for a disconnected tool; ?embed pages get their own store anyway
//   await lib.put({ name, kind, source, svg })    // kind: "circuit" | "wavedrom" | "svg"; returns the record, with hash and updated
//   await lib.put(figure, { keep: true })         // default names: a different figure under the name stays, this one gets name_2, ...
//   await lib.list()   await lib.get(kind, name)   await lib.remove(kind, name)
//   await lib.getState(key)   await lib.setState(key, value)    // a tool's own files, kept across reloads
//
// Without IndexedDB (tests, or storage refused) the same calls work in memory.

import { embedded, embedStorage } from "./embed.js";

export const LIBRARY_DB = "figure-library-v1";
const STORES = ["figures", "state"];

/** A name as it is stored: usable as a file name and as a `source:` of a figure block. */
export const cleanName = (name) => String(name ?? "").trim().replace(/\.json$/i, "").replace(/[^A-Za-z0-9_.-]+/g, "_");

export const hashOf = async (text) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, "0")).join("");

function memory() {
  const maps = { figures: new Map(), state: new Map() };
  return {
    get: async (s, k) => structuredClone(maps[s].get(k)),
    put: async (s, k, v) => { maps[s].set(k, structuredClone(v)); },
    delete: async (s, k) => { maps[s].delete(k); },
    all: async (s) => [...maps[s].values()].map((v) => structuredClone(v)),
  };
}

function indexed(factory, name) {
  let db = null;
  const open = () => (db ??= new Promise((ok, fail) => {
    const req = factory.open(name, 1);
    req.onupgradeneeded = () => { for (const s of STORES) req.result.createObjectStore(s); };
    req.onsuccess = () => { req.result.onversionchange = () => { req.result.close(); db = null; }; ok(req.result); };
    req.onerror = () => { db = null; fail(req.error); };
  }));
  const run = async (s, mode, act) => {
    const tx = (await open()).transaction(s, mode), req = act(tx.objectStore(s));
    return new Promise((ok, fail) => { tx.oncomplete = () => ok(req.result); tx.onerror = tx.onabort = () => fail(tx.error); });
  };
  return {
    get: (s, k) => run(s, "readonly", (o) => o.get(k)),
    put: (s, k, v) => run(s, "readwrite", (o) => o.put(v, k)),
    delete: (s, k) => run(s, "readwrite", (o) => o.delete(k)),
    all: (s) => run(s, "readonly", (o) => o.getAll()),
  };
}

export function openLibrary({ own = false, win = globalThis, indexedDB = globalThis.indexedDB } = {}) {
  const database = own || embedded(win) ? embedStorage(LIBRARY_DB) : LIBRARY_DB;
  const db = indexedDB ? indexed(indexedDB, database) : memory();
  const key = (kind, name) => `${kind}:${cleanName(name)}`;
  return {
    database,
    async put({ name, kind, source = "", svg = "" }, { keep = false } = {}) {
      if (!cleanName(name) || !kind) throw new Error("A figure needs a name and a kind.");
      const hash = await hashOf(`${source}\n${svg}`), base = cleanName(name);
      // The same figure: the same source, or for a picture-only figure the same picture.
      const other = (old) => old && (source ? old.source !== source : old.svg !== svg);
      let free = base;
      for (let n = 2; keep && other(await db.get("figures", key(kind, free))); n++) free = `${base}_${n}`;
      const record = { name: free, kind, source, svg, hash, updated: Date.now() };
      await db.put("figures", key(kind, free), record);
      return record;
    },
    get: async (kind, name) => (await db.get("figures", key(kind, name))) ?? null,
    list: async () => (await db.all("figures")).sort((a, b) => a.name.localeCompare(b.name) || a.kind.localeCompare(b.kind)),
    remove: (kind, name) => db.delete("figures", key(kind, name)),
    getState: async (k) => (await db.get("state", k)) ?? null,
    setState: (k, v) => db.put("state", k, v),
  };
}
