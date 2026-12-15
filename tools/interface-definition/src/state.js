// Session state of the Interface Definition tool: the interface set (design-interfaces/0.1), Undo and autosave. No DOM.
// All rules live in tools/shared/src/design/; this file only holds the value, the history and the storage.
//
//   const s = createSession({ storage, key, onFail, legacy })
//     key      autosave key; none: nothing is kept        legacy() -> [text]  old Block Diagram autosaves to move arrow props from
//   s.doc  s.message  s.canUndo  s.canRedo  s.pending ({ choices: [{ text }] } while two old autosaves differ, else null)
//   s.addInterface({ type, from, to, ... }) -> id         s.editInterface(id, patch)   (a first type fills its common properties)
//   s.removeInterface(id)   s.addProperty(id, { name }) -> id   s.editProperty(id, pid, patch)   s.removeProperty(id, pid)
//   s.setContext({ requirements?, diagram? })  what is known of the other tools; none given = severed, nothing is checked against it
//   s.flags()  s.name(id)  s.chooseLegacy(index | null)  s.undo()  s.redo()  s.load(text)  s.save()  s.subscribe(fn(kind)) kind: "text" | "structure"
// Every document change is one Undo step. A text edit tells listeners "text" so they need not redraw the form.
import { STRINGS as S } from "./strings.js";
import { fill } from "./fill.js";
import { typeInfo } from "./types.js";
import { createHistory } from "../../shared/src/history.js";
import { createStore } from "../../shared/src/editor/store.js";
import { addInterface, addProperty, interfaceName, newInterfaceSet, problems, readDiagram, removeInterface } from "../../shared/src/design/index.js";
import { arrowsDiffer, fromArrows, interfaceFlags, removeProperty, setInterface, setProperty } from "../../shared/src/design/interface.js";

export const STORAGE_NAME = "interfaces";

const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };

export function createSession({ storage, key, onFail, legacy } = {}) {
  const store = createStore({ key, storage, onFail });
  const history = createHistory({ limit: 200, encode: JSON.stringify, decode: JSON.parse });
  const listeners = new Set();
  let doc = newInterfaceSet(), say = "", context = {}, pending = null;

  const own = parse(store.read());
  if (own && !problems(own).length) doc = own;
  else if (legacy) {
    const found = legacy().map(parse).filter((d) => readDiagram(d)?.arrows.some((a) => Object.keys(a.props).length));
    const first = found[0];
    if (first && found.every((d) => !arrowsDiffer(first, d))) doc = fromArrows(first).set;
    else if (found.length) pending = { choices: found.map((d) => ({ text: JSON.stringify(readDiagram(d).arrows.map((a) => a.props)), diagram: d })) };
  }

  const changed = (kind, msg) => {
    if (msg !== undefined) say = msg;
    store.schedule(() => JSON.stringify(doc));
    for (const fn of [...listeners]) fn(kind);
  };
  const edit = (next, kind, msg) => { history.push(doc); doc = next; changed(kind, msg); };
  const must = (id) => { if (!doc.interfaces.some((i) => i.id === id)) throw new Error(`no interface "${id}"`); };

  return {
    get doc() { return doc; },
    get message() { return say; },
    get canUndo() { return history.canUndo; },
    get canRedo() { return history.canRedo; },
    get pending() { return pending; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    flush() { store.flush(); },
    attach: (w, d) => store.attach(w, d),
    setContext(next) { context = next ?? {}; for (const fn of [...listeners]) fn("structure"); },
    get context() { return context; },
    flags() { return interfaceFlags(doc, { requirements: context.requirements, diagram: context.diagram }); },
    name(id) { return interfaceName(doc.interfaces.find((i) => i.id === id), context.diagram ? readDiagram(context.diagram) : null); },

    addInterface(init = {}) {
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
    removeInterface(id) { must(id); edit(removeInterface(doc, id), "structure", fill(S.removed, { id })); },
    addProperty(id, init = {}) {
      must(id);
      const r = addProperty(doc, id, init);
      edit(r.set, "structure");
      return r.id;
    },
    editProperty(id, pid, patch) { edit(setProperty(doc, id, pid, patch), "text"); },
    removeProperty(id, pid) { edit(removeProperty(doc, id, pid), "structure"); },

    chooseLegacy(index) {
      const choice = index == null ? null : pending?.choices[index];
      pending = null;
      if (choice) doc = fromArrows(choice.diagram).set;
      changed("structure", choice ? S.legacyUsed : S.legacyDeclined);
    },
    undo() { const prev = history.undo(doc); if (!prev) return false; doc = prev; changed("structure", S.undone); return true; },
    redo() { const next = history.redo(doc); if (!next) return false; doc = next; changed("structure", S.redone); return true; },
    load(text) {
      const next = parse(text), bad = problems(next);
      if (bad.length) throw new Error(bad[0]);
      history.push(doc); doc = next; changed("structure", S.loaded);
    },
    save() { return JSON.stringify(doc, null, 2); },
  };
}
