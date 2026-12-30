// N1.2: the Convert task's page: its inputs (toolbar groups), the answer strip, the worked steps (all, or one at a time),
// and the Reference. The only DOM code for Convert besides view/vnode.js's toDom. Text typed goes in as text.
//
//   convertView(shell, { n, from, to }) -> { groups, pane, draw, controls }

import { el } from "../../../../shared/src/logic/ui.js";
import { mountStepOutputActions } from "../../../../shared/src/logic/output.js";
import { parseNumeral, withBase } from "../../../../shared/src/logic/positional.js";
import { convertWorked } from "../worked/convert.js";
import { stepsNode, answerNode } from "./steps.js";
import { referenceNode } from "./reference.js";
import { toDom } from "./vnode.js";
import { UI, FRAME, CONVERT_SAMPLES, fill } from "../strings.js";

const baseSelect = (label, value) => {
  const s = el("select", { ariaLabel: label });
  for (let b = 2; b <= 16; b++) s.append(el("option", { value: String(b), textContent: String(b), selected: b === value }));
  return s;
};

/** The number as the person typed it, in its base: "-2D.4₁₆" (digits upper case, leading and trailing zeros dropped). */
export function sourceText(text, from) {
  const p = parseNumeral(text, from);
  return withBase(`${p.neg ? "-" : ""}${p.int}${p.frac ? "." + p.frac : ""}`, from);
}

/** Build the task: { groups (toolbar), pane, draw, ... } for app.js. */
export function convertView(shell, init) {
  const number = el("input", { type: "text", className: "tt-field ns-text", ariaLabel: UI.number, spellcheck: false, placeholder: "2D.4", value: init.n });
  number.setAttribute("autocomplete", "off");
  const from = baseSelect(UI.fromBase, init.from), to = baseSelect(UI.toBase, init.to);
  const sample = el("select", { ariaLabel: UI.sample }, el("option", { value: "", textContent: FRAME.sample }));
  CONVERT_SAMPLES.forEach(([label], i) => sample.append(el("option", { value: String(i), textContent: label })));
  const groups = [
    shell.group(UI.valueGroup, shell.labelled(UI.number, number), shell.labelled(UI.fromBase, from), shell.labelled(UI.toBase, to)),
    shell.group(UI.sample, sample),
  ];

  const through = el("input", { type: "checkbox", id: "ns-through" });
  const prev = el("button", { type: "button", className: "btn btn-sm fe-btn", textContent: UI.previousStep });
  const next = el("button", { type: "button", className: "btn btn-sm fe-btn", textContent: UI.nextStep });
  const where = el("span", { className: "ns-where", ariaLive: "polite" });
  const controls = el("div", { className: "ns-through" }, el("label", { htmlFor: "ns-through" }, through, " ", UI.stepThrough), prev, next, where);
  const results = el("div", { className: "an-results", "aria-live": "polite" });
  const reference = el("details", { className: "ns-referencebox" }, el("summary", { textContent: UI.reference }), toDom(referenceNode()));
  const pane = el("div", {}, results, reference);

  let shown = 1;
  let last = null;   // the latest result, so Next and Previous redraw without recomputing

  function draw(reset = false) {
    if (reset) shown = 1;
    const r = convertWorked(number.value, Number(from.value), Number(to.value));
    last = r;
    results.replaceChildren();
    if (r.empty) { results.append(el("p", { className: "an-note", textContent: FRAME.empty })); return; }
    if (r.error) { results.append(el("p", { className: "an-error", role: "alert", textContent: r.error })); return; }
    const n = r.steps.length, stepping = through.checked && n > 0;
    const upto = stepping ? Math.min(shown, n) : n;
    const done = !stepping || upto === n;
    if (done) results.append(toDom(answerNode(sourceText(number.value, Number(from.value)), r)));
    controls.querySelectorAll("button").forEach((b) => { b.hidden = !stepping; });
    prev.disabled = upto <= 1; next.disabled = upto >= n;
    where.textContent = stepping ? fill(FRAME.stepOf, { i: upto, n }) : "";
    const head = el("div", { className: "ns-stepshead" }, el("h3", { textContent: UI.workedSteps }), controls);
    results.append(el("section", { className: "an-card" }, head,
      n ? toDom(stepsNode(r.steps, upto)) : el("p", { className: "an-note", textContent: "" })));
    mountStepOutputActions(results, UI.outputs.convert);
  }

  for (const c of [number, from, to]) c.addEventListener("input", () => draw(true));
  through.addEventListener("change", () => draw(true));
  prev.addEventListener("click", () => { shown = Math.max(1, shown - 1); draw(); });
  next.addEventListener("click", () => { shown += 1; draw(); });
  sample.addEventListener("change", () => {
    const s = CONVERT_SAMPLES[Number(sample.value)];
    if (!s) return;
    [number.value, from.value, to.value] = [s[1], String(s[2]), String(s[3])];
    sample.value = ""; draw(true);
  });
  draw();
  return { groups, pane, draw, number, from, to, sample, through, next, prev, result: () => last };
}
