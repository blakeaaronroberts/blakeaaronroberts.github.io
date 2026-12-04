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
  // N1.3: Signed (all unapproved)
  range: "Check the range for {n} bits",
  magnitude: "Write the magnitude in {n} bits",
  sameBits: "A value of 0 or more is written the same way in every system it fits",
  signBit: "Sign-magnitude: set the leftmost bit to 1",
  invert: "Invert every bit of the magnitude (ones' complement)",
  addOne: "Add 1 (two's complement)",
  weights: "Check by weights",
  pattern: "Write the pattern in {n} bits",
  lookSign: "Look at the leftmost bit",
  clearSign: "Sign-magnitude: clear the leftmost bit",
  invertAll: "Invert every bit",
  readMagnitude: "Read the bits as the magnitude",
  readValue: "Read the bits as a number",
  extendSign: "Sign extension: copy the leftmost bit into the {k} new bits",
  extendMag: "Sign extension: keep the sign bit leftmost and fill the {k} new bits with 0",
  extendZero: "Fill the {k} new bits with 0",
  // N1.4: Add and subtract (all unapproved)
  addColumns: "Add the columns from the right; a column that reaches {b} writes the rest and carries 1",
  addInverted: "Add A, the changed B and 1 (the carry into the right column is 1)",
  invertB: "Invert every bit of B",
  complementB: "Replace each digit of B by {m} minus that digit",
  columnGrid: "Carries, the two numbers and the sum",
  unsignedOverflow: "Unsigned: a carry out of the left column means the sum does not fit in {n} bits",
  twosFlag: "Two's complement: compare the carry into and out of the sign column",
  borrow: "Carry out 1 means no borrow; carry out 0 means a borrow",
  checkValue: "Check by value",
  // N1.5: BCD (all unapproved)
  bcdEncode: "Write each digit of {name} as 4 bits",
  bcdPlain: "Compare with the number in plain binary",
  bcdPad: "Pad on the left with {k} zero bits to make whole groups of 4",
  bcdGroup: "Split the bits into groups of 4",
  bcdRead: "Read each group as a decimal digit",
  bcdAdd: "Add each pair of digits and the carry as 4-bit numbers; if the sum is more than 1001 (9), add 0110",
  bcdJoin: "Write the corrected digits; a final carry is a new leading digit 0001",
  // N1.6: Fixed point and Floating point (all unapproved). "text" shows a label the shared fixed-point and IEEE modules already write.
  text: "{label}",
  fxScale: "Multiply by 2^{n} to get the raw integer",
  fxRange: "Check that the raw integer fits",
  fxBits: "Write the raw integer in {w} bits",
  fxPoint: "Put the binary point after the first {m} bits",
  fxOperand: "Write {name} as a raw integer and as bits",
  flSign: "Sign bit: 1 for a negative number, 0 otherwise",
  flExponent: "Add the bias {bias} to the exponent",
  flFraction: "Keep the bits after the leading digit as the fraction",
  flPack: "Pack the sign, exponent and fraction",
  flUnpack: "Split the bits into sign, exponent and fraction",
  flRead: "Rebuild the number from the fields",
  flOperand: "Write {name} in the format",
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
  value: "Value",
  width: "Width in bits",
  enteredAs: "Entered as",
  system: "System",
  extendTo: "Extend to",
  readBack: "Read back by weights",
  checkedByValue: "Checked by value",
  firstNumber: "First number",
  secondNumber: "Second number",
  operation: "Operation",
  ops: { add: "Add", sub: "Subtract" },
  carry: "Carry",
  carryOutHead: "Out",
  column: "Column",
  sumRow: "Sum",
  bcdModes: { encode: "Decimal to BCD", decode: "BCD to decimal", add: "Add in BCD" },
  bcdNumber: "Number",
};

// N1.2: the frame's strings (all unapproved).
export const COLS = {
  divide: "Divide", quotient: "Quotient", remainder: "Remainder", digit: "Digit",
  multiply: "Multiply", product: "Product", wholePart: "Whole part",
  bcdCols: ["Place", "A", "B", "Carry in", "A + B + carry", "More than 9?", "Add 0110", "Digit", "Carry out"],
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
  extendedTo: "Extended to {k} bits",
  doesNotFit: "does not fit",
  rangeHead: ["System", "Smallest", "Largest", "Fits"],
  addOverflow: "! overflow, it does not fit in {n} bits",
  yes: "yes",
  no: "no",
};

/** Samples for Signed: [label, text, base, width, system, extend]. */
export const SIGNED_SAMPLES = [
  ["-45 as 8 bits", "-45", 10, 8, "twos", null],
  ["1011 0100 as 8-bit two's complement", "10110100", 2, 8, "twos", null],
  ["1011 as 4-bit two's complement, extended to 8 bits", "1011", 2, 4, "twos", 8],
  ["200 as 8 bits", "200", 10, 8, "twos", null],
  ["F0 as 8-bit sign-magnitude", "F0", 16, 8, "signmag", null],
];

/** Samples for Add and subtract: [label, a, b, base, width, op]. */
export const ADD_SAMPLES = [
  ["0110 + 0101 as 4 bits", "0110", "0101", 2, 4, "add"],
  ["1001 + 1100 as 4 bits", "1001", "1100", 2, 4, "add"],
  ["3A + 2F hexadecimal", "3A", "2F", 16, 8, "add"],
  ["245 + 316 in base 7", "245", "316", 7, 8, "add"],
  ["0011 − 0101 as 4 bits", "0011", "0101", 2, 4, "sub"],
  ["5C − 2F hexadecimal", "5C", "2F", 16, 8, "sub"],
];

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

/** Samples for BCD: [label, mode, a, b]. */
export const BCD_SAMPLES = [
  ["395 to BCD", "encode", "395", ""],
  ["0011 1001 0101 to decimal", "decode", "0011 1001 0101", ""],
  ["58 + 27 in BCD", "add", "58", "27"],
  ["99 + 99 in BCD", "add", "99", "99"],
  ["1010 is not a BCD digit", "decode", "0001 1010", ""],
];
