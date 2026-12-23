// The suite's tool list: one place, read by the logic tools' shell (the title) and checked against the Tools menu in the
// site navbar (_quarto.yml) by test/shell.test.js. The main tool comes first; the rest are listed under "Module pages".
// No DOM here, so tests can import it.
//
// `path` is relative to the tools/ folder and ends with a slash, as the page is served. `name` is the text the navbar shows.
// `nav: false`: the page stays (old addresses work) but the navbar does not link it.

export const TOOLS = [
  { id: "figure-editor", name: "Workbench", path: "workbench/", group: "Main tool" },
  { id: "schematic-editor", name: "Schematic Editor", path: "schematic-editor/", group: "Module pages" },
  { id: "timing-diagram", name: "Timing Diagram", path: "timing-diagram/", group: "Module pages" },
  { id: "function-lab", name: "Function Lab", path: "logic/function-lab/", group: "Module pages" },
  { id: "truth-table", nav: false, name: "Truth Table", path: "logic/truth-table/", group: "Module pages" },
  { id: "kmap", nav: false, name: "K-map", path: "logic/kmap/", group: "Module pages" },
  { id: "solver", name: "Boolean Solver", path: "logic/solver/", group: "Module pages" },
  { id: "analyze", nav: false, name: "Circuit Analyzer", path: "logic/analyze/", group: "Module pages" },
  { id: "number-systems", name: "Number Systems", path: "logic/number-systems/", group: "Module pages" },
  { id: "adder-delay", nav: false, name: "Adder delay and critical path", path: "logic/adder-delay/", group: "Module pages" },
  { id: "setup-hold", nav: false, name: "Setup and hold timing", path: "logic/setup-hold/", group: "Module pages" },
  { id: "block-diagram", name: "Block Diagram", path: "block-diagram/", group: "Module pages" },
  { id: "fsm-editor", name: "FSM Editor", path: "fsm-editor/", group: "Module pages" },
  { id: "interface-definition", name: "Interface Definition", path: "interface-definition/", group: "Module pages" },
  { id: "requirements", name: "Requirements", path: "requirements/", group: "Module pages" },
  { id: "doc-generator", name: "Documentation Generator", path: "doc-generator/", group: "Module pages" },
  { id: "md-to-latex", name: "Markdown to LaTeX", path: "md-to-latex/", group: "Module pages" },
  { id: "slides", name: "Slides", path: "slides/", group: "Module pages" },
];

/** The folder that holds every tool, as an absolute URL: this module sits in tools/shared/src/. */
export const TOOLS_BASE = new URL("../../", import.meta.url);

/** The address of a tool's page, from any page. */
export const toolHref = (tool) => new URL(tool.path, TOOLS_BASE).href;

export const toolById = (id) => TOOLS.find((t) => t.id === id) ?? null;
