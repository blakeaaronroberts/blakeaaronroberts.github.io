// SHELL2.14: the module tools that have a tab of their own in the Workbench, mounted through their own index.js with their
// chrome. `key` is the tab (tabs.js), `store` the folder their saved work has under the Workbench's storage prefix.
import * as functionLab from "../../logic/function-lab/src/index.js";
import * as truthTable from "../../logic/truth-table/src/index.js";
import * as kmap from "../../logic/kmap/src/index.js";
import * as solver from "../../logic/solver/src/index.js";
import * as numbers from "../../logic/number-systems/src/index.js";
import * as requirements from "../../requirements/src/index.js";

/** The function schema, addressed from here: the tools' own default is relative to their own pages. */
const schemaUrl = new URL("../../shared/src/logic/model/schema/function.schema.json", import.meta.url).href;

const module = (key, store, tool, extra = {}) => ({ key, store, mount: (element, options) => tool.mount(element, { ...options, chrome: true, ...extra }) });

export const MODULES = [
  module("lab", "function-lab", functionLab, { schemaUrl }),
  module("truth", "truth-table", truthTable, { schemaUrl }),
  module("kmap", "kmap", kmap, { schemaUrl }),
  module("solver", "solver", solver, { schemaUrl }),
  module("numbers", "number-systems", numbers),
  module("requirements", "requirements", requirements),
];
