// The suite's tool list: one place, read by every tool's toolbar (the Tools menu) and checked against the site navbar in
// _quarto.yml by test/tools.test.js. No DOM here, so tests can import it.
//
// `path` is relative to the tools/ folder and ends with a slash, as the page is served. `name` is the text the navbar shows.

export const TOOLS = [
  { id: "figure-editor", name: "Figure Editor", path: "figure-editor/", group: "Editors" },
  { id: "schematic-editor", name: "Schematic Editor", path: "schematic-editor/", group: "Editors" },
  { id: "timing-diagram", name: "Timing Diagram", path: "timing-diagram/", group: "Editors" },
  { id: "truth-table", name: "Truth Table (draft)", path: "logic/truth-table/", group: "Logic tools" },
  { id: "kmap", name: "K-map (draft)", path: "logic/kmap/", group: "Logic tools" },
  { id: "solver", name: "Boolean Solver (draft)", path: "logic/solver/", group: "Logic tools" },
  { id: "analyze", name: "Circuit Analyser (draft)", path: "logic/analyze/", group: "Logic tools" },
  { id: "number-systems", name: "Number Systems (draft)", path: "logic/number-systems/", group: "Logic tools" },
];

/** The folder that holds every tool, as an absolute URL: this module sits in tools/shared/src/. */
export const TOOLS_BASE = new URL("../../", import.meta.url);

/** The address of a tool's page, from any page. */
export const toolHref = (tool) => new URL(tool.path, TOOLS_BASE).href;

export const toolById = (id) => TOOLS.find((t) => t.id === id) ?? null;
