// N1.4: the Add and subtract task's page: its inputs (toolbar groups), the answer strip, the worked steps (all, or one at a time)
// and the Reference. Text typed goes in as text.
//
//   addView(shell, { a, b, base, w, op }) -> { groups, pane, draw, controls }

import { el } from "../../../../shared/src/logic/ui.js";
import { mountStepOutputActions } from "../../../../shared/src/logic/output.js";
import { addWorked } from "../worked/add.js";
import { stepsNode, addAnswerNode } from "./steps.js";
import { referenceNode } from "./reference.js";
import { toDom } from "./vnode.js";
import { MAX_WIDTH } from "../numbers.js";
import { UI, FRAME, ADD_SAMPLES, fill } from "../strings.js";

/** The task's starting entries: `init` with anything not allowed replaced by a default. */
export function addInit(init = {}) {
  const w = /^\d{1,2}$/.test(init.w ?? "") && Number(init.w) >= 1 && Number(init.w) <= MAX_WIDTH ? String(init.w) : "8";
  return { a: init.a ?? "", b: init.b ?? "", base: String(init.base ?? 2), w, op: init.op === "sub" ? "sub" : "add" };
}

/** Build the task: { groups (toolbar), pane, draw, ... } for app.js. */
export function addView(shell, initial = {}) {
  const init = addInit(initial);
  const field = (label, value, placeholder) => {
    const f = el("input", { type: "text", className: "tt-field ns-text", ariaLabel: label, spellcheck: false, placeholder, value });
    f.setAttribute("autocomplete", "off");
    return f;
  };
  const a = field(UI.firstNumber, init.a, "0110"), b = field(UI.secondNumber, init.b, "0101");
  const op = el("select", { ariaLabel: UI.operation });
  for (const [k, name] of Object.entries(UI.ops)) op.append(el("option", { value: k, textContent: name, selected: k === init.op }));
  const base = el("select", { ariaLabel: UI.enteredAs });
  for (let n = 2; n <= 16; n++) base.append(el("option", { value: String(n), textContent: String(n), selected: String(n) === init.base }));
  const width = el("input", { type: "number", className: "tt-field ns-width", min: 1, max: MAX_WIDTH, step: 1, value: init.w, ariaLabel: UI.width });
  const sample = el("select", { ariaLabel: UI.sample }, el("option", { value: "", textContent: FRAME.sample }));
  ADD_SAMPLES.forEach(([label], i) => sample.append(el("option", { value: String(i), textContent: label })));
  const groups = [
    shell.group(UI.valueGroup, shell.labelled(UI.firstNumber, a), shell.labelled(UI.operation, op), shell.labelled(UI.secondNumber, b)),
    shell.group(UI.system, shell.labelled(UI.enteredAs, base), shell.labelled(UI.width, width)),
    shell.group(UI.sample, sample),
  ];

  const through = el("input", { type: "checkbox", id: "ns-add-through" });
  const prev = el("button", { type: "button", className: "btn btn-sm fe-btn", textContent: UI.previousStep });
  const next = el("button", { type: "button", className: "btn btn-sm fe-btn", textContent: UI.nextStep });
  const where = el("span", { className: "ns-where", ariaLive: "polite" });
  const controls = el("div", { className: "ns-through" }, el("label", { htmlFor: "ns-add-through" }, through, " ", UI.stepThrough), prev, next, where);
  const results = el("div", { className: "an-results", "aria-live": "polite" });
  const reference = el("details", { className: "ns-referencebox" }, el("summary", { textContent: UI.reference }), toDom(referenceNode()));
  const pane = el("div", {}, results, reference);

  let shown = 1, last = null;
  function draw(reset = false) {
    if (reset) shown = 1;
    width.disabled = base.value !== "2";   // the width is for bit patterns; other bases use the longer number's digits
    const r = addWorked({ a: a.value, b: b.value, base: Number(base.value), width: width.value === "" ? NaN : Number(width.value), op: op.value });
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
    mountStepOutputActions(results, UI.outputs.add);
  }

  for (const c of [a, b, op, base, width]) c.addEventListener("input", () => draw(true));
  through.addEventListener("change", () => draw(true));
  prev.addEventListener("click", () => { shown = Math.max(1, shown - 1); draw(); });
  next.addEventListener("click", () => { shown += 1; draw(); });
  sample.addEventListener("change", () => {
    const s = ADD_SAMPLES[Number(sample.value)];
    if (!s) return;
    [a.value, b.value, base.value, width.value, op.value] = [s[1], s[2], String(s[3]), String(s[4]), s[5]];
    sample.value = ""; draw(true);
  });
  draw();
  return { groups, pane, draw, a, b, op, base, width, sample, through, next, prev, result: () => last };
}
