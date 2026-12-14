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
  // BUG15: Codes (all unapproved)
  grayEncode: "Keep the leftmost bit; each next Gray bit is the XOR of two neighboring binary bits",
  grayDecode: "Keep the leftmost bit; each next binary bit is the last binary bit XOR the Gray bit",
  xs3Encode: "Add 3 to each decimal digit and write it as 4 bits",
  xs3Decode: "Read each group of 4 bits and subtract 3",
  offsetBias: "The bias for {n} bits is half of the number of patterns",
  offsetAdd: "Add the bias to the value",
  offsetSubtract: "Read the bits as unsigned, then subtract the bias",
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
  tasks: ["Convert", "Signed", "Add and subtract", "BCD", "Fixed point", "Floating point", "Codes"],
  codeModes: { gray: "Binary to Gray", ungray: "Gray to binary", xs3: "Decimal to excess-3", unxs3: "Excess-3 to decimal", offset: "Decimal to offset binary", unoffset: "Offset binary to decimal" },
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
  name: "Number systems converter",
  sample: "Sample",
  valueGroup: "Value",
  format: "Format",
  operands: "Operands",
  rounding: "Rounding",
  representation: "Representation",
  onOverflow: "On overflow",
  integerBits: "Integer bits, m",
  fractionBitsN: "Fraction bits, n",
  exponentBits: "Exponent bits",
  fractionBits: "Fraction bits",
  outputs: { codes: "Code conversion", add: "Binary addition", bcd: "BCD conversion", convert: "Base conversion", signed: "Signed number", fixed: "Fixed-point output", float: "Floating-point output" },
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
  typeName: "Type {name}, or choose a sample.",
  hints: {
    fixed: "Qm.n has m integer bits and n fraction bits, m + n bits in all. In a signed (two's complement or sign-magnitude) format the sign bit is one of the m integer bits, so Q1.15 is 16 bits. An unsigned format is written UQm.n. A value is a decimal such as -2.75 or a fraction such as 1/3; a bit pattern is hexadecimal, or binary with the prefix 0b.",
    float: "A value is a decimal such as 0.1, a fraction such as 1/3, or inf, -inf, nan or -0. A bit pattern is hexadecimal, or binary with the prefix 0b. With the entry set to Value, each operand is first rounded to the format.",
  },
};

/** Names shown in selectors and tables. */
export const NAMES = {
  system: { unsigned: "Unsigned", signmag: "Sign-magnitude", ones: "Ones' complement", twos: "Two's complement" },
  base: { 2: "Binary", 10: "Decimal", 16: "Hexadecimal" },
  baseWord: { 2: "binary", 10: "decimal", 16: "hexadecimal" },
  digitHelp: { 2: "use 0 and 1", 10: "use 0 to 9", 16: "use 0 to 9 and A to F" },
  op: { convert: "Convert", add: "Add", sub: "Subtract", mul: "Multiply" },
  entry: { value: "Value", bits: "Bit pattern" },
  float: { half: "Half (16 bits)", single: "Single (32 bits)", double: "Double (64 bits)", custom: "Custom" },
  representation: { 1: "Two's complement", sm: "Sign-magnitude", 0: "Unsigned" },
  overflow: { wrap: "Wrap around", saturate: "Saturate" },
  field: { sign: "Sign", exponent: "Exponent", fraction: "Fraction" },
  flag: { invalid: "invalid", overflow: "overflow", underflow: "underflow", inexact: "inexact" },
  floatClass: { subnormal: "subnormal", infinity: "infinity", nan: "NaN" },
};

/** Entry errors. */
export const ERRORS = {
  width: "The width must be a whole number from 1 to {max}.",
  signNotDecimal: "A sign goes only with decimal entry. A {base} entry is a bit pattern; choose decimal to enter a negative number.",
  signNeedsDigits: "A sign needs digits after it.",
  noDigits: "No digits after the prefix.",
  notDigit: "\"{ch}\" is not a {base} digit ({help}).",
  baseRange: "A base must be a whole number from 2 to 16.",
  noSign: "{which}: a sign is not used here. Type the digits only.",
  wholeOnly: "{which}: only whole numbers are added here.",
  firstTooWide: "First number needs {len} bits, but the width is {n}.",
  secondTooWide: "Second number needs {len} bits, but the width is {n}.",
  maxDigits: "Use at most {max} digits.",
  maxDigitsBits: "Use at most {max} digits ({bits} bits).",
  decimalOnly: "{which}: type decimal digits only (0 to 9).",
  bitsOnly: "Type bits only (0 and 1).",
  groupsOf4: "Use bits 0 and 1, in groups of 4.",
  notXs3: "{group} is not an excess-3 digit. The digits run from 0011 to 1100.",
  integerOnly: "Type a whole number, such as -45.",
  offsetRange: "The value does not fit. The range is {min} to {max}.",
  tooManyBits: "The pattern has more than {n} bits.",
  notBcd: "{g} is not a BCD digit: it is {v} in decimal. A BCD digit is 0000 to 1001.",
  chooseSystem: "Choose a system.",
  tooWide: "{source} needs {len} bits, but the width is {n}. The largest pattern is {largest}.",
  newWidth: "The new width must be a whole number larger than {n}, up to {max}.",
};

/** Text written into worked steps and answer lines. */
export const TEXT = {
  codeOut: { gray: "Gray", ungray: "Binary", xs3: "Excess-3", unxs3: "Decimal", offset: "Offset binary", unoffset: "Decimal" },
  column: "column {i}: {terms} = {rest}: write {digit}, carry {carry}",
  carryOut: "carry out {c}",
  withCarry: "{sum}, carry out {c}",
  invertedB: "Inverted B",
  complementedB: "{m} − B digits",
  noBorrow: "A is not less than B, so there is no borrow and the answer is not negative",
  hasBorrow: "A is less than B: there is a borrow, so the answer is negative",
  difference: "Difference",
  wrapped: "{a} − {b} = {d} (the digits are {base}^{n} − {m} = {want})",
  borrow: "Borrow",
  borrowNo: "no, {a} − {b} = {d}",
  borrowYes: "yes, {a} − {b} is negative",
  sum: "Sum",
  unsignedOver: "carry out 1: the sum does not fit, so unsigned overflow",
  unsignedFits: "carry out 0: the sum fits, so no unsigned overflow",
  carryIn: "carry into the sign column: {c}",
  carryOff: "carry out of the sign column: {c}",
  twosOver: "different, so two's-complement overflow",
  twosFits: "the same, so no two's-complement overflow",
  unsignedRange: "unsigned: {line}, range {min} to {max}: {fit}",
  twosRange: "two's complement: {line}, range {min} to {max}: {fit}",
  fits: "fits",
  doesNotFit: "does not fit",
  flagsAgree: "the flags agree with the range test: {answer}",
  unsigned: "Unsigned",
  twos: "Two's complement",
  digitsAgree: "the digits agree",
  digitsDisagree: "the digits do not agree",
  theNumber: "the number",
  plainBinary: "{d} in plain binary = {plain}",
  bcdBits: "BCD has {bcd} bits; plain binary has {plain}",
  readGroups: "read each group as a digit: {back}",
  bcd: "BCD",
  plainBinaryLabel: "Plain binary",
  readsBack: "{bcd} reads back as {back}",
  bitCount: "{n} bits",
  groupCount: { one: "{n} group of 4 bits", other: "{n} groups of 4 bits" },
  writeDigits: "write each digit of {value} as 4 bits: {bits}",
  groupsAgree: "the groups agree (leading zero groups aside)",
  groupsDisagree: "the groups do not agree",
  decimal: "Decimal",
  corrected: { one: "{n} digit corrected", other: "{n} digits corrected" },
  noneCorrected: "no digit needed correcting",
  fitsIn: "{v} fits in {list}",
  fitsNone: "{v} fits in none",
  notIn: "; does not fit in {list}",
  negative: "{bit}, so the number is negative",
  notNegative: "{bit}, so the number is not negative",
  valueIs: "{bits} = {mag}, so the value is {value}",
  negativeZero: " (negative zero)",
  none: "(none)",
  overflowLine: "! overflow, {name}: {message}",
  rangeIs: "the range is {min} to {max}",
  rawLine: "{text} = raw {raw} = {bits}",
  readsRaw: "the bits read back as raw {raw}, which is {value}",
  withinStep: "within one step of what was typed",
  rawAgrees: "raw {x} {op} {y} agrees",
  hex: "Hexadecimal",
  value: "Value",
  rounded: "Rounded",
  storedAs: "stored as {value}",
  storedError: "; stored minus typed is {error}",
  overflow: "Overflow",
  saturated: "! overflow (saturated); the exact result {exact} does not fit",
  wrappedAround: "! overflow (wrapped around); the exact result {exact} does not fit",
  rebuild: "the fields rebuild {exact}",
  withinUlpTyped: "within one unit of the last place of what was typed",
  withinUlpExact: "within one unit of the last place of the exact result",
  equalsExact: "equals the exact result",
  allOnesNan: "the exponent bits are all 1s: NaN",
  allOnesInf: "the exponent bits are all 1s: infinity",
  signNeg: "negative, so the sign bit is {s}",
  signPos: "not negative, so the sign bit is {s}",
  subnormalField: "field 0 stands for 2^{emin}, and the leading bit is 0",
  expZero: "all exponent bits are 0",
  expOnes: "all exponent bits are 1",
  significand: "significand {s}; drop the leading {lead}",
  bits: "Bits",
  flag: "Flag",
  cls: "Class",
  magnitudeIn: "Magnitude {mag} in {n} bits",
  setSign: "Set the sign bit to 1",
  addOne: "Add 1",
  clearSign: "Clear the sign bit",
  magnitudeValue: "Magnitude {mag}, so the value is {value}",
};

/** Labels of the samples, in the order of their data. */
export const SAMPLE_LABELS = {
  signed: ["-45 as 8 bits", "1011 0100 as 8-bit two's complement", "1011 as 4-bit two's complement, extended to 8 bits", "200 as 8 bits", "F0 as 8-bit sign-magnitude"],
  add: ["0110 + 0101 as 4 bits", "1001 + 1100 as 4 bits", "3A + 2F hexadecimal", "245 + 316 in base 7", "0011 − 0101 as 4 bits", "5C − 2F hexadecimal"],
  convert: ["2A.C hexadecimal to decimal", "156 decimal to hexadecimal", "0.3 decimal to binary", "10110110.1 binary to hexadecimal", "45.25 decimal to binary"],
  bcd: ["395 to BCD", "0011 1001 0101 to decimal", "58 + 27 in BCD", "99 + 99 in BCD", "1010 is not a BCD digit"],
  fixed: ["Q4.4: encode -2.75", "Q1.15: encode 0.1", "Q4.4: 7.5 + 1 overflows", "Q4.4: 1.5625 x 1.5625", "Q4.4 sign-magnitude: encode -0"],
  codes: ["1010 binary to Gray", "1111 Gray to binary", "395 to excess-3", "Excess-3 to decimal", "-45 in 8-bit offset binary", "01010011 offset binary to decimal"],
  float: ["Single: encode -6.25", "Single: encode 0.1", "Half: encode 1/3", "Single: 0.1 + 0.2", "Half: 65504 + 16 overflows", "Single: infinity - infinity", "Custom e = 4, f = 3: encode 0.1"],
};
const labelled = (group, rows) => rows.map((r, i) => [SAMPLE_LABELS[group][i], ...r]);

/** Samples for Signed: [label, text, base, width, system, extend]. */
export const SIGNED_SAMPLES = labelled("signed", [
  ["-45", 10, 8, "twos", null],
  ["10110100", 2, 8, "twos", null],
  ["1011", 2, 4, "twos", 8],
  ["200", 10, 8, "twos", null],
  ["F0", 16, 8, "signmag", null],
]);

/** Samples for Add and subtract: [label, a, b, base, width, op]. */
export const ADD_SAMPLES = labelled("add", [
  ["0110", "0101", 2, 4, "add"],
  ["1001", "1100", 2, 4, "add"],
  ["3A", "2F", 16, 8, "add"],
  ["245", "316", 7, 8, "add"],
  ["0011", "0101", 2, 4, "sub"],
  ["5C", "2F", 16, 8, "sub"],
]);

/** Samples for Convert: our own examples, each [label, number, from, to]. */
export const CONVERT_SAMPLES = labelled("convert", [
  ["2A.C", 16, 10],
  ["156", 10, 16],
  ["0.3", 10, 2],
  ["10110110.1", 2, 16],
  ["45.25", 10, 2],
]);

/** Samples for Codes: [label, mode, a, width]. */
export const CODE_SAMPLES = labelled("codes", [
  ["gray", "1010", ""],
  ["ungray", "1111", ""],
  ["xs3", "395", ""],
  ["unxs3", "0110 1100 1000", ""],
  ["offset", "-45", "8"],
  ["unoffset", "01010011", "8"],
]);

/** Fill the {name} slots of `text` from `params`. */
export const fill = (text, params = {}) => text.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));

/** Samples for BCD: [label, mode, a, b]. */
export const BCD_SAMPLES = labelled("bcd", [
  ["encode", "395", ""],
  ["decode", "0011 1001 0101", ""],
  ["add", "58", "27"],
  ["add", "99", "99"],
  ["decode", "0001 1010", ""],
]);
