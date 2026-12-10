// Session state of the Engineering Requirement tool: the document, the requirement being drafted, undo and autosave. No DOM.
//
//   const s = createSession({ storage, key })   storage: () => Storage (default localStorage); key: none = nothing kept
//   s.doc, s.draft, s.editingId                 the document, the draft being built or edited (null if none), its id when editing
//   s.startDraft(kind, categories)  s.setCategories(list)  s.setField(key, v)  s.setStatement(text)  s.resetStatement()
//   s.setSource({stakeholder, parentId})  s.setVerification({method, condition, substitute})  s.confirm(trait, bool)  s.setNotes(t)
//   s.statement()  s.checks()                   assembled text and live trait results for the draft
//   s.commit()  s.edit(id)  s.cancel()  s.remove(id)  s.refine(id)   each document change is one Undo step
//   s.undo()  s.redo()  s.load(text)  s.save()  s.rows()  s.setTitle(t)  s.setMaxVerifyDays(n)
//   s.subscribe(fn) -> unsubscribe              fn() after every change
import { createHistory } from "../../shared/src/history.js";
import { createStore } from "../../shared/src/editor/store.js";
import { newDocument, newRequirement, assembleStatement, fromJSON, toJSON, checkTraits, getKind, getCategory, TRAITS, VERSION } from "./core.js";

export const STORAGE_NAME = "requirements";
export const STORE_VERSION = 1;   // the autosave envelope: { version, doc }

const clone = (v) => JSON.parse(JSON.stringify(v));
const nextId = (doc) => `R${1 + Math.max(0, ...doc.requirements.map((r) => Number(/^R(\d+)$/.exec(r.id)?.[1] ?? 0)))}`;

export function createSession({ storage, key, onFail } = {}) {
  const store = createStore({ key, storage, onFail });
  const history = createHistory({ limit: 200, encode: JSON.stringify, decode: JSON.parse });
  const listeners = new Set();
  let doc = newDocument(), draft = null, editingId = null, say = "";

  const restore = () => {
    const raw = store.read();
    if (!raw) return;
    try {
      const env = JSON.parse(raw);
      if (env.version !== STORE_VERSION) return;
      doc = fromJSON(JSON.stringify(env.doc));
    } catch { /* unreadable autosave: start empty */ }
  };
  restore();

  const changed = (msg) => {
    if (msg !== undefined) say = msg;
    store.schedule(() => JSON.stringify({ version: STORE_VERSION, doc }));
    for (const fn of [...listeners]) fn();
  };
  // A document edit: push the old document for Undo, then replace it.
  const edit = (next, msg) => { history.push(doc); doc = next; changed(msg); };

  const s = {
    get doc() { return doc; },
    get draft() { return draft; },
    get editingId() { return editingId; },
    get message() { return say; },
    get canUndo() { return history.canUndo; },
    get canRedo() { return history.canRedo; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    flush() { store.flush(); },
    attach: (w, d) => store.attach(w, d),

    startDraft(kind, categories = []) {
      if (!getKind(kind)) throw new Error(`unknown kind ${kind}`);
      const cats = getKind(kind).categorised ? categories.filter((c) => getCategory(c)) : [];
      draft = newRequirement("", kind, cats);
      editingId = null;
      changed("");
    },
    setCategories(list) { if (draft) { draft.categories = list.filter((c) => getCategory(c)); changed(); } },
    setField(k, v) { if (draft) { draft.fields[k] = v; changed(); } },
    setStatement(text) { if (draft) { draft.statement = text; draft.statementEdited = text.trim() !== ""; changed(); } },
    resetStatement() { if (draft) { draft.statement = ""; draft.statementEdited = false; changed(); } },
    setSource(p) { if (draft) { Object.assign(draft.source, p); changed(); } },
    setVerification(p) { if (draft) { Object.assign(draft.verification, p); changed(); } },
    confirm(trait, on) { if (draft && TRAITS.includes(trait)) { draft.traits[trait].confirmed = !!on; changed(); } },
    setNotes(t) { if (draft) { draft.notes = t; changed(); } },
    statement() { return draft ? assembleStatement(draft) : ""; },
    // Live trait results for the draft. The draft counts as a known id so a self-reference is not "missing".
    checks() {
      if (!draft) return null;
      const known = new Set(doc.requirements.map((r) => r.id));
      return checkTraits({ ...draft, statement: assembleStatement(draft), statementEdited: true }, { ids: known, maxVerifyDays: doc.maxVerifyDays });
    },

    // Add the draft, or save it over the requirement being edited. Never blocked by traits; an empty statement is the only refusal.
    commit() {
      if (!draft) return null;
      const text = assembleStatement(draft).trim();
      if (!text) { say = ""; return null; }
      const req = { ...clone(draft), statement: text, statementEdited: true };
      let id;
      if (editingId) {
        id = editingId; req.id = id;
        edit({ ...doc, requirements: doc.requirements.map((r) => (r.id === id ? req : r)) }, `Saved ${id}.`);
      } else {
        id = nextId(doc); req.id = id;
        edit({ ...doc, requirements: [...doc.requirements, req] }, `Added ${id}.`);
      }
      draft = null; editingId = null;
      changed();
      return id;
    },
    edit(id) {
      const r = doc.requirements.find((x) => x.id === id);
      if (!r) return false;
      draft = clone(r); editingId = id;
      changed("");
      return true;
    },
    cancel() { draft = null; editingId = null; changed(""); },
    remove(id) {
      if (!doc.requirements.some((r) => r.id === id)) return false;
      if (editingId === id) { draft = null; editingId = null; }
      edit({ ...doc, requirements: doc.requirements.filter((r) => r.id !== id) }, `Deleted ${id}.`);
      return true;
    },
    // Refine a Customer requirement: a linked System child, opened for editing. One Undo step.
    refine(id) {
      const p = doc.requirements.find((r) => r.id === id);
      if (!p || p.kind !== "customer") return null;
      const kid = newRequirement(nextId(doc), "system", []);
      kid.source = { stakeholder: p.source?.stakeholder ?? "", parentId: p.id };
      kid.statement = ""; kid.notes = `Refines ${p.id}: ${assembleStatement(p)}`;
      edit({ ...doc, requirements: [...doc.requirements, kid] }, `Refined ${p.id} into ${kid.id}.`);
      draft = clone(kid); editingId = kid.id;
      changed();
      return kid.id;
    },

    undo() { const prev = history.undo(doc); if (!prev) return false; doc = prev; draft = null; editingId = null; changed("Undone."); return true; },
    redo() { const next = history.redo(doc); if (!next) return false; doc = next; draft = null; editingId = null; changed("Redone."); return true; },
    setTitle(t) { edit({ ...doc, title: t }); },
    setMaxVerifyDays(n) { const v = Number(n); edit({ ...doc, maxVerifyDays: Number.isFinite(v) && v > 0 ? v : undefined }); },
    load(text) { const next = fromJSON(text); history.push(doc); doc = next; draft = null; editingId = null; changed("Loaded."); },
    save() { return toJSON(doc); },

    // One summary per requirement for the table.
    rows() {
      const known = new Set(doc.requirements.map((r) => r.id));
      return doc.requirements.map((r) => {
        const c = checkTraits(r, { ids: known, maxVerifyDays: doc.maxVerifyDays });
        return { id: r.id, kind: r.kind, categories: r.categories, statement: assembleStatement(r), parentId: r.source?.parentId || "", stakeholder: r.source?.stakeholder || "",
          applicable: c.applicable, met: c.applicable ? TRAITS.length - c.failing.length : 0, failing: c.failing || [], allMet: !!c.allMet, traits: c.traits };
      });
    },
  };
  return s;
}
