// The Block Diagram, as a tool (interface 1, tools/shared/src/tool.js). Its own page is tools/block-diagram/; the Workbench
// mounts the same code as a tab. Other tools import only this file.
//
//   const tool = await mount(element, { storage, pack })   storage: a key prefix for the autosave (none: nothing is kept)
//     pack: the symbol pack the blocks are drawn with: a URL of the pack folder, a loadPack result, or a read function (none: the built-in line weight)
//
// Format: load and save "block-diagram" (block-diagram/0.7 JSON text; 0.1 to 0.6 open and migrate). Events: change (the text, read on demand; none while a load runs), status.
// Fields another tool fills (an interface definition) go through fillFields(); see doc.js.

import { embedStorage, isDisconnected } from "../../shared/src/embed.js";
import { requireFormat } from "../../shared/src/tool.js";
import { STRINGS } from "./strings.js";
import { targetId } from "../../shared/src/design/nav.js";

export const meta = {
  id: "block-diagram",
  name: STRINGS.toolName,
  interface: 1,
  reads: ["block-diagram"],
  writes: ["block-diagram"],
  options: ["storage", "embedded", "links", "pack"],
  cannotShow: [],
};

/** The pack option as a loaded pack: a loadPack result as is, a read function or the URL of the pack folder through loadPack. Null for none. */
export async function readPack(option) {
  if (!option) return null;
  if (typeof option === "object" && option.theme) return option;
  const { loadPack } = await import("../../shared/src/editor/symbols/pack.js");
  if (typeof option === "function") return loadPack(option);
  const base = new URL(String(option).replace(/\/?$/, "/"), globalThis.document?.baseURI ?? import.meta.url);
  return loadPack(async (name) => { const r = await fetch(new URL(name, base)); if (!r.ok) throw new Error(`symbol pack: ${name} not found (${r.status})`); return r.text(); });
}

export async function mount(element, options = {}) {
  // On demand, so the exports below stay DOM-free: the shared editor core and this tool's configuration for it.
  const [{ createEditor }, { createConfig }, { newDoc }] = await Promise.all([import("../../shared/src/editor/editor.js"), import("./config.js"), import("./doc.js")]);
  const pack = await readPack(options.pack);
  const off = isDisconnected(options);   // SHELL2.7: cut off from the rest of the site in an embed
  const { storageInterfaces, interfacesKeyFor } = await import("./links.js");
  const interfaces = off ? null : storageInterfaces(undefined, interfacesKeyFor(options.storage));
  const raw = createEditor(element, createConfig(pack ?? undefined, { interfaces, workbench: !!options.embedded }), { storage: off ? embedStorage(options.storage) : options.storage, embed: off, className: options.embedded ? "bd bd-embedded" : "bd" });
  const clear = () => { raw.commit(newDoc(raw.doc.title), STRINGS.cleared); raw.select({ block: [], edge: [] }); };
  const exportSvg = () => raw.exports.svg(), exportPng = () => raw.exports.png();
  // BUG27: opened from another tool as #<block or arrow id> (shared/src/design/nav.js); an id that names nothing here is ignored.
  const win = globalThis.window;
  const goHash = () => {
    const id = targetId(win?.location?.hash);
    if (!id) return;
    if (raw.doc.blocks.some((b) => b.id === id)) raw.select({ block: [id], edge: [] });
    else if (raw.doc.edges.some((e) => e.id === id)) raw.select({ block: [], edge: [id] });
  };
  goHash(); win?.addEventListener?.("hashchange", goHash);
  const unwatch = interfaces?.watch(() => raw.refresh());   // Interface Definition, or another tab, wrote the set
  const ownDestroy = raw.destroy.bind(raw);
  const core = { load: raw.load.bind(raw), save: raw.save.bind(raw) };   // Object.assign below replaces these on raw
  return Object.assign(raw, {
    load(format, data) { requireFormat(meta, "load", format); return core.load(format, String(data)); },
    save(format) { requireFormat(meta, "save", format); return core.save(format); },
    command(name) {
      const map = { new: clear, export: exportSvg, exportPng, undo: raw.undo, redo: raw.redo };
      if (!map[name]) throw new Error(`the Block Diagram has no command "${name}"`);
      return map[name]();
    },
    commands: () => ["new", "export", "exportPng", "undo", "redo"],
    destroy() { win?.removeEventListener?.("hashchange", goHash); unwatch?.(); ownDestroy(); },
  });
}

export * from "./doc.js";
export { EXTERNAL, NAMES, SYSTEM_ID, VIEWS, fullName, parseName, part, project, syncNames, typeOf } from "./views.js";
export { diagramBody, diagramSvg, exportFormats, LABEL_PX, outputName, plainPack, typesetNeeded } from "./draw.js";
// For a tool that is a configuration of the same editor core (Interface Definition, IF1): this config and its strings.
export { config, createConfig, STRINGS } from "./config.js";