// N1.5: the BCD task's page: Decimal to BCD, BCD to decimal, Add in BCD. Inputs (toolbar groups), the answer strip, the worked steps
// (all, or one at a time). Text typed goes in as text.
//
//   bcdView(shell, { mode, a, b }) -> { groups, pane, draw, controls }

import { el } from "../../../../shared/src/logic/ui.js";
import { mountStepOutputActions } from "../../../../shared/src/logic/output.js";
import { bcdWorked } from "../worked/bcd.js";
import { stepsNode, addAnswerNode } from "./steps.js";
import { toDom } from "./vnode.js";
import { UI, FRAME, BCD_SAMPLES, fill } from "../strings.js";

/** The task's starting entries: `init` with anything not allowed replaced by a default. */
export function bcdInit(init = {}) {
  return { mode: ["encode", "decode", "add"].includes(init.mode) ? init.mode : "encode", a: init.a ?? "", b: init.b ?? "" };
}

const PLACEHOLDER = { encode: ["395", ""], decode: ["0011 1001 0101", ""], add: ["58", "27"] };

/** Build the task: { groups (toolbar), pane, draw, ... } for app.js. */
export function bcdView(shell, initial = {}) {
  const init = bcdInit(initial);
  const field = (label, value) => {
    const f = el("input", { type: "text", className: "tt-field ns-text", ariaLabel: label, spellcheck: false, value });
    f.setAttribute("autocomplete", "off");
    return f;
  };
  const mode = el("select", { ariaLabel: UI.operation });
  for (const [k, name] of Object.entries(UI.bcdModes)) mode.append(el("option", { value: k, textContent: name, selected: k === init.mode }));
  const a = field(UI.bcdNumber, init.a), b = field(UI.secondNumber, init.b);
  const sample = el("select", { ariaLabel: UI.sample }, el("option", { value: "", textContent: FRAME.sample }));
  BCD_SAMPLES.forEach(([label], i) => sample.append(el("option", { value: String(i), textContent: label })));
  const groups = [
    shell.group(UI.valueGroup, shell.labelled(UI.operation, mode), shell.labelled(UI.bcdNumber, a), shell.labelled(UI.secondNumber, b)),
    shell.group(UI.sample, sample),
  ];

  const through = el("input", { type: "checkbox", id: "ns-bcd-through" });
  const prev = el("button", { type: "button", className: "btn btn-sm fe-btn", textContent: UI.previousStep });
  const next = el("button", { type: "button", className: "btn btn-sm fe-btn", textContent: UI.nextStep });
  const where = el("span", { className: "ns-where", ariaLive: "polite" });
  const controls = el("div", { className: "ns-through" }, el("label", { htmlFor: "ns-bcd-through" }, through, " ", UI.stepThrough), prev, next, where);
  const results = el("div", { className: "an-results", "aria-live": "polite" });
  const pane = el("div", {}, results);

  let shown = 1, last = null;
  function draw(reset = false) {
    if (reset) shown = 1;
    b.disabled = mode.value !== "add";   // only the addition has a second number
    a.placeholder = PLACEHOLDER[mode.value][0]; b.placeholder = PLACEHOLDER[mode.value][1];
    const r = bcdWorked({ mode: mode.value, a: a.value, b: b.value });
    last = r;
    results.replaceChildren();
    if (r.empty) { results.append(el("p", { className: "an-note", textContent: FRAME.empty })); return; }
    if (r.error) { results.append(el("p", { className: "an-error", role: "alert", textContent: r.error })); return; }
    const n = r.steps.length, stepping = through.checked && n > 0;
    const upto = stepping ? Math.min(shown, n) : n;
    if (!stepping || upto === n) results.append(toDom(addAnswerNode(r)));
    controls.querySelectorAll("button").forEach((x) => { x.hidden = !stepping; });
    prev.disabled = upto <= 1; next.disabled = upto >= n;
    where.textContent = stepping ? fill(FRAME.stepOf, { i: upto, n }) : "";
    results.append(el("section", { className: "an-card" }, el("div", { className: "ns-stepshead" }, el("h3", { textContent: UI.workedSteps }), controls), toDom(stepsNode(r.steps, upto))));
    mountStepOutputActions(results, UI.outputs.bcd);
  }

  for (const c of [a, b, mode]) c.addEventListener("input", () => draw(true));
  through.addEventListener("change", () => draw(true));
  prev.addEventListener("click", () => { shown = Math.max(1, shown - 1); draw(); });
  next.addEventListener("click", () => { shown += 1; draw(); });
  sample.addEventListener("change", () => {
    const s = BCD_SAMPLES[Number(sample.value)];
    if (!s) return;
    [mode.value, a.value, b.value] = [s[1], s[2], s[3]];
    sample.value = ""; draw(true);
  });
  draw();
  return { groups, pane, draw, mode, a, b, sample, through, next, prev, result: () => last };
}
