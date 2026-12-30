// Session state of the Documentation Generator: the document, the sources autofill reads, attached figure files, undo and autosave.
// No DOM. Each document edit is one Undo step. The autosave keeps the document and the sources; attached figure files stay in the
// session (they can be large) and travel in the project ZIP.
//
//   const s = createSession({ storage, key, onFail, config })    key: none = nothing kept; config: styles.js embedConfig() result
//   s.config  s.style (STYLES entry in use)  s.setStyle(id) (ignored when the embed does not offer id)
//   s.doc  s.sources  s.attached  s.items()  s.content(item)  s.status(item)  s.result()
//   s.use(outline)  s.setFront(k, v)  s.setBody(id, text)  s.setAuto(id, on)  s.addInstance(repeat, patch)  s.setInstance(...)  s.removeInstance(...)
//   s.useBlocksFromDiagram(repeatId)  s.setSources(patch)  s.attach(name, bytes)  s.detach(name)  s.loadDocument(doc)
//   s.editOutline(fn, field?) -> error text | null  s.endTyping()  s.restoreOrphan(i, id)   fn(outline) returns an outline-edit.js result; one Undo step.   s.resetOutline() -> error text | null
//   s.library (library.js)  s.saveToLibrary() -> { id, outline, error }  s.updateFromLibrary(id) -> error text | null
//   s.undo()  s.redo()  s.subscribe(fn) -> unsubscribe
import { S } from "./strings.js";
import { createHistory } from "../../shared/src/history.js";
import { createStore } from "../../shared/src/editor/store.js";
import { diagramBlocks } from "./autofill.js";
import * as M from "./model.js";
import { createLibrary } from "./library.js";
import { reset } from "./outline-edit.js";
import { expand, presetById, PRESETS } from "./outline.js";
import { emptySources, readSources } from "./sources.js";
import { embedConfig, styleOf } from "./styles.js";

export const STORAGE_NAME = "document";
export const STORE_VERSION = 1;   // the autosave envelope: { version, doc, sources }

/** The document session: document, sources, attached files, Undo, autosave and "My outlines". `live` reads the other tools' sources; `config` is embedConfig(). */
export function createSession({ storage, key, onFail, live = () => emptySources(), config = embedConfig() } = {}) {
  const store = createStore({ key, storage, onFail });
  const history = createHistory({ limit: 200, encode: JSON.stringify, decode: JSON.parse });
  const library = createLibrary({ key: key ? key.replace(/[^/]*$/, "outlines") : null, storage });
  const listeners = new Set();
  const attached = new Map();
  let doc = M.newDoc(PRESETS[0]), sources = emptySources(), cache = null, typing = null;

  const restore = () => {
    const raw = store.read();
    if (!raw) return;
    try {
      const env = JSON.parse(raw);
      if (env.version !== STORE_VERSION) return;
      doc = M.parseDoc(JSON.stringify(env.doc));
      sources = { diagram: env.sources?.diagram ?? null, requirements: env.sources?.requirements ?? null, interfaces: env.sources?.interfaces ?? null };
    } catch { /* unreadable autosave: start fresh */ }
  };
  restore();
  // First visit: take what the other tools have kept in this browser.
  if (!sources.diagram && !sources.requirements && !sources.interfaces) sources = { ...sources, ...Object.fromEntries(Object.entries(live()).filter(([, v]) => v)) };

  const changed = () => {
    cache = null;
    store.schedule(() => JSON.stringify({ version: STORE_VERSION, doc, sources }));
    for (const fn of [...listeners]) fn();
  };
  const edit = (next) => { if (next === doc) return; typing = null; history.push(doc); doc = next; changed(); };

  const s = {
    get doc() { return doc; },
    get sources() { return sources; },
    get library() { return library; },
    get attached() { return attached; },
    get canUndo() { return history.canUndo; },
    get canRedo() { return history.canRedo; },
    get outline() { return M.outlineOf(doc); },
    get config() { return config; },
    get style() { return styleOf(doc, config); },
    setStyle(id) { if (config.styles.includes(id)) edit(M.setStyle(doc, id)); },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    flush() { store.flush(); },
    attachPage: (w, d) => store.attach(w, d),
    items: () => expand(M.outlineOf(doc), doc.repeats),
    content: (item) => M.sectionContent(doc, item, sources),
    status: (item) => M.sectionStatus(doc, item, sources),
    /** The compile result for the current state (kept until the next change). */
    result: () => (cache ??= M.compile(doc, sources, attached.keys(), { style: styleOf(doc, config) })),

    use(outline) { history.push(doc); doc = M.newDoc(outline); changed(); },
    setFront: (k, v) => edit(M.setFront(doc, k, v)),
    setBody: (id, t) => { typing = null; edit(M.setBody(doc, id, t)); },
    /** Text typed into a section: consecutive keystrokes in one section are one Undo step. */
    type(id, t) { if (typing !== id) { history.push(doc); typing = id; } doc = M.setBody(doc, id, t); changed(); },
    setAuto: (id, on) => edit(M.setAuto(doc, id, on)),
    addInstance: (r, p) => edit(M.addInstance(doc, r, p)),
    setInstance: (r, k, p) => edit(M.setInstance(doc, r, k, p)),
    removeInstance: (r, k) => edit(M.removeInstance(doc, r, k)),
    /** One instance per named block in the diagram (the owner and text of a block already listed are kept). */
    useBlocksFromDiagram(repeatId) { edit(M.setInstancesFromNames(doc, repeatId, diagramBlocks(sources.diagram).map((b) => b.name))); },
    setSources(patch) { sources = { ...sources, ...Object.fromEntries(Object.entries(patch).filter(([, v]) => v)) }; changed(); },
    clearSources() { sources = emptySources(); changed(); },
    /** Re-read what the other tools have kept in this browser. */
    refreshSources() { s.setSources(live()); },
    attach(name, bytes) { attached.set(name, bytes); changed(); },
    detach(name) { attached.delete(name); changed(); },
    /** Edit this document's own copy of the outline. `fn` gets the current outline and returns { outline, error }. Text follows its section. */
    editOutline(fn, field) {
      const r = fn(M.outlineOf(doc));
      if (r.error || !r.outline) return r.error ?? S.problem.noEdit;
      const next = M.useEditedOutline(doc, r.outline), run = field ? `outline:${field}` : null;
      if (run && typing === run) { doc = next; changed(); } else { edit(next); typing = run; }   // typing in one field is one Undo step
      return null;
    },
    /** The field being typed in was left: the next keystroke starts a new Undo step. */
    endTyping() { typing = null; },
    restoreOrphan: (index, id) => edit(M.restoreOrphan(doc, index, id)),
    /** Back to the shipped outline this one came from (text stays where its section id still exists, the rest goes to orphans). */
    resetOutline() {
      if (!doc.outline) return null;
      const copy = reset(doc.outline), target = copy && presetById(copy.id);
      if (!target) return S.problem.noShipped;
      edit(M.reconcile(doc, target)); return null;
    },
    /** Keep this document's outline in "My outlines"; the document then carries the saved id and version. */
    saveToLibrary() {
      const own = doc.outline ?? { ...M.outlineOf(doc), origin: { preset: doc.outlineId, presetVersion: M.outlineOf(doc).version ?? 1 } };
      const r = library.save(own);
      if (!r.error) edit({ ...doc, outlineId: r.id, outline: r.outline });
      return r;
    },
    /** Take the saved outline's current shape; text follows section ids. */
    updateFromLibrary(id) {
      const e = library.get(id);
      if (!e) return S.problem.libraryGone;
      edit(M.reconcile(doc, e.outline)); return null;
    },
    loadDocument(next) { history.push(doc); doc = next; changed(); },
    undo() { typing = null; const p = history.undo(doc); if (p === null || p === undefined) return false; doc = p; changed(); return true; },
    redo() { typing = null; const p = history.redo(doc); if (p === null || p === undefined) return false; doc = p; changed(); return true; },
  };
  return s;
}
export { presetById, readSources };
