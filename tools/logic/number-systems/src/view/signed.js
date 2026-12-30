// N1.3: the Signed task's page: its inputs (toolbar groups), the answer strip, the worked steps (all, or one at a time)
// and the Reference. Replaces the Integers view. Text typed goes in as text.
//
//   signedView(shell, { n, base, w, sys, extend }) -> { groups, pane, draw, controls }

import { el } from "../../../../shared/src/logic/ui.js";
import { mountStepOutputActions } from "../../../../shared/src/logic/output.js";
import { signedWorked } from "../worked/signed.js";
import { stepsNode, signedAnswerNode } from "./steps.js";
import { referenceNode } from "./reference.js";
import { toDom } from "./vnode.js";
import { SYSTEMS, SYSTEM_NAMES, BASES, MAX_WIDTH } from "../numbers.js";
import { UI, FRAME, SIGNED_SAMPLES, fill } from "../strings.js";

/** The first value of `init` that is allowed, so an old address with a wrong entry opens on a default. */
export function signedInit(init = {}) {
  return {
    n: init.n ?? "",
    base: Object.hasOwn(BASES, init.base) ? String(init.base) : "10",
    w: /^\d{1,2}$/.test(init.w ?? "") && Number(init.w) >= 1 && Number(init.w) <= MAX_WIDTH ? String(init.w) : "8",
    sys: SYSTEMS.includes(init.sys) ? init.sys : "twos",
    extend: init.extend ?? "",
  };
}

/** Build the task: { groups (toolbar), pane, draw, ... } for app.js. */
export function signedView(shell, initial = {}) {
  const init = signedInit(initial);
  const number = el("input", { type: "text", className: "tt-field ns-text", ariaLabel: UI.number, spellcheck: false, placeholder: "-45", value: init.n });
  number.setAttribute("autocomplete", "off");
  const base = el("select", { ariaLabel: UI.enteredAs });
  for (const [b, name] of Object.entries(BASES)) base.append(el("option", { value: b, textContent: name, selected: b === init.base }));
  const width = el("input", { type: "number", className: "tt-field ns-width", min: 1, max: MAX_WIDTH, step: 1, value: init.w, ariaLabel: UI.width });
  const system = el("select", { ariaLabel: UI.system });
  for (const s of SYSTEMS) system.append(el("option", { value: s, textContent: SYSTEM_NAMES[s], selected: s === init.sys }));
  const extend = el("input", { type: "number", className: "tt-field ns-width", min: 2, max: MAX_WIDTH, step: 1, value: init.extend, ariaLabel: UI.extendTo });
  const sample = el("select", { ariaLabel: UI.sample }, el("option", { value: "", textContent: FRAME.sample }));
  SIGNED_SAMPLES.forEach(([label], i) => sample.append(el("option", { value: String(i), textContent: label })));
  const groups = [
    shell.group(UI.valueGroup, shell.labelled(UI.number, number), shell.labelled(UI.enteredAs, base), shell.labelled(UI.width, width)),
    shell.group(UI.system, shell.labelled(UI.system, system), shell.labelled(UI.extendTo, extend)),
    shell.group(UI.sample, sample),
  ];

  const through = el("input", { type: "checkbox", id: "ns-signed-through" });
  const prev = el("button", { type: "button", className: "btn btn-sm fe-btn", textContent: UI.previousStep });
  const next = el("button", { type: "button", className: "btn btn-sm fe-btn", textContent: UI.nextStep });
  const where = el("span", { className: "ns-where", ariaLive: "polite" });
  const controls = el("div", { className: "ns-through" }, el("label", { htmlFor: "ns-signed-through" }, through, " ", UI.stepThrough), prev, next, where);
  const results = el("div", { className: "an-results", "aria-live": "polite" });
  const reference = el("details", { className: "ns-referencebox" }, el("summary", { textContent: UI.reference }), toDom(referenceNode()));
  const pane = el("div", {}, results, reference);

  let shown = 1, last = null;
  const sync = () => { const dec = base.value === "10"; system.disabled = dec; extend.disabled = dec; };

  function draw(reset = false) {
    if (reset) shown = 1;
    sync();
    const w = width.value === "" ? NaN : Number(width.value);
    const r = signedWorked({ text: number.value, base: Number(base.value), width: w, system: system.value, extend: extend.value === "" ? null : Number(extend.value) });
    last = r;
    results.replaceChildren();
    if (r.empty) { results.append(el("p", { className: "an-note", textContent: FRAME.empty })); return; }
    if (r.error) { results.append(el("p", { className: "an-error", role: "alert", textContent: r.error })); return; }
    const n = r.steps.length, stepping = through.checked && n > 0;
    const upto = stepping ? Math.min(shown, n) : n;
    if (!stepping || upto === n) results.append(toDom(signedAnswerNode(r)));
    controls.querySelectorAll("button").forEach((b) => { b.hidden = !stepping; });
    prev.disabled = upto <= 1; next.disabled = upto >= n;
    where.textContent = stepping ? fill(FRAME.stepOf, { i: upto, n }) : "";
    results.append(el("section", { className: "an-card" }, el("div", { className: "ns-stepshead" }, el("h3", { textContent: UI.workedSteps }), controls), toDom(stepsNode(r.steps, upto))));
    mountStepOutputActions(results, UI.outputs.signed);
  }

  for (const c of [number, base, width, system, extend]) c.addEventListener("input", () => draw(true));
  through.addEventListener("change", () => draw(true));
  prev.addEventListener("click", () => { shown = Math.max(1, shown - 1); draw(); });
  next.addEventListener("click", () => { shown += 1; draw(); });
  sample.addEventListener("change", () => {
    const s = SIGNED_SAMPLES[Number(sample.value)];
    if (!s) return;
    [number.value, base.value, width.value, system.value, extend.value] = [s[1], String(s[2]), String(s[3]), s[4], s[5] === null ? "" : String(s[5])];
    sample.value = ""; draw(true);
  });
  draw();
  return { groups, pane, draw, number, base, width, system, extend, sample, through, next, prev, result: () => last };
}
