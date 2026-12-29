// L2.3: Adder delay and critical path page. Text from the person typing goes in with textContent. No numbers are typed in
// by hand below: every figure shown comes from calc.js.

import { el } from "../../../shared/src/logic/ui.js";
import { mountLogicShell } from "../../../shared/src/logic/chrome.js";
import { compareAdders, sweep, readNumbers, criticalPath } from "./calc.js";
import { UI, STEP, ERRORS, fill } from "./strings.js";

const DEFAULTS = { n: "32", k: "4", tFA: "300", tpg: "100", tpgBlock: "200", tAndOr: "200", tPrefix: "200", tXor: "100" };
const WIDTHS = [4, 8, 16, 32, 64];

export function mount(root, { chrome = false, embedded = false, links, storage } = {}) {
  const shell = mountLogicShell(root, { current: "adder-delay", title: UI.name, chrome, options: { embedded, links, storage } });
  const panel = { ...shell, group: shell.inputGroup };
  const inputs = {};
  const fieldNodes = Object.entries(UI.fields).map(([key, [label, tip]]) => {
    const input = el("input", { type: "text", value: DEFAULTS[key], inputMode: "decimal", oninput: draw });
    input.setAttribute("data-tip", tip); input.setAttribute("aria-label", label);
    inputs[key] = input;
    return shell.labelled(label, input);
  });
  panel.group(UI.adders, ...fieldNodes);
  const net = el("textarea", { rows: 6, value: UI.networkSample, oninput: draw });
  net.setAttribute("data-tip", UI.network[1]); net.setAttribute("aria-label", UI.network[0]);
  panel.group(UI.path, shell.labelled(UI.network[0], net));

  const adders = el("section", { className: "an-card" });
  const paths = el("section", { className: "an-card" });
  shell.main.append(adders, paths);
  if (chrome) {   // this area scrolls and holds no control: it takes the focus, so the keyboard can scroll it
    for (const [k, v] of [["tabindex", "0"], ["role", "group"], ["aria-label", UI.name]]) shell.main.setAttribute(k, v);
  }
  const say = (e) => fill(ERRORS[e.error], { field: UI.fields[e.field]?.[0] ?? e.field, line: e.line });

  function drawAdders() {
    const p = readNumbers(Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value])));
    adders.replaceChildren(el("h2", { textContent: UI.adders }));
    if (p.error) { adders.append(el("p", { className: "an-note", textContent: say(p) })); return; }
    const r = compareAdders(p);
    adders.append(el("ul", {}, ...r.steps.map((s) => el("li", { textContent: fill(STEP[s.key], s.params) }))));
    const rows = [["ripple", r.ripple], ["cla", r.cla], ["prefix", r.prefix]];
    const t = el("table", { className: "an-table" }, el("tr", {}, el("th", { textContent: UI.table.adder }), el("th", { textContent: UI.table.delay })),
      ...rows.map(([k, v]) => el("tr", { className: k === r.fastest ? "ns-best" : "" }, el("td", { textContent: UI.table[k] + (k === r.fastest ? ` (${UI.table.fastest})` : "") }), el("td", { textContent: String(v) }))));
    adders.append(t, el("h3", { textContent: UI.sweep }));
    const widths = sweep(p, WIDTHS);
    adders.append(el("table", { className: "an-table" },
      el("tr", {}, el("th", { textContent: "N" }), el("th", { textContent: UI.table.ripple }), el("th", { textContent: UI.table.cla }), el("th", { textContent: UI.table.prefix })),
      ...widths.map((w) => el("tr", {}, ...[w.n, w.ripple, w.cla, w.prefix].map((v) => el("td", { textContent: String(v) }))))));
  }

  function drawPath() {
    paths.replaceChildren(el("h2", { textContent: UI.path }));
    const r = criticalPath(net.value);
    if (r.empty) return;
    if (r.error) { paths.append(el("p", { className: "an-note", textContent: say(r) })); return; }
    paths.append(
      el("p", { textContent: fill(UI.longest, { path: [r.nodes.find((x) => x.name === r.path[0]).from, ...r.path].join(" > "), t: r.longest }) }),
      el("p", { textContent: fill(UI.shortest, { out: r.output, t: r.shortest }) }),
      el("table", { className: "an-table" },
        el("tr", {}, ...[UI.gate, UI.gateDelay, UI.gateIn, UI.late, UI.early].map((h) => el("th", { textContent: h }))),
        ...r.nodes.map((g) => el("tr", { className: r.path.includes(g.name) ? "ns-best" : "" }, ...[g.name, g.delay, g.inputs.join(" "), g.late, g.early].map((v) => el("td", { textContent: String(v) }))))));
  }

  function draw() { drawAdders(); drawPath(); }
  draw();
  return { destroy: () => shell.destroy(), draw, inputs, network: net };
}
