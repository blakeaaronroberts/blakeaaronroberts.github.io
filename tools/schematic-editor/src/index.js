// The Schematic Editor: the drawing pane, as a tool (R1; interface 1 in tools/shared/src/tool.js since W2). Its own page
// is tools/schematic-editor/; the Figure Editor mounts it with the parts it lends (slide, Timing Diagram, ZIP, LaTeX
// table). Other tools import only this file.
//
//   const tool = await mount(element, { pack, open, storage, host, parts })
//
// Formats: load and save "circuit" (circuit/0.2, 0.3 or 0.4 text; which one, see serialize in doc.js). Events: change (with the circuit as text, read on demand; none
// while a load runs), status, frame.

import { embedStorage, isDisconnected } from "../../shared/src/embed.js";
import { changes, emitter, requireFormat, shown } from "../../shared/src/tool.js";

export const meta = {
  id: "schematic-editor",
  name: "Schematic Editor",
  interface: 1,
  reads: ["circuit"],
  writes: ["circuit"],
  options: ["embedded", "links", "storage", "pack", "open", "openScenario", "host", "parts", "timingStorage", "migrate", "view"],
  cannotShow: [],
};

export async function mount(element, options = {}) {
  const bus = emitter({ origin: meta.id });
  const events = changes(bus, meta.id);
  let app = null;
  const emit = (event, payload) => (event === "change" ? events.report(payload.format, undefined, () => app.save()) : bus.emit(event, payload));
  const { mount: mountApp } = await import("./app.js");   // loaded on demand: the exports below stay DOM-free
  const off = isDisconnected(options), storage = options.storage ?? "schematic-editor/";
  app = await mountApp(element, { ...options, storage: off ? embedStorage(storage) : storage, embed: off, emit });
  return {
    load(format, data) {
      requireFormat(meta, "load", format);
      events.loading("circuit", () => app.load(String(data)));
      return shown();
    },
    save(format) {
      requireFormat(meta, "save", format);
      return app.save();
    },
    on: bus.on,
    off: bus.off,
    command: (name, args) => app.command(name, args),
    commands: () => app.commandNames(),
    panes: () => [...element.querySelectorAll(".fe-palette, .fe-side > details")].map((d) => ({ id: d.className.match(/fe-[a-z-]+/g)?.at(-1) ?? "pane", title: d.querySelector("summary")?.textContent.trim() ?? "", element: d })),
    destroy() { app.destroy?.(); element.replaceChildren(); },
    /** The editor's own API (doc, exportSvg, png, typesetting), for the page and tests. */
    app,
  };
}

/** The editor's toolbar button groups, for a host that builds its own toolbar (the Figure Editor, later a simulator). */
export { toolbarGroups } from "./toolbar.js";   // PERF2: static and light, so a host paints before app.js loads

// What other tools may use from the drawing code (DOM-free).
export { exportSvg, drawing } from "./export.js";
export { applyFrame, framesOf } from "./levelframes.js";
export { fmt, MODULE_CM } from "./geometry.js";
export { editorDataOf } from "./annotations.js";

/**
 * A circuit file's text as a standalone SVG drawing, with no editor mounted: what Export gives, for a host that shows
 * figures (tools/slides). `pack` is loadPack's result. Browser only when a label needs typesetting. Throws if the text
 * is not a circuit file or a label cannot be drawn.
 */
export async function figureSvg(text, pack) {
  const [{ parse }, { texNeeded }, { typesetAll }, { convertHandLevels }, { resolveLogic }, { exportSvg: draw }] = await Promise.all(
    ["./doc.js", "./labels.js", "./mathjax.js", "./scenario.js", "./simlevels.js", "./export.js"].map((m) => import(m)));
  const doc = resolveLogic(convertHandLevels(parse(String(text)).doc, pack), pack);
  const typeset = new Map();
  await typesetAll(texNeeded(doc, pack), typeset);
  return draw(doc, pack, { typeset, preserveLevels: true });
}
export { loadPack } from "./pack.js";
export { route } from "./router.js";   // BD1: the Block Diagram routes its right-angle edges with the editor router
/** The page's MathJax (the site's pinned MathJax 4, SVG output), loaded on first use. Browser only. */
export { loadMathJax } from "./mathjax.js";

// M2.2: what a host needs to draw a design's parts from its text (tools/figure-editor/src/figures.js). DOM-free; typesetAll needs the browser.
export { parse as parseCircuit } from "./doc.js";
export { convertHandLevels } from "./scenario.js";
export { resolveLogic } from "./simlevels.js";
export { ensureFrameZero } from "./levelframes.js";
export { levelRoles } from "./levelcolours.js";
export { texNeeded } from "./labels.js";
export { typesetAll } from "./mathjax.js";
export { portsOf, sweep, vectorOfFrame } from "./sweep.js";
export { shownTex } from "./names.js";
export { slideTiming, timingNames } from "./slideopts.js";   // SP2: the timing options of a slide, shared with figure-editor's slidePart
