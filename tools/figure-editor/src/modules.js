// SHELL2.14: the module tools that have a tab of their own in the Workbench, mounted through their own index.js with their
// chrome. `key` is the tab (tabs.js), `store` the folder their saved work has under the Workbench's storage prefix.
import * as solver from "../../logic/solver/src/index.js";
import * as numbers from "../../logic/number-systems/src/index.js";
import * as requirements from "../../requirements/src/index.js";
import * as docgen from "../../doc-generator/src/index.js";
import * as slides from "../../slides/src/index.js";
import * as ifdef from "../../interface-definition/src/index.js";
import * as blocks from "../../block-diagram/src/index.js";
import { SOURCE_KEYS } from "../../doc-generator/src/sources.js";

/** The function schema, addressed from here: the tools' own default is relative to their own pages. */
const schemaUrl = new URL("../../shared/src/logic/model/schema/function.schema.json", import.meta.url).href;

/** BUG26: the Interface tool reads the diagram the Block Diagram tab saves; in the Workbench that key has the host prefix. */
export const sourceStorageFor = (storage) => (typeof storage === "string" ? storage.replace(/[^/]*\/$/, "") + "block-diagram/source" : undefined);
/**
 * BUG35b: the Doc Generator reads its sources (diagram, interfaces, requirements) from storage under the host's prefix, not the
 * bare keys, and re-reads them when one of those tools changes (the host calls `follow`; only a real change refreshes).
 */
export const prefixedStorage = (storage, base = () => globalThis.localStorage) => {
  const prefix = typeof storage === "string" ? storage.replace(/[^/]*\/$/, "") : "";
  return { getItem: (k) => base()?.getItem(prefix + k) ?? null };
};
export async function mountDocgen(element, options, mount = docgen.mount, base) {
  const source = prefixedStorage(options.storage, base);
  const tool = await mount(element, { ...options, chrome: true, sourceStorage: source });
  const snap = () => JSON.stringify(Object.values(SOURCE_KEYS).flat().map((k) => source.getItem(k)));
  let seen = snap();
  return Object.assign(tool, { follow() { const now = snap(); if (now === seen) return false; seen = now; tool.session?.refreshSources(); return true; } });
}
/**
 * BUG26: on the Slide tab's show, the Workbench's circuit (and its timing, when it is a WaveDrom text) go to the Slides tool by
 * name, as if attached by hand. Existing slide content is untouched.
 */
export async function feedSlides(tool, { name, circuit, timing }) {
  const attach = tool?.app?.attach;
  if (!attach || !name || !circuit) return false;
  await attach(`${name}.json`, circuit);
  try { if (timing && Array.isArray(JSON.parse(timing).signal)) await attach(`${name}.json`, timing); } catch { /* not WaveDrom: left out */ }
  return true;
}

const module = (key, store, tool, extra = {}) => ({ key, store, mount: (element, options) => tool.mount(element, { ...options, chrome: true, ...extra }) });

/** BUG24b: the Slides tool wants { draft, edit } keys, not one prefix: a string prefix becomes the Workbench's own slides folder. */
export const slideStorage = (s) => (typeof s === "string" ? { draft: `${s}draft-v1`, edit: { storage: `${s}edit/figure-editor/`, timingStorage: `${s}edit/timing-diagram/` } } : s);
/** The Block Diagram tool once its tab has mounted it (the host's project save and open reach it through `legacy.blocks`). */
let blocksTool = null;
/**
 * BUG25: the Block Diagram is an editor with its own shell; in a tab it docks its side panes like the form tools do (the host
 * borrows `.fe-pane` elements), and its own page chrome stays in the section (editor.css .fe-modsec).
 */
const blocksModule = {
  key: "blocks", store: "block-diagram",
  async mount(element, options) {
    const tool = await blocks.mount(element, { pack: "../schematic-editor/symbol-pack/", ...options, chrome: true });
    blocksTool = tool;
    const owned = tool.destroy?.bind(tool);
    return Object.assign(tool, { panes: [...element.querySelectorAll(".fe-pane")], destroy() { if (blocksTool === tool) blocksTool = null; owned?.(); } });
  },
};

/**
 * BUG25: what the host's old Block Diagram / Interface sections (parts.blocks, parts.interface) now are. The tabs are modules
 * above, so these mount nothing; they answer the host's save and open for the diagram and relay nothing between views (the
 * Interface Definition reads the diagram itself).
 */
const stand = (kind) => ({
  meta: kind === "blocks" ? blocks.meta : ifdef.meta,
  mount: async () => ({
    on: () => {}, off: () => {},
    save: (format) => (kind === "blocks" ? blocksTool?.save(format) : undefined),
    load: (format, text) => (kind === "blocks" ? blocksTool?.load(format, text) : undefined),
  }),
});
export const legacy = { blocks: stand("blocks"), interface: stand("interface") };

export const MODULES = [
  module("requirements", "requirements", requirements),
  { key: "interface", store: "interface-definition", mount: (element, options) => ifdef.mount(element, { ...options, chrome: true, sourceStorage: sourceStorageFor(options.storage) }) },   // BUG25: the form tool, with its rail panes docked (it was the Block Diagram's second view)
  blocksModule,
  { key: "document", store: "doc-generator", follows: ["requirements", "interface", "blocks"], mount: (element, options) => mountDocgen(element, options) },   // BUG35b: follows the sources the shared project keeps

  module("solver", "solver", solver, { schemaUrl }),
  module("numbers", "number-systems", numbers),
  { key: "slide", store: "slides", feed: feedSlides, mount: (element, options) => slides.mount(element, { ...options, storage: slideStorage(options.storage) }) },   // BUG24b: the Slides tool replaces the built-in Slide view
];
