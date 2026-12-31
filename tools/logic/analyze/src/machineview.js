// WB1.2: the state machine's text views on the Analyzer page: state bits, start and reset, state table, equations, downloads.
// The data comes from tools/shared/src/logic/machine.js; this file only draws it. All text goes in with textContent.

import { SECTIONS, cellText, equationsOf, fsmText, machineMarkdown, resetText, stateBits, stateTable } from "../../../shared/src/logic/machine.js";
import { functionFile } from "../../../shared/src/logic/export.js";
import { layoutFsm } from "../../../shared/src/logic/fsmdiagram.js";
import { diagramFileName, diagramSvg, outputLegend } from "../../../shared/src/logic/fsmview.js";
import { figureRole } from "../../../shared/src/roles.js";
import { texName } from "../../../shared/src/logic/forms.js";
import { combinations } from "../../../shared/src/logic/model/fsm/fsm.mjs";
import { outputFileName } from "../../../shared/src/output-actions.js";
import { mountLogicOutput } from "../../../shared/src/logic/output.js";
import { S, fill } from "./strings.js";

const safe = (s) => String(s).replace(/[^A-Za-z0-9_-]/g, "_");

/** The state bits table. */
function bitsView(m, el) {
  const t = el("table", { className: "an-table an-bits" });
  t.append(el("thead", {}, el("tr", {}, ...S.bitHeads.map((h) => el("th", { textContent: h, scope: "col" })))));
  t.append(el("tbody", {}, ...stateBits(m).map((b) => el("tr", {}, ...[b.variable, b.element, b.type, b.label].map((x) => el("td", { textContent: x }))))));
  return el("div", { className: "an-table-wrap" }, t);
}

/** The state table: a column per input combination, or one row per state and combination above four inputs. */
function tableView(m, el) {
  const t = stateTable(m), table = el("table", { className: "an-table an-states" });
  const th = (text, extra = {}) => el("th", { textContent: text, scope: "col", ...extra });
  const out = (cls = "an-out") => t.outputs.map((c) => th(c.shown, { className: cls }));
  const names = t.inputs.map((i) => i.shown);
  if (t.wide) {
    table.append(el("thead", {}, el("tr", {}, th(S.presentState), th(S.code), ...names.map((n) => th(n)), th(S.nextState), ...(t.kind === "mealy" ? out() : []))));
    table.append(el("tbody", {}, ...t.rows.map((r) => el("tr", {}, el("td", { textContent: r.state }), el("td", { textContent: r.code }), ...r.combo.split("").map((b) => el("td", { textContent: b })), el("td", { textContent: r.next }), ...(r.outputs ?? []).map((o) => el("td", { className: "an-out", textContent: o }))))));
  } else {
    const head = t.combos.map((c) => th(c ? `${names.join("")} = ${c}` : S.nextState));
    table.append(el("thead", {},
      el("tr", {}, el("th", { rowSpan: 2, textContent: S.presentState, scope: "col" }), el("th", { rowSpan: 2, textContent: S.code, scope: "col" }),
        el("th", { colSpan: t.combos.length, scope: "colgroup", textContent: t.kind === "mealy" ? S.nextStateOutputs : S.nextState }), ...(t.kind === "moore" ? [el("th", { colSpan: t.outputs.length, scope: "colgroup", className: "an-out", textContent: S.machineOutputs })] : [])),
      el("tr", {}, ...head.map((h) => h), ...(t.kind === "moore" ? out() : []))));
    table.append(el("tbody", {}, ...t.rows.map((r) => el("tr", {}, el("td", { textContent: r.state }), el("td", { textContent: r.code }), ...r.cells.map((c) => el("td", { textContent: cellText(c) })), ...(r.outputs ?? []).map((o) => el("td", { className: "an-out", textContent: o }))))));
  }
  return el("div", { className: "an-table-wrap" }, table);
}

/** The circuit's labels in the shape the diagram takes: { id: { text, tex } }. */
const displayNames = (m) => Object.fromEntries(Object.entries(m.names ?? {}).map(([id, name]) => [id, { text: name, tex: texName(name) }]));

/** WB1.3: the state diagram on a figure plate (figure roles only), its output legend, and the SVG download. */
function diagramSection(m, ctx, { el, button, download }) {
  const sec = el("section", { className: "an-diagram" }, el("h3", { textContent: S.diagram }));
  const names = displayNames(m), layout = layoutFsm(m.fsm, { names });
  if (layout.tooMany) {
    sec.append(el("p", { className: "an-note", textContent: fill(S.tooMany, { count: layout.count, max: layout.max }) }));
    return sec;
  }
  const plate = el("div", { className: "an-plate", role: "group", ariaLabel: S.diagram });
  plate.style.cssText = "background:var(--fig-background);border:1px solid var(--fig-rule);padding:0.5rem;overflow-x:auto;color:var(--fig-ink)";
  plate.innerHTML = diagramSvg(layout, { mode: "page" });   // every string from the machine is escaped inside diagramSvg
  sec.append(plate);
  const svg = () => {
    const font = getComputedStyle(document.documentElement).getPropertyValue("--fig-font").trim().replace(/^["']|["']$/g, "");
    return diagramSvg(layout, { mode: "file", roles: { ink: figureRole("ink"), muted: figureRole("muted"), background: figureRole("background"), font: font || undefined } });
  };
  const figure = plate.querySelector("svg"), file = outputFileName(S.diagram, "svg");   // the name Export gives it
  if (figure) mountLogicOutput(figure, { label: S.diagram, formats: () => ({
    svg: svg(),
    latex: `\\includesvg{${file.replace(/\.svg$/i, "")}}\n`,
    markdown: `![${S.diagram}](${file})\n`,
  }) });
  const legend = outputLegend(m.fsm, names);
  if (legend) sec.append(el("p", { className: "an-note", textContent: legend }));
  if (ctx.exporting) {
    sec.append(el("div", { className: "an-bar" }, button(S.downloadDiagram, () => download(diagramFileName(m.fsm), svg(), "image/svg+xml"), S.downloadDiagramTitle)));
  }
  return sec;
}

/**
 * ctx: { dontCare, start, setDontCare(on), setStart(code), exporting }. kit: the page's helpers { el, button, copyText, download, formCard }.
 * Returns the sections below the verdict.
 */
export function machineView(r, ctx, kit) {
  const m = r.machine, { el, button, copyText, download, formCard } = kit;
  const box = el("div", { className: "an-machine" });
  const bits = bitsView(m, el);
  box.append(el("h3", { textContent: S.stateBits }), bits);
  mountLogicOutput(bits, { label: S.stateBits });

  // Start and reset (D2).
  const reset = resetText(m), startBox = el("section", { className: "an-start" }, el("h3", { textContent: S.startState }));
  if (reset) startBox.append(el("p", { textContent: reset }));
  else {
    const pick = el("select", { ariaLabel: S.startState });
    for (const code of combinations(m.storage.length)) pick.append(el("option", { value: code, textContent: code, selected: code === m.reset.code }));
    pick.addEventListener("change", () => ctx.setStart(pick.value));
    startBox.append(el("p", {}, S.noReset, pick));
  }
  if (m.unreachable.length) startBox.append(el("p", { className: "an-note", textContent: fill(S.unreachable, { codes: m.unreachable.join(", "), start: m.report.start }) }));
  box.append(startBox);
  mountLogicOutput(startBox, { label: S.startLabel });

  const states = tableView(m, el);
  box.append(el("h3", { textContent: S.stateTable }), states);
  mountLogicOutput(states, { label: S.stateTable });
  box.append(diagramSection(m, ctx, { el, button, download }));

  // Equations, with the B1 steps folded (built when opened).
  const eqs = equationsOf(m, { dontCare: ctx.dontCare });
  const bar = el("div", { className: "an-bar" });
  if (m.unreachable.length) {
    const on = el("input", { type: "checkbox", checked: ctx.dontCare, id: "an-dc" });
    on.addEventListener("change", () => ctx.setDontCare(on.checked));
    box.append(el("label", { className: "an-dc-switch", htmlFor: "an-dc" }, on, S.useDontCares));
  }
  let last = "";
  for (const e of eqs) {
    if (e.section !== last) { box.append(el("h3", { textContent: SECTIONS[e.section] })); last = e.section; }
    box.append(formCard(e.forms, e.fn, r, { heading: e.heading, lazy: true, verilog: false, level: 4 }));
  }
  if (!eqs.some((e) => e.section === "excitation")) box.append(el("p", { className: "an-note", textContent: S.dInput }));

  if (ctx.exporting) {
    const title = r.title || S.machineTitle;
    bar.append(
      button(S.copyMarkdown, (b) => copyText(machineMarkdown(m, { title, dontCare: ctx.dontCare }), b), S.copyMachineTitle),
      button(S.downloadFsm, () => download(`${safe(m.fsm.id)}.fsm.json`, fsmText(m)), S.downloadFsmTitle),
      button(S.downloadFunctions, () => eqs.forEach((e) => download(`${safe(e.fn.id)}.function.json`, functionFile(e.fn))), S.downloadEquations),
    );
    box.append(el("section", { className: "an-export" }, el("h3", { textContent: S.export }), bar));
  }
  return box;
}
