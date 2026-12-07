// N1.6: the Fixed point and Floating point tasks' page: inputs (toolbar groups), the answer strip, the worked steps (all, or one at a time).
// Replaces realview.js. Text typed goes in as text. The arithmetic is in ../real.js and the shared modules; the steps in ../worked/fixed.js
// and ../worked/float.js.
//
//   realView(kind, shell, params) -> { groups, pane, draw, controls, result }       kind is "fixed" or "float"; params a URLSearchParams

import { el } from "../../../../shared/src/logic/ui.js";
import { mountStepOutputActions } from "../../../../shared/src/logic/output.js";
import { MODES, MODE_NAMES } from "../../../../shared/src/logic/rounding.js";
import { MAX_WIDTH } from "../../../../shared/src/logic/fixedpoint.js";
import { CUSTOM_LIMITS } from "../../../../shared/src/logic/ieee754.js";
import { OPS, ENTRIES, FLOAT_NAMES, REPRESENTATIONS, OVERFLOWS } from "../real.js";
import { fixedWorked } from "../worked/fixed.js";
import { floatWorked } from "../worked/float.js";
import { stepsNode, addAnswerNode } from "./steps.js";
import { toDom } from "./vnode.js";
import { UI, FRAME, fill } from "../strings.js";

const FIXED_SAMPLES = {
  "Q4.4: encode -2.75": { m: 4, n: 4, op: "convert", a: "-2.75" },
  "Q1.15: encode 0.1": { m: 1, n: 15, op: "convert", a: "0.1" },
  "Q4.4: 7.5 + 1 overflows": { m: 4, n: 4, op: "add", a: "7.5", b: "1" },
  "Q4.4: 1.5625 x 1.5625": { m: 4, n: 4, op: "mul", a: "1.5625", b: "1.5625" },
  "Q4.4 sign-magnitude: encode -0": { m: 4, n: 4, signed: "sm", op: "convert", a: "-0" },
};
const FLOAT_SAMPLES = {
  "Single: encode -6.25": { fmt: "single", op: "convert", a: "-6.25" },
  "Single: encode 0.1": { fmt: "single", op: "convert", a: "0.1" },
  "Half: encode 1/3": { fmt: "half", op: "convert", a: "1/3" },
  "Single: 0.1 + 0.2": { fmt: "single", op: "add", a: "0.1", b: "0.2" },
  "Half: 65504 + 16 overflows": { fmt: "half", op: "add", a: "65504", b: "16" },
  "Single: infinity - infinity": { fmt: "single", op: "sub", a: "inf", b: "inf" },
  "Custom e = 4, f = 3: encode 0.1": { fmt: "custom", e: 4, f: 3, op: "convert", a: "0.1" },
};

const HINTS = {
  fixed: "Qm.n has m integer bits and n fraction bits, m + n bits in all. In a signed (two's complement or sign-magnitude) format the sign bit is one of the m integer bits, so Q1.15 is 16 bits. An unsigned format is written UQm.n. A value is a decimal such as -2.75 or a fraction such as 1/3; a bit pattern is hexadecimal, or binary with the prefix 0b.",
  float: "A value is a decimal such as 0.1, a fraction such as 1/3, or inf, -inf, nan or -0. A bit pattern is hexadecimal, or binary with the prefix 0b. With the entry set to Value, each operand is first rounded to the format.",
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

export function realView(kind, shell, params = new URLSearchParams()) {
  const fixed = kind === "fixed", samples = fixed ? FIXED_SAMPLES : FLOAT_SAMPLES;
  const sample = select("Sample", { "": FRAME.sample, ...Object.fromEntries(Object.keys(samples).map((k) => [k, k])) }, "");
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
    a: textBox("A", fixed ? "-2.75" : "-6.25"),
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

  const through = el("input", { type: "checkbox", id: `ns-${kind}-through` });
  const prev = el("button", { type: "button", className: "btn btn-sm fe-btn", textContent: UI.previousStep });
  const next = el("button", { type: "button", className: "btn btn-sm fe-btn", textContent: UI.nextStep });
  const where = el("span", { className: "ns-where", ariaLive: "polite" });
  const controls = el("div", { className: "ns-through" }, el("label", { htmlFor: `ns-${kind}-through` }, through, " ", UI.stepThrough), prev, next, where);
  const results = el("div", { className: "an-results", "aria-live": "polite" });
  const pane = el("div", {}, el("p", { className: "an-hint", textContent: HINTS[kind] }), results);

  const read = () => {
    const input = Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v.value]));
    for (const k of fixed ? ["m", "n"] : ["e", "f"]) input[k] = input[k] === "" ? NaN : Number(input[k]);
    if (fixed) input.signed = input.signed === "sm" ? "signmag" : input.signed === "1";
    return input;
  };
  let shown = 1, last = null;
  function draw(reset = false) {
    if (reset) shown = 1;
    const input = read();
    bLabel.hidden = input.op === "convert";
    for (const label of customLabels) label.hidden = input.fmt !== "custom";
    if (overflowLabel) overflowLabel.hidden = input.op === "convert";
    const r = (fixed ? fixedWorked : floatWorked)(input);
    last = r;
    results.replaceChildren();
    if (r.empty) { results.append(el("p", { className: "an-note", textContent: fill("Type {name}, or choose a sample.", { name: r.operand }) })); return; }
    if (r.error) { results.append(el("p", { className: "an-error", role: "alert", textContent: r.operand ? `${r.operand}: ${r.error}` : r.error })); return; }
    const n = r.steps.length, stepping = through.checked && n > 0, upto = stepping ? Math.min(shown, n) : n;
    if (!stepping || upto === n) results.append(toDom(addAnswerNode(r)));
    controls.querySelectorAll("button").forEach((x) => { x.hidden = !stepping; });
    prev.disabled = upto <= 1; next.disabled = upto >= n;
    where.textContent = stepping ? fill(FRAME.stepOf, { i: upto, n }) : "";
    results.append(el("section", { className: "an-card" }, el("div", { className: "ns-stepshead" }, el("h3", { textContent: UI.workedSteps }), controls), toDom(stepsNode(r.steps, upto))));
    mountStepOutputActions(results, kind === "fixed" ? "Fixed-point output" : "Floating-point output");
  }
  for (const control of Object.values(c)) control.addEventListener("input", () => draw(true));
  through.addEventListener("change", () => draw(true));
  prev.addEventListener("click", () => { shown = Math.max(1, shown - 1); draw(); });
  next.addEventListener("click", () => { shown += 1; draw(); });
  sample.addEventListener("change", () => {
    const s = samples[sample.value];
    if (!s) return;
    c.entry.value = "value"; c.rounding.value = "nearest-even"; c.b.value = "";
    if (fixed) { c.signed.value = "1"; c.overflow.value = "wrap"; }
    for (const [k, v] of Object.entries(s)) c[k].value = String(v);
    sample.value = ""; draw(true);
  });
  draw();
  return { groups, pane, controls: { ...c, sample, through, next, prev }, draw, result: () => last };
}
