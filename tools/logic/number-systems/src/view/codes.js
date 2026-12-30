// BUG15: the Codes task's page: Gray, excess-3 and offset binary. Inputs (toolbar groups), the answer strip, the worked steps.
//
//   codesView(shell, { mode, a, w }) -> { groups, pane, draw, mode, a, w, sample }

import { el } from "../../../../shared/src/logic/ui.js";
import { mountStepOutputActions } from "../../../../shared/src/logic/output.js";
import { codesWorked, CODE_MODES } from "../worked/codes.js";
import { stepsNode, addAnswerNode } from "./steps.js";
import { toDom } from "./vnode.js";
import { UI, FRAME, CODE_SAMPLES } from "../strings.js";

/** Build the task: { groups (toolbar), pane, draw, ... } for app.js. */
export function codesView(shell, initial = {}) {
  const field = (label, value, type = "text") => {
    const f = el("input", { type, className: "tt-field ns-text", ariaLabel: label, spellcheck: false, value });
    f.setAttribute("autocomplete", "off");
    return f;
  };
  const start = CODE_MODES.includes(initial.mode) ? initial.mode : "gray";
  const mode = el("select", { ariaLabel: UI.operation });
  for (const [k, name] of Object.entries(UI.codeModes)) mode.append(el("option", { value: k, textContent: name, selected: k === start }));
  const a = field(UI.number, initial.a ?? ""), w = field(UI.width, initial.w || "8", "number");
  const sample = el("select", { ariaLabel: UI.sample }, el("option", { value: "", textContent: FRAME.sample }));
  CODE_SAMPLES.forEach(([label], i) => sample.append(el("option", { value: String(i), textContent: label })));
  const widthLabel = shell.labelled(UI.width, w);
  const groups = [
    shell.group(UI.valueGroup, shell.labelled(UI.operation, mode), shell.labelled(UI.number, a), widthLabel),
    shell.group(UI.sample, sample),
  ];
  const results = el("div", { className: "an-results", "aria-live": "polite" });
  const pane = el("div", {}, results);

  function draw() {
    widthLabel.hidden = !mode.value.endsWith("offset");
    const r = codesWorked({ mode: mode.value, a: a.value, w: w.value });
    results.replaceChildren();
    if (r.empty) { results.append(el("p", { className: "an-note", textContent: FRAME.empty })); return; }
    if (r.error) { results.append(el("p", { className: "an-error", role: "alert", textContent: r.error })); return; }
    results.append(toDom(addAnswerNode(r)), el("section", { className: "an-card" }, el("h3", { textContent: UI.workedSteps }), toDom(stepsNode(r.steps))));
    mountStepOutputActions(results, UI.outputs.codes);
  }

  for (const c of [a, w, mode]) c.addEventListener("input", draw);
  sample.addEventListener("change", () => {
    const s = CODE_SAMPLES[Number(sample.value)];
    if (!s) return;
    [mode.value, a.value, w.value] = [s[1], s[2], s[3] || "8"];
    sample.value = ""; draw();
  });
  draw();
  return { groups, pane, draw, mode, a, w, sample };
}
