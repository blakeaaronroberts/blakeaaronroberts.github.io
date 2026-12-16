// SHELL2.14: the module tools that have a tab of their own in the Workbench, mounted through their own index.js with their
// chrome. `key` is the tab (tabs.js), `store` the folder their saved work has under the Workbench's storage prefix.
import * as solver from "../../logic/solver/src/index.js";
import * as numbers from "../../logic/number-systems/src/index.js";
import * as requirements from "../../requirements/src/index.js";
import * as docgen from "../../doc-generator/src/index.js";
import * as slides from "../../slides/src/index.js";

/** The function schema, addressed from here: the tools' own default is relative to their own pages. */
const schemaUrl = new URL("../../shared/src/logic/model/schema/function.schema.json", import.meta.url).href;

const module = (key, store, tool, extra = {}) => ({ key, store, mount: (element, options) => tool.mount(element, { ...options, chrome: true, ...extra }) });

/** BUG24b: the Slides tool wants { draft, edit } keys, not one prefix: a string prefix becomes the Workbench's own slides folder. */
export const slideStorage = (s) => (typeof s === "string" ? { draft: `${s}draft-v1`, edit: { storage: `${s}edit/figure-editor/`, timingStorage: `${s}edit/timing-diagram/` } } : s);

export const MODULES = [
  module("solver", "solver", solver, { schemaUrl }),
  module("numbers", "number-systems", numbers),
  module("requirements", "requirements", requirements),
  module("document", "doc-generator", docgen),   // BUG13: the Documentation Generator, the Systems Workbench's last tab
  { key: "slide", store: "slides", mount: (element, options) => slides.mount(element, { ...options, storage: slideStorage(options.storage) }) },   // BUG24b: the Slides tool replaces the built-in Slide view
];
