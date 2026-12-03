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
