// HF4.1: the fixed-point and IEEE 754 views of the number systems page. Controls go in the shared toolbar, output in the page's
// column. What is shown is worked out in real.js; text from the person typing goes in with textContent, never as HTML.

import { fixedCompute, floatCompute, floatPieces, fixedSumPieces, flagNames, OPS, ENTRIES, FLOAT_NAMES, REPRESENTATIONS, OVERFLOWS, CLASS_NAMES } from "./real.js";
import { MODES, MODE_NAMES } from "../../../shared/src/logic/rounding.js";
import { MAX_WIDTH } from "../../../shared/src/logic/fixedpoint.js";
import { CUSTOM_LIMITS } from "../../../shared/src/logic/ieee754.js";
import { el } from "../../../shared/src/logic/ui.js";

/** One equation given as TeX pieces, each typeset on its own so that a long one wraps. */
export const sumLine = (pieces) => el("p", { className: "ns-sum" }, ...pieces.flatMap((p) => [el("span", { textContent: `\\(${p}\\)` }), " "]));

/** Groups of four bits, counted from the right (whole numbers) or from the left (fractions), so long patterns can wrap. */
const group4 = (bits, fromLeft = false) => bits.replace(fromLeft ? /(.{4})(?=.)/g : /(?<=.)(?=(.{4})+$)/g, fromLeft ? "$1 " : " ");
const bitsWord = (n) => `${n} ${n === 1 ? "bit" : "bits"}`;

const card = (title, ...kids) => el("section", { className: "an-card" }, el("h3", { textContent: title }), ...kids);
const note = (textContent) => el("p", { className: "an-note", textContent });
const errorLine = (textContent) => el("p", { className: "an-error", role: "alert", textContent });

/** A definition list from [term, value] pairs; a value is text or a node. */
const facts = (pairs) => el("dl", { className: "ns-result" }, ...pairs.flatMap(([k, v]) => [el("dt", { textContent: k }), el("dd", {}, v)]));
const code = (textContent) => el("code", { textContent });

/** The bit-field view: one labelled box per field. */
function fieldsView(fields) {
  const wrap = el("div", { className: "ns-fields" });
  for (const f of fields) {
    const box = el("div", { className: "ns-field" }, el("span", { className: "ns-field-name", textContent: `${f.name} (${bitsWord(f.bits.length)})` }),
      el("code", { textContent: f.bits ? group4(f.bits, f.fromLeft) : "none" }));
    box.dataset.field = f.id;
    wrap.append(box);
  }
  return wrap;
}

const stepsView = (steps) => el("ol", { className: "ns-steps" }, ...steps.map((s) =>
  el("li", {}, el("span", { textContent: s.label }), ...(s.detail ? [el("code", { className: "ns-detail", textContent: s.detail })] : []))));

/** The verdict box. `warnings` are flags and special values, written out in words and marked, so colour is not the only signal. */
function verdict(title, warnings, pairs, tone) {
  const head = el("h2", {}, ...(tone === "yes" ? [] : [el("span", { className: "an-mark", textContent: "!" })]), title);
  const box = el("div", { className: "an-verdict" }, head,
    ...(warnings.length ? [el("p", { className: "ns-flags" }, ...warnings.map((w) => el("strong", { className: "ns-flag", textContent: w })))] : []),
    facts(pairs));
  box.dataset.tone = tone;
  if (tone === "no") box.setAttribute("role", "alert");
  return box;
}

// ---- fixed point ---------------------------------------------------------------------------------------------
const fixedFields = (f, d) => (f.signed
  ? [{ id: "sign", name: "Sign", bits: d.intBits.slice(0, 1) }, { id: "integer", name: "Rest of the integer part", bits: d.intBits.slice(1) }, { id: "fraction", name: "Fraction", bits: d.fracBits, fromLeft: true }]
  : [{ id: "integer", name: "Integer part", bits: d.intBits }, { id: "fraction", name: "Fraction", bits: d.fracBits, fromLeft: true }]);

const hexOfPattern = (pattern, width) => `0x${pattern.toString(16).toUpperCase().padStart(Math.ceil(width / 4), "0")}`;

const signedZeroText = (d) => `${d.value}${d.negativeZero ? " (negative zero)" : ""}`;
const rawText = (d) => (d.negativeZero ? "-0" : String(d.raw));

function fixedOperand(format, o) {
  const d = o.decoded, kids = [fieldsView(fixedFields(format, d)), facts([["Value", signedZeroText(d)], ["Raw integer", rawText(d)]]),
    sumLine(fixedSumPieces(d))];
  if (o.encoded) {
    if (o.encoded.inexact) kids.push(note(`${o.text} is rounded to ${o.encoded.value}; the difference (stored minus typed) is ${o.encoded.error}.`));
    kids.push(el("h4", { textContent: `Encode ${o.text}` }), stepsView(o.encoded.steps));
  } else kids.push(el("h4", { textContent: "Decode" }), stepsView(d.steps));
  return kids;
}

function drawFixed(out, input) {
  const r = fixedCompute(input);
  if (r.error) { out.append(errorLine(r.operand ? `${r.operand}: ${r.error}` : r.error)); return; }
  const f = r.format;
  const zeroBits = (sign) => { const b = sign + "0".repeat(f.width - 1); return code(`${group4(b.slice(0, f.m))} . ${group4(b.slice(f.m), true) || "(none)"}`); };
  const rangeCard = () => card(`Range of ${f.name}`, facts([["Bits", `${f.m} integer, ${f.n} fraction, ${f.width} in all${f.signed ? " (the sign bit is one of the integer bits)" : ""}`],
    ["Smallest value", r.range.min], ["Largest value", r.range.max], ["Step", r.range.resolution],
    ...(f.signmag ? [["Zero", zeroBits("0")], ["Negative zero", zeroBits("1")]] : [])]));
  if (r.empty) { out.append(note(`Type ${r.operand}, or choose a sample.`), rangeCard()); return; }
  if (r.overflow) {
    out.append(verdict(`${f.name}: ${r.overflow.name} does not fit`, ["Overflow"], [["Message", r.overflow.message]], "no"),
      card(`Encode ${r.overflow.name}`, stepsView(r.overflow.steps)), rangeCard());
    return;
  }
  const res = r.result, converting = input.op === "convert";
  const warnings = [...(res.overflow ? [`Overflow (${input.overflow === "saturate" ? "saturated" : "wrapped around"})`] : []), ...(res.inexact ? ["Inexact"] : [])];
  const shown = converting ? r.operands[0].decoded : res;
  out.append(verdict(converting ? `${f.name}, ${bitsWord(f.width)}` : `${OPS[input.op]} in ${f.name}`, warnings, [
    ["Value", signedZeroText(shown)], ...(res.overflow ? [["Result before overflow", res.exact ?? ""]] : []),
    ["Bits", code(`${group4(shown.bits.slice(0, f.m)) || "(none)"} . ${group4(shown.bits.slice(f.m), true) || "(none)"}`)],
    ["Hexadecimal", code(hexOfPattern(BigInt(`0b${shown.bits}`), f.width))], ["Raw integer", rawText(shown)],
  ], res.overflow ? "no" : res.inexact ? "unsure" : "yes"));
  if (converting) out.append(card("Bit fields and working", ...fixedOperand(f, r.operands[0])));
  else {
    const d = fixedDecodeOf(f, res);
    out.append(card("Result bit fields", fieldsView(fixedFields(f, d))), card("Working", stepsView(res.steps)));
    for (const o of r.operands) out.append(card(`Operand ${o.name}`, ...fixedOperand(f, o)));
  }
  out.append(rangeCard());
}
const fixedDecodeOf = (f, res) => ({ intBits: res.bits.slice(0, f.m), fracBits: res.bits.slice(f.m) });

// ---- IEEE 754 ------------------------------------------------------------------------------------------------
const floatFields = (d) => [{ id: "sign", name: "Sign", bits: d.fields.sign }, { id: "exponent", name: "Exponent", bits: d.fields.exponent }, { id: "fraction", name: "Fraction", bits: d.fields.fraction, fromLeft: true }];
const className = (d) => (d.class === "nan" ? `NaN (${d.nan})` : CLASS_NAMES[d.class]);
const specialWord = (d) => (d.class === "normal" ? [] : [`Special value: ${className(d)}`]);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

function floatFacts(d) {
  return [["Class", className(d)], ["Exact value", d.exact], ["Hexadecimal", code(d.hex)], ["Sign bit", String(d.sign)],
    ["Exponent field", String(d.expField)], ...(d.exponent === null ? [] : [["Power of 2", `${d.exponent} (bias ${d.format.bias})`], ["Significand", code(d.significand)]])];
}

function floatOperand(o) {
  const d = o.decoded, kids = [fieldsView(floatFields(d)), sumLine(floatPieces(d)), facts(floatFacts(d))];
  if (o.encoded) {
    const flags = flagNames(o.encoded.flags);
    if (flags.length) kids.push(el("p", { className: "ns-flags" }, `Flags raised by encoding ${o.name}: `, ...flags.map((x) => el("strong", { className: "ns-flag", textContent: cap(x) }))));
    kids.push(el("h4", { textContent: `Encode ${o.text}` }), stepsView(o.encoded.steps));
  }
  return kids;
}

function drawFloat(out, input) {
  const r = floatCompute(input);
  if (r.error) { out.append(errorLine(r.operand ? `${r.operand}: ${r.error}` : r.error)); return; }
  if (r.empty) { out.append(note(`Type ${r.operand}, or choose a sample.`)); return; }
  const res = r.result, converting = input.op === "convert", flags = flagNames(res.flags);
  const warnings = [...flags.map(cap), ...specialWord(res)];
  const tone = res.flags?.overflow || res.flags?.invalid ? "no" : warnings.length ? "unsure" : "yes";
  const name = input.fmt === "custom" ? `${FLOAT_NAMES.custom} (${bitsWord(r.format.width)})` : FLOAT_NAMES[input.fmt];
  out.append(verdict(converting ? name : `${OPS[input.op]}, ${name}`, warnings, [
    ["Value", res.exact], ["Hexadecimal", code(res.hex)], ["Class", className(res)],
    ...(res.flags ? [["Flags", flags.length ? flags.join(", ") : "none"]] : []),
  ], tone));
  if (converting) out.append(card("Bit fields and working", ...floatOperand(r.operands[0])));
  else {
    out.append(card("Result bit fields", fieldsView(floatFields(res)), sumLine(floatPieces(res)), facts(floatFacts(res))),
      card("Working", ...(res.unrounded === undefined ? [] : [facts([["Result before rounding", res.unrounded]])]), stepsView(res.steps)));
    for (const o of r.operands) out.append(card(`Operand ${o.name}`, ...floatOperand(o)));
  }
}

// ---- controls ------------------------------------------------------------------------------------------------
const FIXED_SAMPLES = {
  "Q4.4: encode -2.75": { m: 4, n: 4, op: "convert", a: "-2.75" },
  "Q1.15: encode 0.1": { m: 1, n: 15, op: "convert", a: "0.1" },
  "Q4.4: 7.5 + 1 overflows": { m: 4, n: 4, op: "add", a: "7.5", b: "1" },
  "Q4.4: 1.5625 x 1.5625": { m: 4, n: 4, op: "mul", a: "1.5625", b: "1.5625" },
  "Q4.4 sign-magnitude: encode -0": { m: 4, n: 4, signed: "sm", op: "convert", a: "-0" },
};
const FLOAT_SAMPLES = {
  "Single: encode 0.1": { fmt: "single", op: "convert", a: "0.1" },
  "Half: encode 1/3": { fmt: "half", op: "convert", a: "1/3" },
  "Single: 0.1 + 0.2": { fmt: "single", op: "add", a: "0.1", b: "0.2" },
  "Half: 65504 + 16 overflows": { fmt: "half", op: "add", a: "65504", b: "16" },
  "Single: infinity - infinity": { fmt: "single", op: "sub", a: "inf", b: "inf" },
  "Custom e = 4, f = 3: encode 0.1": { fmt: "custom", e: 4, f: 3, op: "convert", a: "0.1" },
};

const select = (label, names, value) => {
  const s = el("select", { ariaLabel: label });
  for (const [k, name] of Object.entries(names)) s.append(el("option", { value: k, textContent: name }));
  s.value = value;
  return s;
};
const textBox = (label, placeholder) => {
  const t = el("input", { type: "text", className: "tt-field ns-text ns-operand", ariaLabel: label, spellcheck: false, placeholder });
  t.setAttribute("autocomplete", "off");
  return t;
};

const HINTS = {
  fixed: "Qm.n has m integer bits and n fraction bits, m + n bits in all. In a signed (two's complement or sign-magnitude) format the sign bit is one of the m integer bits, so Q1.15 is 16 bits. An unsigned format is written UQm.n. A value is a decimal such as -2.75 or a fraction such as 1/3; a bit pattern is hexadecimal, or binary with the prefix 0b.",
  ieee: "A value is a decimal such as 0.1, a fraction such as 1/3, or inf, -inf, nan or -0. A bit pattern is hexadecimal, or binary with the prefix 0b. With the entry set to Value, each operand is first rounded to the format.",
};

/**
 * Build the controls and output of one kind ("fixed" or "ieee"). `params` (URLSearchParams) may preset the controls.
 * Returns { groups, pane, controls, draw }: the page shows `groups` and `pane` while the kind is selected.
 */
export function realView(kind, shell, params = new URLSearchParams()) {
  const fixed = kind === "fixed", samples = fixed ? FIXED_SAMPLES : FLOAT_SAMPLES;
  const sample = select("Sample", { "": "Choose a sample…", ...Object.fromEntries(Object.keys(samples).map((k) => [k, k])) }, "");
  const c = {
    ...(fixed ? {
      m: el("input", { type: "number", className: "tt-field ns-width", min: 0, max: MAX_WIDTH, step: 1, value: 4, ariaLabel: "Integer bits, m" }),
      n: el("input", { type: "number", className: "tt-field ns-width", min: 0, max: MAX_WIDTH, step: 1, value: 4, ariaLabel: "Fraction bits, n" }),
      signed: select("Representation", REPRESENTATIONS, "1"),
    } : {
      fmt: select("Format", FLOAT_NAMES, "single"),
      e: el("input", { type: "number", className: "tt-field ns-width", min: CUSTOM_LIMITS.e[0], max: CUSTOM_LIMITS.e[1], step: 1, value: 4, ariaLabel: "Exponent bits" }),
      f: el("input", { type: "number", className: "tt-field ns-width", min: CUSTOM_LIMITS.f[0], max: CUSTOM_LIMITS.f[1], step: 1, value: 3, ariaLabel: "Fraction bits" }),
    }),
    op: select("Operation", OPS, "convert"),
    entry: select("Entered as", ENTRIES, "value"),
    a: textBox("A", fixed ? "-2.75" : "0.1"),
    b: textBox("B", fixed ? "1" : "0.2"),
    rounding: select("Rounding", Object.fromEntries(MODES.map((x) => [x, MODE_NAMES[x]])), "nearest-even"),
    ...(fixed ? { overflow: select("On overflow", OVERFLOWS, "wrap") } : {}),
  };
  for (const [name, control] of Object.entries(c)) {
    const v = params.get(name);
    if (v === null) continue;
    if (control.tagName === "SELECT" && ![...control.options].some((o) => o.value === v)) continue;
    control.value = v;
  }

  const L = shell.labelled;
  const bLabel = L("B", c.b), overflowLabel = fixed ? L("On overflow", c.overflow) : null;
  const customLabels = fixed ? [] : [L("Exponent bits", c.e), L("Fraction bits", c.f)];
  const groups = [
    shell.group("Sample", sample),
    shell.group("Format", ...(fixed ? [L("m", c.m), L("n", c.n), L("Representation", c.signed)] : [L("Format", c.fmt), ...customLabels])),
    shell.group("Operands", L("Operation", c.op), L("Entered as", c.entry), L("A", c.a), bLabel),
    shell.group("Rounding", L("Rounding", c.rounding), ...(fixed ? [overflowLabel] : [])),
  ];
  const results = el("div", { className: "an-results", "aria-live": "polite" });
  const pane = el("div", {}, el("p", { className: "an-hint", textContent: HINTS[kind] }), results);

  const read = () => {
    const input = Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v.value]));
    for (const k of fixed ? ["m", "n"] : ["e", "f"]) input[k] = input[k] === "" ? NaN : Number(input[k]);
    if (fixed) input.signed = input.signed === "sm" ? "signmag" : input.signed === "1";
    return input;
  };
  function draw() {
    const input = read();
    bLabel.hidden = input.op === "convert";
    for (const label of customLabels) label.hidden = input.fmt !== "custom";
    if (overflowLabel) overflowLabel.hidden = input.op === "convert";
    results.replaceChildren();
    (fixed ? drawFixed : drawFloat)(results, input);
  }
  for (const control of Object.values(c)) control.addEventListener("input", draw);
  sample.addEventListener("change", () => {
    const s = samples[sample.value];
    if (!s) return;
    c.entry.value = "value"; c.rounding.value = "nearest-even"; c.b.value = "";
    if (fixed) { c.signed.value = "1"; c.overflow.value = "wrap"; }
    for (const [k, v] of Object.entries(s)) c[k].value = String(v);
    sample.value = ""; draw();
  });
  draw();
  return { groups, pane, controls: { ...c, sample }, draw };
}
