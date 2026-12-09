// The Block Diagram, as a tool (interface 1, tools/shared/src/tool.js). Its own page is tools/block-diagram/; the Workbench
// mounts the same code as a tab. Other tools import only this file.
//
//   const tool = await mount(element, { storage })      storage: a key prefix for the autosave (none: nothing is kept)
//
// Format: load and save "block-diagram" (block-diagram/0.1 JSON text). Events: change (the text, read on demand; none while a load runs), status.
// Fields another tool fills (an interface definition) go through fillFields(); see doc.js.

import { changes, emitter, requireFormat } from "../../shared/src/tool.js";

export const meta = {
  id: "block-diagram",
  name: "Block Diagram",
  interface: 1,
  reads: ["block-diagram"],
  writes: ["block-diagram"],
  options: ["storage", "embedded"],
  cannotShow: [],
};

export async function mount(element, options = {}) {
  const bus = emitter({ origin: meta.id });
  const events = changes(bus, meta.id);
  const { mount: mountRaw } = await import("./app.js");   // on demand: the exports below stay DOM-free
  const raw = mountRaw(element, { storage: options.storage, embedded: options.embedded });
  raw.on("change", (e) => events.report("block-diagram", undefined, e.text));
  raw.on("status", (s) => bus.emit("status", s));
  return Object.assign(raw, {
    load(format, data) {
      requireFormat(meta, "load", format);
      let result;
      events.loading("block-diagram", () => { result = raw.load(format, String(data)); });
      return result;
    },
    save(format) { requireFormat(meta, "save", format); return raw.save(); },
    on: bus.on,
    off: bus.off,
    command(name) {
      const map = { new: raw.clear, export: raw.exportSvg, exportPng: raw.exportPng, undo: raw.undo, redo: raw.redo };
      if (!map[name]) throw new Error(`the Block Diagram has no command "${name}"`);
      return map[name]();
    },
    commands: () => ["new", "export", "exportPng", "undo", "redo"],
    panes: () => [],
    destroy: raw.destroy,
  });
}

export { addBlock, addEdge, addPort, fillFields, newDoc, parse, serialize, SHAPES } from "./doc.js";
export { diagramSvg } from "./draw.js";