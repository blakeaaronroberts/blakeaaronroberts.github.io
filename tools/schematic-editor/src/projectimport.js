// PX1.3: open a project ZIP in the Workbench. DOM-free; storage is passed in. Two steps, neither touches the page:
//   reviewProject(bytes, { checkCircuit, current, limits })  read and check; returns the parts, what each would replace, and the reasons
//   applyProject({ review, take, store, keysFor, now })       stage the chosen parts, write them all or none
// Reading is shared/src/project.js (ZIP limits, names, hashes). Each part is checked by its own reader; nothing is executed or
// inserted as HTML, and file names are only ever shown as text. The strings here are unapproved (PX1 plan, section 7).
import { fill, IMPORT } from "./strings.js";
import { openProject, STORAGE_KEYS } from "../../shared/src/project.js";

/** The Truth table section refuses a saved copy over this many characters (app.js restoreProjectCopy). */
export const TRUTH_LIMIT = 100000;
const SAVES_KEPT = 20;
const SAVES_LIMIT = 4_000_000;

const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const object = (text, what) => {
  let v;
  try { v = JSON.parse(text); } catch { throw new Error(`${what} is not readable`); }
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error(`${what} is not an object`);
  return v;
};

/**
 * The circuit's reader: `(text) => { id, label, migrated? }`, throwing the reason if the file can not be opened.
 * `D` is the editor's doc.js; the page adds a dry run of the drawing on top of this.
 */
export function circuitChecker(D, pack) {
  return (text) => {
    const { doc } = D.parse(text);
    D.lint(doc, pack);
    return { id: doc.id, label: `${doc.id}, ${count(doc.elements.length, "part")}` };
  };
}

/** What each carried part is: its storage entry (shared STORAGE_KEYS), a name for the list, and its own reader. */
const READERS = {
  circuit: { title: IMPORT.circuit },
  timing: {
    title: IMPORT.timingDiagram,
    read(text) { const v = object(text, "the timing source"); if (!Array.isArray(v.signal)) throw new Error("it names no signals list"); return "WaveDrom source"; },
  },
  truth: {
    title: IMPORT.truthTable,
    read(text) {
      if (text.length > TRUTH_LIMIT) throw new Error("the saved copy is too large");
      const v = object(text, IMPORT.theSavedCopy);
      if (v.schema !== "figure-editor-truth-table/1" || typeof v.inputs !== "string" || typeof v.outputs !== "string" || typeof v.csv !== "string") throw new Error("the saved copy has an unsupported format");
      return IMPORT.enteredByHand;
    },
  },
  simulator: { title: IMPORT.simulatorSetup, read(text) { object(text, IMPORT.theScenario); return "scenario"; } },
  settings: { title: IMPORT.layoutAndViewSettings, read(text) { object(text, IMPORT.theSettings); return IMPORT.viewSettings; } },
  layout: { title: IMPORT.paneLayoutName, read(text) { object(text, IMPORT.theLayout); return IMPORT.paneLayout; } },
  diagram: {
    title: IMPORT.blockDiagram,
    read(text) {
      const v = object(text, IMPORT.theDiagram);
      if (typeof v.format !== "string" || !v.format.startsWith("block-diagram/") || !Array.isArray(v.blocks) || !Array.isArray(v.edges)) throw new Error("it is not a block diagram file");
      return `${count(v.blocks.length, "block")}, ${count(v.edges.length, "edge")}`;
    },
  },
  fsm: {   // SHELL1.11
    title: IMPORT.stateMachine,
    read(text, codec) {
      const v = object(text, IMPORT.theMachine);
      if (v.schema !== "fsm/0.1" || !Array.isArray(v.states) || !v.states.length) throw new Error("it is not an fsm/0.1 machine");
      if (!codec) throw new Error("this page cannot open a state machine");
      codec.toStored(text);   // throws the reason when it can not become a drawing
      return `${count(v.states.length, "state")}, ${count((v.transitions ?? []).length, "transition")}`;
    },
  },
  requirements: {   // BUG18d: the tab's autosave envelope { version, doc }
    title: IMPORT.requirements,
    read(text) {
      const v = object(text, IMPORT.theRequirementsFile);
      if (!Number.isInteger(v.version) || !v.doc || typeof v.doc !== "object" || Array.isArray(v.doc)) throw new Error("it is not a requirements autosave");
      return count(Array.isArray(v.doc.requirements) ? v.doc.requirements.length : 0, "requirement");
    },
  },
  docgen: {   // BUG18d: the Doc Generator's autosave envelope { version, doc, sources }
    title: IMPORT.document,
    read(text) {
      const v = object(text, IMPORT.theDocumentFile);
      if (!Number.isInteger(v.version) || !v.doc || typeof v.doc !== "object" || Array.isArray(v.doc) || typeof v.doc.format !== "string" || !v.doc.format.startsWith("doc-generator/")) throw new Error("it is not a Doc Generator autosave");
      return "document";
    },
  },
  history: {
    title: IMPORT.earlierSaves,
    read(text) {
      if (text.length > SAVES_LIMIT) throw new Error("the list is too large");
      let v;
      try { v = JSON.parse(text); } catch { throw new Error("the list is not readable"); }
      if (!Array.isArray(v) || v.length > 100 || !v.every((s) => s && typeof s.id === "string" && typeof s.saved === "string" && typeof s.text === "string")) throw new Error("the list has an unsupported format");
      return count(v.length, IMPORT.earlierSave);
    },
  },
};
const ENTRY = Object.fromEntries(STORAGE_KEYS.map((s) => [s.part, s]));
/** The order an opened project's parts are listed and applied in. */
export const PART_ORDER = Object.freeze(["circuit", "timing", "truth", "simulator", "settings", "layout", "history", "diagram", "fsm", "requirements", "docgen"]);
const NOT_READ_YET = new Set(["deck", "source", "image"]);   // the Slides deck is opened by Slides (PX1.5)
const dec = new TextDecoder("utf-8");

/** The same value, ignoring white space in JSON text. */
function sameText(a, b) {
  if (a === b) return true;
  try { return JSON.stringify(JSON.parse(a)) === JSON.stringify(JSON.parse(b)); } catch { return false; }
}

const fatal = (code, message, path) => ({ level: "fatal", code, message, ...(path !== undefined ? { path } : {}) });

/**
 * Read a project ZIP and check every part; no side effects.
 * @param {Uint8Array} bytes
 * `fsmCodec` (SHELL1.11, from figure-editor/src/fsmcodec.js): reads fsm.json; without it fsm.json is skipped, not opened.
 * @param {{ checkCircuit: (text: string) => { id: string, label?: string, migrated?: boolean }, current?: object, limits?: object }} opt
 *   `current`: what is open now, by part (text or null), to mark which parts would replace something.
 * @returns {Promise<{ ok: boolean, name: string|null, note: string|null, circuitId: string|null, parts: object[], ignored: string[], unlisted: string[], problems: object[] }>}
 *   Each part: { part, title, path, label, status: "ready" | "migrated" | "skipped", reason?, replaces, text }. `problems` are { level: "fatal" | "part", code, message, path? }.
 *   When `ok` is false no part is returned: nothing is loaded.
 */
export async function reviewProject(bytes, { checkCircuit, current = {}, limits, fsmCodec } = {}) {
  const out = { ok: false, name: null, note: null, circuitId: null, parts: [], ignored: [], unlisted: [], problems: [] };
  const r = await openProject(bytes, limits);
  out.problems.push(...r.problems);
  if (!r.ok) return out;
  const fail = (...p) => { out.problems.push(fatal(...p)); out.parts = []; return out; };
  out.name = typeof r.manifest.name === "string" ? r.manifest.name : null;
  out.unlisted = r.unlisted;
  if (r.version.status === "newer-minor") out.note = fill(IMPORT.formatIsNewerThanThis, { format: r.manifest.format });

  const known = new Set();
  const textOf = (path) => dec.decode(r.files.get(path));
  for (const part of PART_ORDER) {
    const e = ENTRY[part], found = r.parts.find((p) => p.path === e.file && p.role === e.role && p.status === "ready");
    if (!found) continue;
    known.add(found.path);
    const text = textOf(found.path);
    const item = { part, title: READERS[part].title, path: found.path, label: "", status: "ready", replaces: false, text };
    try {
      if (part === "circuit") {
        const c = checkCircuit(text);
        out.circuitId = c.id; item.label = c.label ?? c.id;
        if (c.migrated) { item.status = "migrated"; item.reason = IMPORT.openedFromAnOlderCircuit; }
      } else item.label = READERS[part].read(text, fsmCodec);
    } catch (e2) {
      if (part === "circuit") return fail("circuit-unreadable", fill(IMPORT.circuitFileNotReadable, { message: e2.message }), found.path);
      item.status = "skipped"; item.reason = e2.message;
      out.problems.push({ level: "part", code: "part-unreadable", message: fill(IMPORT.skipped, { name: item.title, message: e2.message }), path: found.path });
    }
    const here = current[part];
    item.replaces = item.status !== "skipped" && typeof here === "string" && here.trim() !== "" && !sameText(here, text);
    out.parts.push(item);
  }
  if (!out.parts.some((p) => ["circuit", "diagram", "requirements", "docgen"].includes(p.part))) return fail("no-circuit", IMPORT.theProjectHoldsNoCircuit);

  for (const p of r.parts) {
    if (p.status === "ignored") out.ignored.push(p.path);
    else if (p.status === "ready" && !known.has(p.path)) {
      const reason = NOT_READ_YET.has(p.role) ? IMPORT.notOpenedByTheWorkbench : IMPORT.notAFileThisTool;
      out.parts.push({ part: p.role, title: p.role === "deck" ? IMPORT.slidesDeck : p.path, path: p.path, label: "", status: "skipped", reason, replaces: false, text: "" });
      out.problems.push({ level: "part", code: "part-unused", message: fill(IMPORT.skippedPath, { path: p.path, reason }), path: p.path });
    } else if (p.status === "skipped") {
      out.parts.push({ part: p.role ?? "unknown", title: p.path, path: p.path, label: "", status: "skipped", reason: p.reason, replaces: false, text: "" });
    }
  }
  out.ok = true;
  return out;
}

const readSaves = (store, key) => { try { const v = JSON.parse(store.get(key) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };

/**
 * Stage the chosen parts, then write them all or none. The earlier circuit goes into `saves` first, so Restore finds it (one entry,
 * newest first, at most 20). Any storage failure (a thrown error or a `false` from `store.set`) puts every key back as it was.
 * @param {{ review: object, take: Set<string>, store: { get(k), set(k, v), remove(k) }, keysFor: (id: string) => object, now: string, currentId?: string, liveCircuit?: string }} a
 * @returns {{ ok: boolean, written: string[], savedPrevious: boolean, error?: string }}
 */
export function applyProject({ review, take, store, keysFor, now, currentId, liveCircuit, fsmCodec }) {
  const chosen = review.parts.filter((p) => take.has(p.part) && (p.status === "ready" || p.status === "migrated") && READERS[p.part]);
  const id = review.circuitId ?? currentId;
  const keys = keysFor(id);
  const writes = [];   // [part, key, value]
  let savedPrevious = false;
  for (const p of chosen) if (p.part !== "history") writes.push([p.part, keys[p.part], p.part === "fsm" && fsmCodec ? fsmCodec.toStored(p.text) : p.text]);
  const circuit = chosen.find((p) => p.part === "circuit"), history = chosen.find((p) => p.part === "history");
  const before = typeof liveCircuit === "string" && liveCircuit.trim() ? liveCircuit : store.get(keys.circuit);   // what is on screen, which autosave may not hold yet
  let saves = history ? JSON.parse(history.text) : null;
  if (circuit && typeof before === "string" && before.trim() && !sameText(before, circuit.text)) {
    let oldId = "figure";
    try { const v = JSON.parse(before).id; if (typeof v === "string") oldId = v; } catch { /* the old text is kept as it was */ }
    saves = [{ id: oldId, saved: now, text: before }, ...(saves ?? readSaves(store, keys.history))];
    savedPrevious = true;
  }
  if (saves) writes.push(["history", keys.history, JSON.stringify(saves.slice(0, SAVES_KEPT))]);

  const old = new Map(writes.map(([, k]) => [k, store.get(k)]));
  let failed = null;
  for (const [part, key, value] of writes) {
    let ok = false;
    try { ok = store.set(key, value) !== false; } catch { ok = false; }
    if (!ok) { failed = part; break; }
  }
  if (failed !== null) {
    for (const [k, v] of old) { try { if (v === null || v === undefined) store.remove(k); else store.set(k, v); } catch { /* the key stays as the failed write left it */ } }
    return { ok: false, written: [], savedPrevious: false, error: fill(IMPORT.couldNotStore, { failed: READERS[failed]?.title.toLowerCase() ?? failed }) };
  }
  return { ok: true, written: chosen.map((p) => p.part), savedPrevious };
}

/**
 * WB3.8: read the project first, then write it where its contents point. `project` is the host's { domain, domainFor(parts, current),
 * prefixFor(domain), keysFor(prefix, id) }; without it, or when no part carries a domain hint, the current domain is used and
 * nothing differs from applyProject. In another domain the keys are that domain's own, so nothing is written to the current one
 * and `liveCircuit` (what is open here) is not saved to the target's history.
 * @returns {{ ok: boolean, written: string[], savedPrevious: boolean, error?: string, domain: string|undefined, switched: boolean }}
 */
export function applyProjectIn({ review, take, store, project, now, currentId, liveCircuit, fsmCodec }) {
  const here = project?.domain;
  const present = Object.fromEntries(review.parts.filter((p) => take.has(p.part) && (p.status === "ready" || p.status === "migrated")).map((p) => [p.part, true]));
  const target = (project?.domainFor?.(present, here) ?? here) || here;
  const switched = !!project && target !== here;
  const prefix = project ? project.prefixFor(target) : null;
  const keysFor = project ? (id) => project.keysFor(prefix, id) : null;
  const r = applyProject({ review, take, store, keysFor: keysFor ?? (() => ({})), now, currentId, liveCircuit: switched ? undefined : liveCircuit, fsmCodec });
  return { ...r, domain: target, switched: switched && r.ok };
}
