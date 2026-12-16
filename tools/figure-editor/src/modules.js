// SHELL2.14: the module tools that have a tab of their own in the Workbench, mounted through their own index.js with their
// chrome. `key` is the tab (tabs.js), `store` the folder their saved work has under the Workbench's storage prefix.
import * as solver from "../../logic/solver/src/index.js";
import * as numbers from "../../logic/number-systems/src/index.js";
import * as requirements from "../../requirements/src/index.js";
import * as docgen from "../../doc-generator/src/index.js";
import * as slides from "../../slides/src/index.js";
import * as ifdef from "../../interface-definition/src/index.js";
import * as blocks from "../../block-diagram/src/index.js";

/** The function schema, addressed from here: the tools' own default is relative to their own pages. */
const schemaUrl = new URL("../../shared/src/logic/model/schema/function.schema.json", import.meta.url).href;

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
    const tool = await blocks.mount(element, { ...options, chrome: true });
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
  module("interface", "interface-definition", ifdef),   // BUG25: the form tool, with its rail panes docked (it was the Block Diagram's second view)
  blocksModule,
  module("document", "doc-generator", docgen),

  module("solver", "solver", solver, { schemaUrl }),
  module("numbers", "number-systems", numbers),
  { key: "slide", store: "slides", mount: (element, options) => slides.mount(element, { ...options, storage: slideStorage(options.storage) }) },   // BUG24b: the Slides tool replaces the built-in Slide view
];
