// The Workbench host's on-screen strings (BUG13). Edit them in ../strings.md.

export const W = {
  switchLabel: "Workbench",
  circuits: "Circuits",
  systems: "Systems",
  gatesLabel: "Gates to build with",
  functionViews: "Function views",
  output: "Output",
  svFiles: "SystemVerilog files",
  svTestbench: "SystemVerilog testbench",
  exportMenu: "{title}: export",
  layout: "Layout",
  split: "Split",
  splitView: "Split view",
  embedGet: "Get embed code",
  embedCode: "Embed code",
  numberSystems: "Number systems",
  close: "Close",
  numberFail: "Could not open Number systems: {message}",
  tableSource: "Table source",
  findLabel: "Find an element",
  findPlaceholder: "Search elements",
  findResults: "Matching elements",
  findCount: "{count} found",
  findNone: "No element matches “{query}”",
  recent: "Recent",
};

export const fill = (text, params = {}) => text.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
