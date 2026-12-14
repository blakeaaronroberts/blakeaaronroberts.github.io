// Function Lab: every word the page shows (BUG5).

export const S = {
  name: "Function Lab",
  expression: "Function",
  hint: "Type the function once, such as  F = AB + A'C . One output per line, or separated by  ; . Every view below uses it.",
  startWith: "F = AB + A'C + BC",
  open: "Open a file",
  openTitle: "A function file, or a circuit file (its function is read)",
  inputGroup: "Function",
  exportFunction: "Function file",
  views: "Views",
  viewTable: "Truth table",
  viewMap: "Karnaugh map",
  viewCircuit: "Circuit",
  viewSteps: "Algebra steps",
  output: "Output",
  style: "Gates",
  styleSop: "AND-OR",
  stylePos: "OR-AND",
  styleNand: "NAND only",
  dontCares: "This function has don't cares. The views keep them; typing in the box replaces the function without them.",
  drawingAlt: "Gate circuit of {names}",
  noDrawing: "The drawing could not be made: {why}",
  notCircuit: "That file could not be read: {why}",
};

export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? "");
