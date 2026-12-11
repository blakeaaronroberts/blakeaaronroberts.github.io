// Session state of the Engineering Requirement tool, v2 model (ER6.3): the document, undo and autosave. No DOM.
//
//   const s = createSession({ storage, key })   storage: () => Storage (default localStorage); key: none = nothing kept
//   s.doc                                        v2 document: { version, title, customers, requirements } (see model.js)
//   s.addCustomer(text) -> id   s.editCustomer(id, text)   s.removeCustomer(id)   removing keeps its ERs, now ungrouped
//   s.addER({customerId, statement, opener, verification, type}) -> id | null (empty statement or unknown customer)
//   s.editER(id, patch) -> bool   s.removeER(id) -> bool   patch may move an ER to another customer (customerId null = ungrouped)
//   s.groups()   [{customer|null, ers}] customers in order, then the ungrouped bucket (only if it has ERs)
//   s.check(statement)                           live checker result (check.js)
//   s.undo()  s.redo()  s.load(text)  s.save()  s.setTitle(t)  s.subscribe(fn) -> unsubscribe
// Every document change is one Undo step. Autosave is { version: 2, doc }; a v1 autosave is migrated (keeping `_legacy`).
import { createHistory } from "../../shared/src/history.js";
import { createStore } from "../../shared/src/editor/store.js";
import { newDocument, newCustomer, newER, nextId, toJson, VERSION, OPENERS } from "./model.js";
import { migrate, parseDocument } from "./migrate.js";
import { check } from "./check.js";

export const STORAGE_NAME = "requirements";
export const STORE_VERSION = VERSION;   // autosave envelope: { version, doc }; version 1 envelopes are read and migrated

const OPENER_IDS = OPENERS.map((o) => o.id);
const EDITABLE = ["customerId", "statement", "opener", "verification", "type"];

export function createSession({ storage, key, onFail } = {}) {
  const store = createStore({ key, storage, onFail });
  const history = createHistory({ limit: 200, encode: JSON.stringify, decode: JSON.parse });
  const listeners = new Set();
  let doc = newDocument(), say = "";

  const restore = () => {
    const raw = store.read();
    if (!raw) return;
    try {
      const env = JSON.parse(raw);
      if (env.version !== 1 && env.version !== VERSION) return;
      doc = migrate(env.doc);
    } catch { /* unreadable autosave: start empty */ }
  };
  restore();

  const changed = (msg) => {
    if (msg !== undefined) say = msg;
    store.schedule(() => JSON.stringify({ version: STORE_VERSION, doc }));
    for (const fn of [...listeners]) fn();
  };
  const edit = (next, msg) => { history.push(doc); doc = next; changed(msg); };
  const hasCustomer = (id) => id == null || doc.customers.some((c) => c.id === id);

  return {
    get doc() { return doc; },
    get message() { return say; },
    get canUndo() { return history.canUndo; },
    get canRedo() { return history.canRedo; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    flush() { store.flush(); },
    attach: (w, d) => store.attach(w, d),

    addCustomer(text = "") {
      const id = nextId("C", doc.customers);
      edit({ ...doc, customers: [...doc.customers, newCustomer(id, String(text))] }, `Added ${id}.`);
      return id;
    },
    editCustomer(id, text) {
      if (!doc.customers.some((c) => c.id === id)) return false;
      edit({ ...doc, customers: doc.customers.map((c) => (c.id === id ? { ...c, text: String(text) } : c)) }, `Saved ${id}.`);
      return true;
    },
    removeCustomer(id) {
      if (!doc.customers.some((c) => c.id === id)) return false;
      edit({ ...doc, customers: doc.customers.filter((c) => c.id !== id),
        requirements: doc.requirements.map((r) => (r.customerId === id ? { ...r, customerId: null } : r)) }, `Deleted ${id}.`);
      return true;
    },

    // Never blocked by the checker; an empty statement or an unknown customer is the only refusal.
    addER({ customerId = null, statement = "", opener = null, verification, type } = {}) {
      const text = String(statement).trim();
      if (!text || !hasCustomer(customerId) || (opener != null && !OPENER_IDS.includes(opener))) return null;
      const id = nextId("R", doc.requirements);
      edit({ ...doc, requirements: [...doc.requirements, newER(id, { customerId, statement: text, opener, verification, type })] }, `Added ${id}.`);
      return id;
    },
    editER(id, patch = {}) {
      const r = doc.requirements.find((x) => x.id === id);
      if (!r) return false;
      const next = { ...r };
      for (const k of EDITABLE) if (k in patch) next[k] = patch[k];
      if (typeof next.statement !== "string" || !next.statement.trim() || !hasCustomer(next.customerId) || (next.opener != null && !OPENER_IDS.includes(next.opener))) return false;
      next.statement = next.statement.trim();
      edit({ ...doc, requirements: doc.requirements.map((x) => (x.id === id ? next : x)) }, `Saved ${id}.`);
      return true;
    },
    removeER(id) {
      if (!doc.requirements.some((r) => r.id === id)) return false;
      edit({ ...doc, requirements: doc.requirements.filter((r) => r.id !== id) }, `Deleted ${id}.`);
      return true;
    },

    groups() {
      const out = doc.customers.map((c) => ({ customer: c, ers: doc.requirements.filter((r) => r.customerId === c.id) }));
      const loose = doc.requirements.filter((r) => r.customerId == null);
      if (loose.length) out.push({ customer: null, ers: loose });
      return out;
    },
    check(statement) { return check(statement); },

    undo() { const prev = history.undo(doc); if (!prev) return false; doc = prev; changed("Undone."); return true; },
    redo() { const next = history.redo(doc); if (!next) return false; doc = next; changed("Redone."); return true; },
    setTitle(t) { edit({ ...doc, title: String(t) }); },
    load(text) { const next = parseDocument(text); history.push(doc); doc = next; changed("Loaded."); },
    save() { return toJson(doc); },
  };
}
