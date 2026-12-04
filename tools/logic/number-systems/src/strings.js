// N1.1: every on-screen string of the redesigned Number systems page, in one table, so Blake approves one list.
// A step names its string by `key`; its numbers come from the computation and fill the {name} slots. All are unapproved
// (docs/batches/N1.md). Steps for the other tasks add their keys in N1.3 to N1.6.

export const STEP = {
  expand: "Write each digit times its place value",
  sum: "Add the terms",
  divide: "Divide by {b}; keep the remainder",
  readUp: "Read the remainders from bottom to top",
  multiply: "Multiply the fraction by {b}; keep the whole part",
  readDown: "Read the whole parts from top to bottom",
  repeats: "The fraction repeats from row {k}",
  stopped: "Stopped after {k} digits",
  split: "Write each digit as {k} bits",
  pad: "Pad with zeros",
  group: "Group the bits in {k}s from the point",
};

export const STEP_KEYS = Object.keys(STEP);

/** The label of a step: its string with the {name} slots filled from `params`. */
export function say(key, params = {}) {
  const t = STEP[key];
  if (t === undefined) throw new Error(`no string for step "${key}"`);
  return t.replace(/\{(\w+)\}/g, (m, name) => (name in params ? String(params[name]) : m));
}

export const UI = {
  tasks: ["Convert", "Signed", "Add and subtract", "BCD", "Fixed point", "Floating point"],
  task: "Task",
  number: "Number",
  fromBase: "From base",
  toBase: "To base",
  answer: "Answer",
  convertedBack: "Converted back",
  workedSteps: "Worked steps",
  reference: "Reference",
  stepThrough: "Step through",
  nextStep: "Next step",
  previousStep: "Previous step",
};

// N1.2: the frame's strings (all unapproved).
export const COLS = {
  divide: "Divide", quotient: "Quotient", remainder: "Remainder", digit: "Digit",
  multiply: "Multiply", product: "Product", wholePart: "Whole part",
  bits: "Bits", decimal: "Decimal", binary: "Binary", hex: "Hexadecimal", bcd: "BCD", system: "System",
};

export const FRAME = {
  empty: "Type a number, or choose a sample.",
  later: "This task is built in a later step. It is not available yet.",
  refDigits: "Digits",
  refRanges: "Ranges",
  refSame: "The same bits in each system",
  noBcd: "none",
  rangeFor: "{n} bits",
  stepOf: "Step {i} of {n}",
  sample: "Choose a sample…",
  checkFailed: "The check does not match the answer.",
  cut: "cut after {k} digits",
};

/** Samples for Convert: our own examples, each [label, number, from, to]. */
export const CONVERT_SAMPLES = [
  ["2A.C hexadecimal to decimal", "2A.C", 16, 10],
  ["156 decimal to hexadecimal", "156", 10, 16],
  ["0.3 decimal to binary", "0.3", 10, 2],
  ["10110110.1 binary to hexadecimal", "10110110.1", 2, 16],
  ["45.25 decimal to binary", "45.25", 10, 2],
];

/** Fill the {name} slots of `text` from `params`. */
export const fill = (text, params = {}) => text.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
