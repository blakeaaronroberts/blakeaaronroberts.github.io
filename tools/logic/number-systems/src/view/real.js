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
import { UI, FRAME, SAMPLE_LABELS, fill } from "../strings.js";

const byLabel = (group, rows) => Object.fromEntries(rows.map((r, i) => [SAMPLE_LABELS[group][i], r]));

const FIXED_SAMPLES = byLabel("fixed", [
  { m: 4, n: 4, op: "convert", a: "-2.75" },
  { m: 1, n: 15, op: "convert", a: "0.1" },
  { m: 4, n: 4, op: "add", a: "7.5", b: "1" },
  { m: 4, n: 4, op: "mul", a: "1.5625", b: "1.5625" },
  { m: 4, n: 4, signed: "sm", op: "convert", a: "-0" },
]);
const FLOAT_SAMPLES = byLabel("float", [
  { fmt: "single", op: "convert", a: "-6.25" },
  { fmt: "single", op: "convert", a: "0.1" },
  { fmt: "half", op: "convert", a: "1/3" },
  { fmt: "single", op: "add", a: "0.1", b: "0.2" },
  { fmt: "half", op: "add", a: "65504", b: "16" },
  { fmt: "single", op: "sub", a: "inf", b: "inf" },
  { fmt: "custom", e: 4, f: 3, op: "convert", a: "0.1" },
]);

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

/** Build one of the two tasks: `kind` is "fixed" or "float". Same result as the other views. */
export function realView(kind, shell, params = new URLSearchParams()) {
  const fixed = kind === "fixed", samples = fixed ? FIXED_SAMPLES : FLOAT_SAMPLES;
  const sample = select(UI.sample, { "": FRAME.sample, ...Object.fromEntries(Object.keys(samples).map((k) => [k, k])) }, "");
  const c = {
    ...(fixed ? {
      m: el("input", { type: "number", className: "tt-field ns-width", min: 0, max: MAX_WIDTH, step: 1, value: 4, ariaLabel: UI.integerBits }),
      n: el("input", { type: "number", className: "tt-field ns-width", min: 0, max: MAX_WIDTH, step: 1, value: 4, ariaLabel: UI.fractionBitsN }),
      signed: select(UI.representation, REPRESENTATIONS, "1"),
    } : {
      fmt: select(UI.format, FLOAT_NAMES, "single"),
      e: el("input", { type: "number", className: "tt-field ns-width", min: CUSTOM_LIMITS.e[0], max: CUSTOM_LIMITS.e[1], step: 1, value: 4, ariaLabel: UI.exponentBits }),
      f: el("input", { type: "number", className: "tt-field ns-width", min: CUSTOM_LIMITS.f[0], max: CUSTOM_LIMITS.f[1], step: 1, value: 3, ariaLabel: UI.fractionBits }),
    }),
    op: select(UI.operation, OPS, "convert"),
    entry: select(UI.enteredAs, ENTRIES, "value"),
    a: textBox("A", fixed ? "-2.75" : "-6.25"),
    b: textBox("B", fixed ? "1" : "0.2"),
    rounding: select(UI.rounding, Object.fromEntries(MODES.map((x) => [x, MODE_NAMES[x]])), "nearest-even"),
    ...(fixed ? { overflow: select(UI.onOverflow, OVERFLOWS, "wrap") } : {}),
  };
  for (const [name, control] of Object.entries(c)) {
    const v = params.get(name);
    if (v === null) continue;
    if (control.tagName === "SELECT" && ![...control.options].some((o) => o.value === v)) continue;
    control.value = v;
  }

  const L = shell.labelled;
  const bLabel = L("B", c.b), overflowLabel = fixed ? L(UI.onOverflow, c.overflow) : null;
  const customLabels = fixed ? [] : [L(UI.exponentBits, c.e), L(UI.fractionBits, c.f)];
  const groups = [
    shell.group(UI.sample, sample),
    shell.group(UI.format, ...(fixed ? [L("m", c.m), L("n", c.n), L(UI.representation, c.signed)] : [L(UI.format, c.fmt), ...customLabels])),
    shell.group(UI.operands, L(UI.operation, c.op), L(UI.enteredAs, c.entry), L("A", c.a), bLabel),
    shell.group(UI.rounding, L(UI.rounding, c.rounding), ...(fixed ? [overflowLabel] : [])),
  ];

  const through = el("input", { type: "checkbox", id: `ns-${kind}-through` });
  const prev = el("button", { type: "button", className: "btn btn-sm fe-btn", textContent: UI.previousStep });
  const next = el("button", { type: "button", className: "btn btn-sm fe-btn", textContent: UI.nextStep });
  const where = el("span", { className: "ns-where", ariaLive: "polite" });
  const controls = el("div", { className: "ns-through" }, el("label", { htmlFor: `ns-${kind}-through` }, through, " ", UI.stepThrough), prev, next, where);
  const results = el("div", { className: "an-results", "aria-live": "polite" });
  const pane = el("div", {}, el("p", { className: "an-hint", textContent: FRAME.hints[kind] }), results);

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
    if (r.empty) { results.append(el("p", { className: "an-note", textContent: fill(FRAME.typeName, { name: r.operand }) })); return; }
    if (r.error) { results.append(el("p", { className: "an-error", role: "alert", textContent: r.operand ? `${r.operand}: ${r.error}` : r.error })); return; }
    const n = r.steps.length, stepping = through.checked && n > 0, upto = stepping ? Math.min(shown, n) : n;
    if (!stepping || upto === n) results.append(toDom(addAnswerNode(r)));
    controls.querySelectorAll("button").forEach((x) => { x.hidden = !stepping; });
    prev.disabled = upto <= 1; next.disabled = upto >= n;
    where.textContent = stepping ? fill(FRAME.stepOf, { i: upto, n }) : "";
    results.append(el("section", { className: "an-card" }, el("div", { className: "ns-stepshead" }, el("h3", { textContent: UI.workedSteps }), controls), toDom(stepsNode(r.steps, upto))));
    mountStepOutputActions(results, UI.outputs[kind]);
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
