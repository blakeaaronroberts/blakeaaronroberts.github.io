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
import { S, fill } from "./strings.js";
import { createHistory } from "../../shared/src/history.js";
import { createStore } from "../../shared/src/editor/store.js";
import { newDocument, newCustomer, newER, nextId, toJson, VERSION, OPENERS, groupsOf, crIdsOf, approvalWarnings } from "./model.js";
import { statementOf } from "./parts.js";
import { migrate, parseDocument } from "./migrate.js";
import { check } from "./check.js";

export const STORAGE_NAME = "requirements";
export const STORE_VERSION = VERSION;   // autosave envelope: { version, doc }; version 1 envelopes are read and migrated

const OPENER_IDS = OPENERS.map((o) => o.id);
const EDITABLE = ["customerId", "customerIds", "statement", "opener", "verification", "type", "parts", "approval"];

/** A document with Undo, autosave and listeners. `key` null keeps nothing; `onFail` is called when storage refuses a write. */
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
  const hasCustomers = (ids) => Array.isArray(ids) && ids.every((id) => hasCustomer(id));
  // A patch with parts derives the statement and opener; one with customerIds keeps customerId as the first.
  const derive = (p) => {
    const out = { ...p };
    if (Array.isArray(out.parts) && out.parts.length) {
      out.statement = statementOf(out.parts);
      const o = out.parts.find((x) => x.kind === "opener");
      if (o) out.opener = o.id; else if ("opener" in out || "parts" in out) out.opener = check(out.statement).opener;
    }
    if (Array.isArray(out.customerIds)) out.customerId = out.customerIds[0] ?? null;
    return out;
  };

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
      edit({ ...doc, customers: [...doc.customers, newCustomer(id, String(text))] }, fill(S.added, { id }));
      return id;
    },
    editCustomer(id, text) {
      if (!doc.customers.some((c) => c.id === id)) return false;
      edit({ ...doc, customers: doc.customers.map((c) => (c.id === id ? { ...c, text: String(text) } : c)) }, fill(S.saved, { id }));
      return true;
    },
    removeCustomer(id) {
      if (!doc.customers.some((c) => c.id === id)) return false;
      edit({ ...doc, customers: doc.customers.filter((c) => c.id !== id),
        requirements: doc.requirements.map((r) => {
          if (!crIdsOf(r).includes(id)) return r;
          const ids = crIdsOf(r).filter((x) => x !== id), next = { ...r, customerId: ids[0] ?? null };
          if (Array.isArray(r.customerIds)) next.customerIds = ids;
          return next;
        }) }, fill(S.deleted, { id }));
      return true;
    },

    // Never blocked by the checker; an empty statement or an unknown customer is the only refusal.
    addER(input = {}) {
      const p = derive(input);
      const { customerId = null, customerIds, opener = null, verification, type, parts, approval } = p;
      const text = String(p.statement ?? "").trim();
      if (!text || !hasCustomer(customerId) || (customerIds != null && !hasCustomers(customerIds)) || (opener != null && !OPENER_IDS.includes(opener))) return null;
      const id = nextId("R", doc.requirements);
      edit({ ...doc, requirements: [...doc.requirements, newER(id, { customerId, customerIds, statement: text, opener, verification, type, parts, approval })] }, fill(S.added, { id }));
      return id;
    },
    editER(id, patch = {}) {
      const r = doc.requirements.find((x) => x.id === id);
      if (!r) return false;
      const next = { ...r };
      const p = derive(patch);
      for (const k of EDITABLE) if (k in p) next[k] = p[k];
      if (next.approval == null) delete next.approval;
      if (typeof next.statement !== "string" || !next.statement.trim() || !hasCustomer(next.customerId) || (next.customerIds != null && !hasCustomers(next.customerIds)) || (next.opener != null && !OPENER_IDS.includes(next.opener))) return false;
      next.statement = next.statement.trim();
      edit({ ...doc, requirements: doc.requirements.map((x) => (x.id === id ? next : x)) }, fill(S.saved, { id }));
      return true;
    },
    // Warn only: approval is recorded even with open items; the warnings come back. null clears it.
    setApproval(id, approval) {
      const r = doc.requirements.find((x) => x.id === id);
      if (!r) return { ok: false, warnings: [] };
      const next = { ...r };
      if (approval) next.approval = { by: String(approval.by ?? ""), date: String(approval.date ?? "") }; else delete next.approval;
      const warnings = approval ? approvalWarnings(next) : [];
      edit({ ...doc, requirements: doc.requirements.map((x) => (x.id === id ? next : x)) }, warnings.length ? fill(S.approvalWarn, { list: warnings.join(" ") }) : fill(S.saved, { id }));
      return { ok: true, warnings };
    },
    removeER(id) {
      if (!doc.requirements.some((r) => r.id === id)) return false;
      edit({ ...doc, requirements: doc.requirements.filter((r) => r.id !== id) }, fill(S.deleted, { id }));
      return true;
    },

    groups() { return groupsOf(doc); },
    check(statement, ctx) { return check(statement, ctx); },

    undo() { const prev = history.undo(doc); if (!prev) return false; doc = prev; changed(S.undone); return true; },
    redo() { const next = history.redo(doc); if (!next) return false; doc = next; changed(S.redone); return true; },
    setTitle(t) { edit({ ...doc, title: String(t) }); },
    load(text) { const next = parseDocument(text); history.push(doc); doc = next; changed(S.loaded); },
    save() { return toJson(doc); },
  };
}
