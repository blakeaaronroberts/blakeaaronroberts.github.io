// The FSM editor, as a tool (interface 1, tools/shared/src/tool.js). Its own page is tools/fsm-editor/. Other tools import only this file.
//
//   const tool = await mount(element, { storage })      storage: a key prefix for the autosave (none: nothing is kept)
//
// Format: load and save "fsm" (fsm/0.1 JSON text). The machine alone: where its states sit is not in fsm/0.1, so a state the tool
// already shows keeps its place when the same machine is loaded again, and any other is placed by the suite's diagram layout.
// The positions travel in the project file (fsm-layout.json, keyed by state id). Events: change (the fsm text, read on demand;
// none while a load runs and none for an edit that only moves a state), status.

import { embedStorage, isDisconnected } from "../../shared/src/embed.js";
import { UI, fill } from "./strings.js";
import { readPackOption } from "../../shared/src/editor/symbols/pack.js";
import { cannotShow, changeEvent, requireFormat } from "../../shared/src/tool.js";

export const meta = {
  id: "fsm-editor",
  name: "FSM Editor",
  interface: 1,
  reads: ["fsm"],
  writes: ["fsm"],
  options: ["storage", "embedded", "links", "pack"],
  cannotShow: ["not-a-state-machine"],
};

export async function mount(element, options = {}) {
  // On demand, so the exports below stay DOM-free: the shared editor core and this tool's configuration for it.
  const [{ createEditor }, { createConfig }, D] = await Promise.all([import("../../shared/src/editor/editor.js"), import("./config.js"), import("./doc.js")]);
  const pack = await readPackOption(options.pack);
  const off = isDisconnected(options);   // SHELL2.7: cut off from the rest of the site in an embed
  const host = {};   // what this editor's panes may ask of it, filled in once it stands
  const raw = createEditor(element, createConfig(pack ?? undefined, host), { storage: off ? embedStorage(options.storage) : options.storage, embed: off, actions: options.actions, className: options.embedded ? "fsm fsm-embedded" : "fsm" });
  // A pane whose session is not in the document (Run) redraws the editor; the button pressed keeps the focus through the redraw.
  const redraw = (action) => {
    raw.refresh();
    if (!action) return;
    const pane = element.querySelector('[data-info="run"]'), open = (a) => { const b = pane?.querySelector(`[data-action="${a}"]`); return b && !b.disabled ? b : null; };
    (open(action) ?? open("run-step") ?? open("run-back") ?? open("run-start"))?.focus?.();
  };
  host.refresh = (action) => {
    let held = null;
    try { held = !action && element.querySelector(":active"); } catch { held = null; }
    if (!held) return redraw(action);
    // Typed, and left by pressing a button of the pane: redrawing now would take the button away before its click.
    element.ownerDocument.addEventListener("pointerup", () => setTimeout(() => redraw(null), 0), { once: true, capture: true });
  };
  host.select = (selection) => raw.select(selection);
  // A pane button that its own click takes away drops the focus to the page, where no key is heard: the canvas takes it, so Ctrl+Z works at once.
  host.settle = () => setTimeout(() => {
    const page = element.ownerDocument, at = page?.activeElement;
    if (at === null || at === page?.body) element.querySelector("svg.fe-canvas")?.focus?.({ preventScroll: true });
  }, 0);
  host.refuse = (sentence, field) => {
    host.say?.(sentence, true);
    for (const el of element.querySelectorAll("[data-info] [data-field]")) if (el.dataset?.field === field && el.defaultValue !== undefined) el.value = el.defaultValue;
  };
  const clear = () => { raw.commit(D.newDoc(raw.doc.machine.title), UI.cleared); raw.select({ state: [], arc: [] }); };
  const exportSvg = () => raw.exports.svg(), exportPng = () => raw.exports.png();
  const text = () => D.toFsmText(raw.doc), wrapped = new Map();
  const core = { load: raw.load.bind(raw), on: raw.on.bind(raw), off: raw.off.bind(raw) };   // Object.assign below replaces these on raw
  let last = text();
  return Object.assign(raw, {
    load(format, data) {
      requireFormat(meta, "load", format);
      let doc;
      try {
        const fsm = JSON.parse(String(data));
        const keep = D.toLayout(raw.doc);
        doc = D.withCorners(D.fromFsm(fsm, keep), D.toCorners(raw.doc));   // corners, like places, are not in fsm/0.1
        const opts = D.cleanOptions(raw.doc.machine.options, doc.machine.outputs);   // options are not in fsm/0.1: the tool keeps its own
        if (opts) doc = { ...doc, machine: { ...doc.machine, options: opts } };
        const made = (d) => { const f = D.toFsm(d); return JSON.stringify([f.kind, f.inputs, f.outputs, f.states, f.transitions]); };
        if (made(doc) === made(raw.doc)) doc = D.withExtras(doc, D.toExtras(raw.doc));   // the same machine: its don't cares, curves and label modes stay too
      } catch (err) { return cannotShow("not-a-state-machine", fill(UI.notMachine, { message: err.message })); }
      const r = core.load("fsm-diagram", D.serialize(doc));
      last = text();
      return r;
    },
    save(format) { requireFormat(meta, "save", format); return text(); },
    // The core reports its own format; this tool's format is fsm/0.1, and a move changes only the positions.
    on(event, fn) {
      if (event !== "change") return core.on(event, fn);
      const wrap = (p) => { const t = D.toFsmText(D.parse(p.text)); if (t === last) return; last = t; fn(changeEvent("fsm", t, p.origin)); };
      wrapped.set(fn, wrap);
      return core.on("change", wrap);
    },
    off(event, fn) { core.off(event, wrapped.get(fn) ?? fn); wrapped.delete(fn); },
    command(name) {
      const map = { new: clear, export: exportSvg, exportPng, undo: raw.undo, redo: raw.redo };
      if (!map[name]) throw new Error(`the FSM Editor has no command "${name}"`);
      return map[name]();
    },
    commands: () => ["new", "export", "exportPng", "undo", "redo"],
  });
}

export { addArc, addState, fromFsm, newDoc, problems, toFsm, toLayout } from "./doc.js";
// For a page that only shows a machine: readAny(machineText, sideFileText) keeps the places and corners; await typesetAll(typesetNeeded(doc), cache)
// fills the Map `cache`, and diagramSvg(doc, { typeset: cache }) then draws each arc as "condition / outputs". A label that failed is
// { ok: false, error } in the cache: check for it, since the plain fallback shows the condition without the outputs.
export { readAny } from "./doc.js";
export { diagramSvg, typesetNeeded } from "./draw.js";
export { typesetAll } from "../../shared/src/editor/typeset.js";
export { docOfCircuit, docOfSv } from "./reverse.js";
export { circuitOf } from "./circuit.js";
export { toFsmText } from "./doc.js";
