// L2.4: Setup and hold page. Every number shown comes from calc.js; text typed in goes in with textContent.
// The timing figure is an SVG string of var(--fig-*) tokens only; it is set from our own numbers, never from typed text.

import { el } from "../../../shared/src/logic/ui.js";
import { mountLogicShell } from "../../../shared/src/logic/chrome.js";
import { timing, readNumbers, timingFigure } from "./calc.js";
import { UI, STEP, ERRORS, fill } from "./strings.js";

const DEFAULTS = { tc: "300", tpcq: "80", tccq: "40", tpd: "120", tcd: "20", tsetup: "30", thold: "25", skew: "10" };

export function mount(root, { chrome = false, embedded = false, links, storage } = {}) {
  const shell = mountLogicShell(root, { current: "setup-hold", title: UI.name, chrome, options: { embedded, links, storage } });
  const inputs = {};
  const nodes = Object.entries(UI.fields).map(([key, [label, tip]]) => {
    const input = el("input", { type: "text", value: DEFAULTS[key], inputMode: "decimal", oninput: draw });
    input.setAttribute("data-tip", tip); input.setAttribute("aria-label", label);
    inputs[key] = input;
    return shell.labelled(label, input);
  });
  shell.inputGroup(UI.inputs, ...nodes);
  const out = el("section", { className: "an-card" });
  shell.main.append(out);
  if (chrome) {   // this area scrolls and holds no control: it takes the focus, so the keyboard can scroll it
    for (const [k, v] of [["tabindex", "0"], ["role", "group"], ["aria-label", UI.name]]) shell.main.setAttribute(k, v);
  }

  function draw() {
    const p = readNumbers(Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value])));
    out.replaceChildren(el("h2", { textContent: UI.name }));
    if (p.error) { out.append(el("p", { className: "an-note", textContent: fill(ERRORS[p.error], { field: UI.fields[p.field]?.[0] ?? p.field }) })); return; }
    const r = timing(p);
    const verdict = (ok) => (ok ? UI.pass : UI.fail);
    out.append(
      el("ul", {}, ...r.steps.map((s) => el("li", { textContent: fill(STEP[s.key], s.params) }))),
      el("p", { className: "ns-setup", textContent: `${UI.setup}: ${UI.slack} ${r.setupSlack}. ${verdict(r.setupOk)}.` }),
      el("p", { className: "ns-hold", textContent: `${UI.hold}: ${UI.slack} ${r.holdSlack}. ${verdict(r.holdOk)}.` }),
      el("p", { textContent: r.minPeriod > 0
        ? `${UI.minPeriod}: ${r.minPeriod}. ${UI.fmax}: ${Math.round(r.fmax * 1e6) / 1e3} (per 1000 time units).`
        : UI.noLimit }),
      el("h3", { textContent: UI.figure }),
    );
    const fig = el("div", { className: "ns-figure" });
    fig.innerHTML = timingFigure(r, p, UI.fig);   // our own SVG built from numbers only
    out.append(fig);
  }
  draw();
  return { destroy: () => shell.destroy(), draw, inputs };
}
