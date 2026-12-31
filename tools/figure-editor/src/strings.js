// The Workbench and Figure Editor on-screen strings (BUG13, STR1.11). Edit them in ../strings.md.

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
  diagramFile: "Diagram file",
  noDrawing: "No drawing: {message}",
};

export const BAR = {
  modules: "Modules",
  toolbar: "Workbench",
  timingViews: "Timing views",
  tool: "Tool",
  edit: "Edit",
  clipboard: "Clipboard",
  view: "View",
  grid: "Part grid: snap step for parts",
  file: "File",
  cycles: "Cycles",
  help: "Help",
  fileEnd: "Open, save and export",
  more: "More tools and settings",
  machineMenus: "Machine menus",
  tabFail: "The {key} tab could not load: {message}",
};

export const TABS = {
  figure: "Schematic Editor",
  timing: "Timing Diagram",
  sim: "Simulator",
  function: "Function Lab",
  fsm: "State Machine",
  sv: "SystemVerilog",
  spice: "SPICE",
  waveforms: "Waveforms",
  requirements: "Engineering Requirements",
  interface: "Interface Definition",
  blocks: "Block Diagram",
  document: "Doc Generator",
  solver: "Solver",
  numbers: "Number systems",
  slide: "Slide",
};

export const STEP = {
  spiceName: "SPICE",
  spice: "SPICE simulation is not built yet.",
  waveformsName: "Waveforms",
  waveforms: "Waveform viewing comes with SPICE.",
  noFunction: "Add an input and an output in the Schematic, or write a function here.",
  switchToSee: "This circuit stores state. Switch to Sequential to see its state and outputs.",
  storesState: "This circuit stores state.",
  noMachine: "Add a flip-flop in the Schematic to start a state machine.",
  switchToTable: "This circuit stores state. Switch to Sequential to draw its state table.",
  hiddenPart: "This part is drawn in Combinational mode only.",
  noCircuit: "Add a component in the Schematic to draw the circuit.",
  noTruth: "Add an input and an output in the Schematic to draw the truth table.",
  noKmap: "Choose one of the design's outputs to draw its K-map.",
  noWavedrom: "No WaveDrom source was given.",
  designHasNo: "This design has no {part}.",
};

export const LAYOUT = {
  schematic: "Schematic only",
  below: "Timing diagram below the schematic",
  beside: "Timing diagram beside the schematic",
};

export const MENU = {
  svg: "SVG",
  png: "PNG",
  cycles: "Cycles",
  copyLog: "Copy log",
  saveLog: "Save log",
  copyReport: "Copy report",
  saveScenario: "Save scenario",
  tableMarkdown: "Markdown table",
  tableLatex: "LaTeX table",
  formsLatex: "LaTeX equations",
  tableCsv: "CSV table",
  formsVerilog: "Verilog assign",
  functionFile: "Function file",
  systemVerilog: "SystemVerilog",
  testbench: "Testbench",
  automatic: "Automatic",
  sideBySide: "Side by side",
  stacked: "Stacked",
  closeSplit: "Close split",
  openBeside: "Open beside",
  layouts: "Layouts",
  copied: "Copied.",
  copyAbove: "Copy the text above.",
};

export const FN = {
  truthTable: "Truth table",
  kmap: "K-map",
  circuit: "Circuit",
  algebra: "Algebra",
  sop: "AND-OR (sum of products)",
  nand: "NAND only",
  pos: "OR-AND (product of sums)",
  follows: "Function follows the circuit",
  readonly: "Next-state and output functions of the state machine (read only)",
  noFunction: "The circuit has no function.",
  noMachineFunctions: "The state machine has no next-state or output functions.",
  noOutput: "The circuit has no output called {name}.",
  matches: "Circuit matches the function",
  differs: {
    one: "Circuit differs from the function at row {rows}",
    other: "Circuit differs from the function at rows {rows}",
  },
  build: "Build circuit from function",
  built: {
    one: "Built the circuit from the function: {gates} gate, {style}. Undo (Ctrl+Z) brings the figure back.",
    other: "Built the circuit from the function: {gates} gates, {style}. Undo (Ctrl+Z) brings the figure back.",
  },
  buildFail: "Could not build the circuit: {message}",
  follow: "Follow the circuit",
  notRebuilt: "The circuit was not rebuilt: {message}",
  gateCircuit: "Gate circuit of {names}",
};

export const CASES = {
  title: "Truth table to timing diagram",
  schematicNets: "Schematic nets",
  arbitrary: "Arbitrary inputs and outputs",
  inputPorts: "Input ports",
  outputNets: "Output nets",
  sourceSummary: "CSV or tab-separated source",
  source: "Truth table source",
  actions: "Truth table actions",
  create: "Generate empty table",
  autofill: "Autofill values",
  check: "Check table against circuit",
  latex: "LaTeX table",
  latexLabel: "Generated LaTeX table",
  latexActions: "LaTeX table actions",
  saveCopy: "Save a copy",
  exportTex: "Export .tex",
};

export const SV = {
  note: "The import runs in this browser; nothing is uploaded. Code with always_comb or always_ff loads a synthesis engine (18 MB, once) when you load it. The limit is {limit} KB in all.",
  notExported: "Not exported: {where}: {message}{more}.",
  more: " (and {count} more)",
  follow: "Follow the circuit",
  module: "Module",
  testbench: "Testbench",
  edited: "Edited here; not loaded into the circuit",
  loaded: "The circuit was loaded from this source",
  follows: "SystemVerilog follows the circuit",
};

export const MARKS = {
  pairs: "{word} pairs with {partner} on line {line}.",
  noMatch: "{word} has no match.",
  line: "Line {line}: {messages}",
  summary: {
    one: "{count} line has a problem: {lines}.",
    other: "{count} lines have problems: {lines}.",
  },
};

export const FSM = {
  host: {
    open: "Open in FSM Editor",
    noCircuit: "There is no circuit to hand over.",
    noStorage: "This browser would not keep the hand-off.",
    noSv: "There is no SystemVerilog to hand over.",
  },
  notCircuit: "This is not a circuit file.",
  notMachine: "This circuit could not be read as a state machine.",
  cannotShow: "The FSM Editor could not show this machine.",
};

export const fill = (text, params = {}) => text.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
