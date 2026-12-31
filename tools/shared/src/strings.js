// Shared UI strings (GUIDE1). Wording is mine; Blake edits it here.
export const STRINGS = {
  guide: "Guide",
  guideTip: "Guide for this tool",
  guideClose: "Close guide",
  guideTitle: "Guide",
  guideFrame: "Guide for this tool",
  saveToSlides: "Save to slides",
  savedToSlides: "Saved {name} to the slides library.",
  guideMove: "Drag to move the guide",
  savedAside: "The saved work could not be opened, so this starts empty. The old copy is kept in this browser as \"{key}\". {message}",
  savedBlocked: "The saved work could not be opened, and no copy of it could be made. It is left as it was, so new work is not saved here: save a file. {message}",
};

export const EDITOR = {
  export: "Export",
  paste: "Paste",
  copy: "Copy",
  fit: "Fit",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  keys: "Keys",
  help: "Help",
  symbols: "Symbols",
  selection: "Selection",
  undoRedoCtrlShiftZ: "Undo, redo (Ctrl+Shift+Z also redoes)",
  copyCutPasteSelectAll: "Copy, cut, paste, select all",
  saveTheProjectAsA: "Save the project as a .zip",
  openTheExportWindow: "Open the Export window",
  deleteTheSelection: "Delete the selection",
  moveTheSelectionOneGrid: "Move the selection one grid step; pan when nothing is selected",
  arrowKeys: "Arrow keys",
  addToOrRemoveFrom: "Add to or remove from the selection",
  boxSelect: "Box select",
  dragOnEmptyCanvas: "Drag on empty canvas",
  zoom: "Zoom",
  mouseWheelAnd: "Mouse wheel, + and −",
  pan: "Pan",
  spaceDragMiddleButtonDrag: "Space+drag, middle button+drag",
  fitTheDrawingInThe: "Fit the drawing in the window",
  cancelWhatYouAreDoing: "Cancel what you are doing, go back to the first tool, or clear the selection",
  esc: "Esc",
  showOrHideTheSide: "Show or hide the side pane",
  showOrHideThisList: "Show or hide this list",
  machineMenus: "Machine menus",
  couldNotSaveToThis: "Could not save to this browser.",
  gridStepClickToChange: "Grid step; click to change",
  diagram: "Diagram",
};

export const EXPORTS = {
  output: "Output",
};

export const EXPORTWIN = {
  slidesMarkdown: "Slides (Markdown)",
  data: "Data",
  hardware: "Hardware",
  figures: "Figures",
  project: "Project",
  noFiles: "No files",
  fileAbout: "{count} file{count2}, about {total}",
  export: "Export",
  close: "Close",
  what: "What",
  contents: "Contents",
  files: "Files",
  cancel: "Cancel",
  selectNone: "Select none",
  selectAll: "Select all",
  options: "Options",
  files2: "Files ({count}{count2})",
  workingOutTheFiles: "Working out the files...",
  couldNotListTheFiles: "Could not list the files ({message}).",
  writing: "Writing...",
  exportCycles: "Export cycles",
};

export const PROVIDER = {
  theDiagramItsFigureAnd: "The diagram, its figure and any tables, as one ZIP.",
  slideFrame: "Slide frame",
  figure: "Figure",
  png300Dpi: "PNG, 300 dpi",
  format: "Format",
  slideSize: "Slide size",
  writingTheProject: "Writing the project...",
  wrote: "Wrote {name}.",
  exported: "Exported {list}.",
};

export const SHELLUI = {
  dockRight: "Dock right",
  dockLeft: "Dock left",
  selection: "Selection",
  open: "Open",
  redo: "Redo",
  undo: "Undo",
  openSaveAndExport: "Open, save and export",
  cycles: "Cycles",
  loading: "Loading…",
};

export const FORM = {
  export: "Export",
  help: "Help",
  results: "Results",
  showOrHideThisList: "Show or hide this list",
  showOrHideTheSide: "Show or hide the side pane",
  openTheExportWindow: "Open the Export window",
  undoRedoCtrlShiftZ: "Undo, redo (Ctrl+Shift+Z also redoes)",
};

export const EMBED = {
  yourEditsAreNotKept: "Your edits are not kept.",
};

export const PROJECTNAME = {
  projectName: "Project name",
  typeAName: "Type a name",
  files: "Files: {stem}_…",
};

export const OUTPUT = {
  markdown: "Markdown",
  downloadPNG: "Download PNG",
  downloadSVG: "Download SVG",
  copyFormat: "Copy format",
  copyAs: "{text}: copy as {label}",
  copyAs2: "Copy as {label}",
  formats: "{name} formats",
  output: "Output",
  copyAndExport: "{currentLabel} copy and export",
  copyOutput: "Copy output",
  copyOutputAs: "Copy output as {label}",
  exportOutput: "Export output",
  copyNowWrites: "Copy now writes {label}.",
  copiedAs: "Copied {name} as {label}.",
  downloaded: "Downloaded {download}.",
  couldNotCopyOrExport: "Could not copy or export {currentLabel}: {error}",
};

export const SOURCE = {
  useThisSource: "Use this source",
  uploadSource: "Upload source",
  clear: "Clear",
  saveSource: "Save source",
  copy: "Copy",
};

export const SVINPUT = {
  openSv: "Open .sv…",
  file: "File ",
  pasteSystemVerilogHereOrOpen: "Paste SystemVerilog here, or open a .sv file.",
  systemverilogSource: "SystemVerilog source",
  synthesisEngineDownload: "Synthesis engine download",
  cancel: "Cancel",
  notNow: "Not now",
  download: "Download",
  keptInThisBrowserSo: "Kept in this browser so it downloads once. Clearing site data removes it.",
  loadModule: "Load module",
  theImportRunsInThis: "The import runs in this browser; nothing is uploaded. Code with always_comb loads a synthesis engine (18 MB, once) when you load it. Combinational modules only. The limit is {MAX_INPUT_BYTES} KB in all.",
  topModule: "Top module ",
  selectThisLine: "Select this line",
  downloadingTheSynthesisEngineOf: "Downloading the synthesis engine, {doneAll} of {totalAll} MB (once)",
  preparingTheSynthesisEngine: "Preparing the synthesis engine",
  synthesising: "Synthesising",
  theSynthesisEngineIsMB: "The synthesis engine is {e6} MB. Download it now?",
  importing: "Importing…",
  loadedModule: "Loaded module {top}.",
  theImportWasCancelled: "The import was cancelled.",
  theSynthesisEngineCouldNot: "The synthesis engine could not be loaded ({message}). Structural code still loads; code with always_comb needs it. Try again.",
  moreThanOneModuleCould: "More than one module could be the top. Choose one, then load again.",
  refusedThisIsASequential: "Refused: this is a sequential module. It has state, so it has no truth table; the analyzer takes combinational logic only.",
  refusedThisModuleIsNot: "Refused: this module is not combinational.",
  nothingWasLoaded: "{count}; nothing was loaded.",
  isTooLargeKBAnd: "{name} is too large: {count} KB, and the limit is {MAX_INPUT_BYTES} KB in all.",
};

export const EDITORHTML = {
  selection: "Selection",
  export: "Export",
};

export const FORMHTML = {
  keys: "Keys",
  keys2: "Keys (?)",
};

export const SHELLHTML = {
  sidePanes: "Side panes",
  sidePane: "Side pane",
  close: "Close",
  workspace: "Workspace",
  keys: "Keys",
  sheet: "Sheet",
};

export const SYMBOLSHTML = {
  noSymbolsMatch: "No symbols match.",
  place: "Place",
};

export const fill = (text, params = {}) => text.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
