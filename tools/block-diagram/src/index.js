// The Block Diagram, as a tool (interface 1, tools/shared/src/tool.js). Its own page is tools/block-diagram/; the Workbench
// mounts the same code as a tab. Other tools import only this file.
//
//   const tool = await mount(element, { storage })      storage: a key prefix for the autosave (none: nothing is kept)
//
// Format: load and save "block-diagram" (block-diagram/0.1 JSON text). Events: change (the text, read on demand; none while a load runs), status.
// Fields another tool fills (an interface definition) go through fillFields(); see doc.js.

import { requireFormat } from "../../shared/src/tool.js";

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
  // On demand, so the exports below stay DOM-free: the shared editor core and this tool's configuration for it.
  const [{ createEditor }, { config }, { newDoc }] = await Promise.all([import("../../shared/src/editor/editor.js"), import("./config.js"), import("./doc.js")]);
  const raw = createEditor(element, config, { storage: options.storage, className: options.embedded ? "bd bd-embedded" : "bd" });
  const clear = () => { raw.commit(newDoc(raw.doc.title), "Cleared."); raw.select({ block: [], edge: [] }); };
  const exportSvg = () => raw.exports.svg(), exportPng = () => raw.exports.png();
  return Object.assign(raw, {
    load(format, data) { requireFormat(meta, "load", format); return raw.load(format, String(data)); },
    save(format) { requireFormat(meta, "save", format); return raw.save(format); },
    command(name) {
      const map = { new: clear, export: exportSvg, exportPng, undo: raw.undo, redo: raw.redo };
      if (!map[name]) throw new Error(`the Block Diagram has no command "${name}"`);
      return map[name]();
    },
    commands: () => ["new", "export", "exportPng", "undo", "redo"],
  });
}

export * from "./doc.js";
export { diagramBody, diagramSvg, exportFormats, outputName, typesetNeeded } from "./draw.js";
// For a tool that is a configuration of the same editor core (Interface Definition, IF1): this config and its strings.
export { config, STRINGS } from "./config.js";