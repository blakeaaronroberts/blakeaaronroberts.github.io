// Session state of the Interface Definition tool: the interface set (design-interfaces/0.1), Undo and autosave. No DOM.
// All rules live in tools/shared/src/design/; this file only holds the value, the history and the storage.
//
//   const s = createSession({ storage, key, onFail, legacy })
//     key      autosave key; none: nothing is kept        legacy() -> [text]  old Block Diagram autosaves to move arrow props from
//   s.doc  s.message  s.canUndo  s.canRedo  s.pending ({ choices: [{ text }] } while two old autosaves differ, else null)
//   s.addInterface({ type, from, to, ... }) -> id         s.editInterface(id, patch)   (a first type fills its common properties)
//   s.commitInterface(id|null, fields) -> id   the builder's Add or Save: ends, type, ERs and all properties in one Undo step
//   s.removeInterface(id)   s.addProperty(id, { name }) -> id   s.editProperty(id, pid, patch)   s.removeProperty(id, pid)
//   s.setContext({ requirements?, diagram? })  what is known of the other tools; none given = severed, nothing is checked against it
//   s.sync()   take in what the Block Diagram or another tab wrote to the same key (merge.js); it runs before every edit and every save
//   s.flags()  s.name(id)  s.chooseLegacy(index | null)  s.undo()  s.redo()  s.load(text)  s.save()  s.subscribe(fn(kind)) kind: "text" | "structure"
// Every document change is one Undo step. A text edit tells listeners "text" so they need not redraw the form.
import { STRINGS as S } from "./strings.js";
import { fill } from "./fill.js";
import { typeInfo } from "./types.js";
import { createHistory } from "../../shared/src/history.js";
import { createStore } from "../../shared/src/editor/store.js";
import { addInterface, addProperty, interfaceName, newInterfaceSet, problems, readDiagram, removeInterface } from "../../shared/src/design/index.js";
import { joinSet, rebaseSet, setChanged } from "../../shared/src/design/merge.js";
import { arrowsDiffer, fromArrows, interfaceFlags, removeProperty, setInterface, setProperty } from "../../shared/src/design/interface.js";

export const STORAGE_NAME = "interfaces";

const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };

/**
 * A document with Undo, autosave and listeners. `key` null keeps nothing; `onFail` is called when storage refuses a write;
 * `legacy` returns older autosave texts to move over once.
 */
export function createSession({ storage, key, onFail, legacy } = {}) {
  const store = createStore({ key, storage, onFail, onWrite: (ok) => { if (ok) { base = writing; seen = JSON.stringify(base); setChanged(key, self); } } });
  const history = createHistory({ limit: 200, encode: JSON.stringify, decode: JSON.parse });
  const listeners = new Set();
  let doc = newInterfaceSet(), say = "", context = {}, pending = null;
  let base = doc, seen = null, writing = doc;   // the last set that was in storage as we know it, its text, and the one being written

  const own = parse(store.read());
  if (own && !problems(own).length) { doc = base = own; seen = JSON.stringify(own); }
  else if (legacy) {
    const found = legacy().map(parse).filter((d) => readDiagram(d)?.arrows.some((a) => Object.keys(a.props).length));
    const first = found[0];
    if (first && found.every((d) => !arrowsDiffer(first, d))) doc = fromArrows(first).set;
    else if (found.length) pending = { choices: found.map((d) => ({ text: JSON.stringify(readDiagram(d).arrows.map((a) => a.props)), diagram: d })) };
  }

  const tell = (kind) => { for (const fn of [...listeners]) fn(kind); };
  function sync() {
    const text = store.read();
    if (text === null || text === seen) return false;
    const theirs = parse(text);
    if (problems(theirs).length) return false;
    const { past, future } = history.stash(), steps = [...past, ...future].map((t) => JSON.parse(t));
    const r = rebaseSet(base, theirs, doc, steps), next = steps.map((d) => JSON.stringify(r.apply(d)));
    history.restore({ past: next.slice(0, past.length), future: next.slice(past.length) });
    doc = r.set; base = theirs; seen = text; say = "";
    tell("structure");
    return true;
  }
  const save = () => store.schedule(() => { sync(); writing = doc; return JSON.stringify(doc); });
  const self = { flush: () => store.flush(), changed: sync };
  const changed = (kind, msg) => { if (msg !== undefined) say = msg; save(); tell(kind); };
  if (doc !== base) save();   // moved over from an old diagram: the Block Diagram must see it
  const edit = (next, kind, msg) => { history.push(doc); doc = next; changed(kind, msg); };
  const keepSeq = (d) => ({ ...d, seq: Math.max(d.seq ?? 0, doc.seq ?? 0) });   // Undo gives no id out again: an arrow may hold it
  const must = (id) => { sync(); if (!doc.interfaces.some((i) => i.id === id)) throw new Error(`no interface "${id}"`); };

  return {
    get doc() { return doc; },
    get message() { return say; },
    get canUndo() { return history.canUndo; },
    get canRedo() { return history.canRedo; },
    get pending() { return pending; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    flush() { store.flush(); },
    sync,
    /** Autosave on leaving, and hear the other editors of this set: in this page, and in another tab (the storage event). */
    attach(w, d) {
      const stop = store.attach(w, d), leave = key ? joinSet(key, self) : () => {};
      const onStorage = (e) => { if (key && e.key === key) sync(); };
      w?.addEventListener("storage", onStorage);
      return () => { stop(); leave(); w?.removeEventListener("storage", onStorage); };
    },
    setContext(next) { context = next ?? {}; for (const fn of [...listeners]) fn("structure"); },
    get context() { return context; },
    flags() { return interfaceFlags(doc, { requirements: context.requirements, diagram: context.diagram }); },
    name(id) { return interfaceName(doc.interfaces.find((i) => i.id === id), context.diagram ? readDiagram(context.diagram) : null); },

    addInterface(init = {}) {
      sync();
      const r = addInterface(doc, init);
      edit(r.set, "structure", fill(S.added, { id: r.id }));
      return r.id;
    },
    editInterface(id, patch) {
      must(id);
      const was = doc.interfaces.find((i) => i.id === id);
      let next = setInterface(doc, id, patch);
      const fresh = patch.type && !was.type && !was.properties.length && typeInfo(patch.type);
      for (const c of fresh ? fresh.common : []) next = addProperty(next, id, { name: c.name }).set;
      edit(next, fresh || "from" in patch || "to" in patch ? "structure" : "text");
    },
    // IF5: the builder's Add or Save, one Undo step. fields: { from, to, fromLabel, toLabel, type, erIds, properties: [{ id?, name, value, why, how }] }.
    // id null adds a new interface; a property with a known id keeps it (and its checks), the rest get new ids.
    commitInterface(id, fields) {
      if (id) must(id); else sync();
      let next = doc, nid = id;
      if (!id) { const r = addInterface(doc, {}); next = r.set; nid = r.id; }
      const { properties = [], ...ends } = fields;
      next = setInterface(next, nid, ends);
      const cur = next.interfaces.find((i) => i.id === nid);
      let seq = Math.max(cur.pseq ?? 0, ...cur.properties.map((p) => parseInt(p.id.slice(1), 10) || 0));
      const rows = properties.map((p) => {
        const old = p.id && cur.properties.find((c) => c.id === p.id);
        const base = old ?? { id: `P${++seq}`, checks: {} };
        return { ...base, name: p.name ?? "", value: p.value ?? "", why: p.why ?? null, how: p.how ?? null };
      });
      next = { ...next, interfaces: next.interfaces.map((i) => (i.id === nid ? { ...i, properties: rows, pseq: seq } : i)) };
      edit(next, "structure", fill(id ? S.saved : S.added, { id: nid }));
      return nid;
    },
    removeInterface(id) { must(id); edit(removeInterface(doc, id), "structure", fill(S.removed, { id })); },
    addProperty(id, init = {}) {
      must(id);
      const r = addProperty(doc, id, init);
      edit(r.set, "structure");
      return r.id;
    },
    editProperty(id, pid, patch) { sync(); edit(setProperty(doc, id, pid, patch), "text"); },
    removeProperty(id, pid) { sync(); edit(removeProperty(doc, id, pid), "structure"); },

    chooseLegacy(index) {
      const choice = index == null ? null : pending?.choices[index];
      pending = null;
      if (choice) doc = fromArrows(choice.diagram, doc).set;
      changed("structure", choice ? S.legacyUsed : S.legacyDeclined);
    },
    undo() { sync(); const prev = history.undo(doc); if (!prev) return false; doc = keepSeq(prev); changed("structure", S.undone); return true; },
    redo() { sync(); const next = history.redo(doc); if (!next) return false; doc = keepSeq(next); changed("structure", S.redone); return true; },
    load(text) {
      const next = parse(text), bad = problems(next);
      if (bad.length) throw new Error(bad[0]);
      sync(); history.push(doc); doc = next; changed("structure", S.loaded);
    },
    save() { return JSON.stringify(doc, null, 2); },
  };
}
