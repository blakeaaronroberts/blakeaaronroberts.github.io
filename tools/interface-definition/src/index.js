// Interface Definition, as a tool (interface 1, tools/shared/src/tool.js). The block-diagram document format, drawn as
// system, architecture and one-block views, with interface edges named from_to_type. Its own page is tools/interface-definition/.
//
//   const tool = await mount(element, { storage })      storage: a key prefix for the autosave (none: nothing is kept)
//
// Format: load and save "block-diagram" (block-diagram/0.5 JSON text). No format of its own. Events: change, status.

import { embedStorage, isDisconnected } from "../../shared/src/embed.js";
import { requireFormat } from "../../shared/src/tool.js";
import { STRINGS } from "./strings.js";

export const meta = {
  id: "interface-definition",
  name: STRINGS.toolName,
  interface: 1,
  reads: ["block-diagram"],
  writes: ["block-diagram"],
  options: ["storage", "embedded", "links"],
  cannotShow: [],
};

export async function mount(element, options = {}) {
  const [{ createEditor }, { createConfig }, { newDoc, STRINGS: BD_STRINGS }] = await Promise.all([import("../../shared/src/editor/editor.js"), import("./config.js"), import("../../block-diagram/src/index.js")]);
  const config = createConfig();
  const off = isDisconnected(options);   // SHELL2.7: cut off from the rest of the site in an embed
  const raw = createEditor(element, config, { storage: off ? embedStorage(options.storage) : options.storage, embed: off, className: options.embedded ? "bd bd-embedded" : "bd" });
  const clear = () => { raw.commit(newDoc(raw.doc.title), BD_STRINGS.cleared); raw.select({ block: [], edge: [] }); };
  const exportSvg = () => raw.exports.svg(), exportPng = () => raw.exports.png();
  const core = { load: raw.load.bind(raw), save: raw.save.bind(raw) };   // Object.assign below replaces these on raw
  return Object.assign(raw, {
    view: config.state,
    load(format, data) { requireFormat(meta, "load", format); return core.load(format, String(data)); },
    save(format) { requireFormat(meta, "save", format); return core.save(format); },
    command(name) {
      const map = { new: clear, export: exportSvg, exportPng, undo: raw.undo, redo: raw.redo };
      if (!map[name]) throw new Error(`Interface Definition has no command "${name}"`);
      return map[name]();
    },
    commands: () => ["new", "export", "exportPng", "undo", "redo"],
  });
}

export { parseName, project, syncNames, typeOf, fullName, VIEWS, NAMES } from "./views.js";
