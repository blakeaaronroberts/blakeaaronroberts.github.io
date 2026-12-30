// The Workbench's Function section: the Truth Table, K-map and Boolean Solver (Algebra) modules (through their index.js,
// tool interface 1) and a drawn Circuit view, kept on one function. The function either follows the circuit (the Circuit Analyzer computes it) or was written by hand, and
// then it is saved with the figure; the host (the Schematic Editor) holds both, so Undo covers either.
//
//   const section = await mount(element, { circuit, written, write, build, status }); section.refresh()
//
// A state machine's next-state and output functions are shown read-only (WB1.4, D4). matchOf, circuitFunctions and
// machineFunctions have no DOM.

import * as analyzer from "../../logic/analyze/src/index.js";
import * as truthTable from "../../logic/truth-table/src/index.js";
import * as kmap from "../../logic/kmap/src/index.js";
import * as solver from "../../logic/solver/src/index.js";
import { typesetSvg } from "../../shared/src/logic/svgmath.js";
import { functionsOf, functionText } from "../../shared/src/logic/functions.js";
import { equationsOf } from "../../shared/src/logic/machine.js";
import { compareFunctions, fromTable } from "../../shared/src/logic/model/logic/index.mjs";
import { buildCircuit, shareVariables } from "../../shared/src/logic/build.js";
import { buildExport } from "../../shared/src/logic/termforms.js";
import { nextStep } from "./domains.js";

const MOST_ROWS = 8;
/** What the views hold while the circuit has no function and none is written: a table to write over (A, B to F, all 0). */
export const STARTER = [fromTable({ id: "F", output: "F", variables: ["A", "B"], table: "0000" })];
/** The gate styles of Build (build.js STYLES), as the menu names them. */
const STYLE_NAMES = [["sop", "AND-OR (sum of products)"], ["nand", "NAND only"], ["pos", "OR-AND (product of sums)"]];
const FOLLOWS = "Function follows the circuit";
const READONLY = "Next-state and output functions of the state machine (read only)";

/**
 * EMB1.6: in a domain Workbench (`mode` given) the analyzer's "so it has no truth table" is a next step, not a dead end:
 * Combinational offers Sequential; Sequential keeps what the circuit stores and drops the clause. No mode: the text as it is.
 */
const NO_TABLE = /,? so it has no truth table\./;
const forMode = (message, mode) => {
  if (!mode || !NO_TABLE.test(message)) return message;
  return mode === "combinational" ? nextStep("stores-state", mode) : message.replace(NO_TABLE, ".");
};

/** { functions } of a circuit (one per output), or { message } saying why it has none (a next step in a domain: `mode` given). */
export function circuitFunctions(circuitText, mode = null) {
  try {
    const r = analyzer.formats.read("circuit", circuitText);
    if (!r.result.shown) return { message: forMode(r.result.message, mode) };
    return r.state.functions?.length ? { functions: r.state.functions, names: r.state.names } : { message: mode ? nextStep("no-function", mode) : "The circuit has no function." };
  } catch (e) { return { message: e.message }; }
}

/**
 * { functions } of a state machine's next-state and output functions (the excitation equations are not shown, D4), all on the
 * same inputs, or { message } saying why the circuit is not a state machine.
 */
export function machineFunctions(circuitText, mode = null) {
  try {
    const r = analyzer.formats.read("circuit", circuitText, { machineOnly: true });
    if (!r.result.shown) return { message: forMode(r.result.message, mode) };
    const list = equationsOf(r.state.machine).filter((e) => e.section !== "excitation").map((e) => e.fn);
    return list.length ? { functions: shareVariables(list) } : { message: mode ? nextStep("no-machine-functions", mode) : "The state machine has no next-state or output functions." };
  } catch (e) { return { message: e.message }; }
}

/**
 * The display names of what the functions call their inputs and outputs: `ports` is the design's { portId: { text, tex,
 * label } } (the label rule, names.js). The analyzer calls an input by a variable of its own when the port's name is not
 * one, and says in `names` which port that is (a bus member as "A[3]", found through the circuit's groups).
 */
export function namesFor(circuitText, ports) {
  if (!ports) return null;
  const c = circuitFunctions(circuitText), out = { ...ports };
  let groups = {};
  try { groups = JSON.parse(circuitText).groups ?? {}; } catch { /* no buses */ }
  const member = {};
  for (const [bus, ids] of Object.entries(groups)) if (Array.isArray(ids)) ids.forEach((id, i) => { member[`${bus}[${ids.length - 1 - i}]`] = id; });
  const outputs = new Set((c.functions ?? []).map(nameOf));
  for (const v of new Set((c.functions ?? []).flatMap((f) => f.variables))) {
    const shown = c.names?.[v], id = member[shown] ?? shown;
    if (!outputs.has(v) && ports[id]) out[v] = ports[id];
  }
  return out;
}

/** Whether a written function is about this circuit: every output is one of its outputs, every input one of its inputs. */
export function writtenFits(circuitText, written, ports) {
  let list = [];
  try { list = JSON.parse(circuitText).ports ?? []; } catch { return false; }
  const names = namesFor(circuitText, ports) ?? {}, has = (dir, id) => list.some((p) => p.dir === dir && p.id === id);
  return written.every((f) => has("out", nameOf(f)) && f.variables.every((v) => has("in", names[v]?.code ?? v)));
}

/** A message with each port's name replaced by what it is shown as. */
export const namedMessage = (text, names) => Object.entries(names ?? {}).reduce((t, [id, n]) =>
  (n.text === id || !/^\w{2,}$/.test(id) ? t : t.replace(new RegExp(`(?<![\\w$])${id}(?![\\w$])`, "g"), () => n.text)), text);

const nameOf = (f) => f.output ?? f.id;

/** What a written function and the circuit say of each other: { state: "follows" | "matches" | "differs" | "unknown", text }. */
export function matchOf(circuitText, written, ports = null) {
  const names = namesFor(circuitText, ports), shownAs = (id) => names?.[id]?.text ?? id;
  if (!written?.length) return { state: "follows", text: FOLLOWS };
  const c = circuitFunctions(circuitText);
  if (c.message) return { state: "unknown", text: namedMessage(c.message, names) };
  const rows = new Set();
  for (const fn of written) {
    const mine = c.functions.find((f) => nameOf(f) === nameOf(fn)) ?? (written.length === 1 && c.functions.length === 1 ? c.functions[0] : null);
    if (!mine) return { state: "differs", text: `The circuit has no output called ${shownAs(nameOf(fn))}.` };
    const [a, b] = shareVariables([{ ...fn, output: "f" }, { ...mine, output: "g" }]);
    for (const row of compareFunctions(a, b).rows) rows.add(row.row);
  }
  if (!rows.size) return { state: "matches", text: "Circuit matches the function" };
  const list = [...rows].sort((a, b) => a - b);
  return { state: "differs", text: `Circuit differs from the function at ${list.length === 1 ? "row" : "rows"} ${list.slice(0, MOST_ROWS).join(", ")}${list.length > MOST_ROWS ? ", …" : ""}` };
}

/** The files of one of the shared exports (termforms.js) for the written function, else the circuit's: { files } or { error }. */
export function exportFiles(id, circuitText, written, ports = null) {
  const found = written ? { functions: written } : circuitFunctions(circuitText);
  const names = namesFor(circuitText, ports);
  if (!found.functions) return { error: namedMessage(found.message, names) };
  const list = shareVariables(found.functions);
  const r = buildExport(id, { variables: list[0].variables, outputs: list.map((x) => ({ name: nameOf(x), table: x.table })), ...(names ? { names } : {}) });
  return r.error ? r : { files: r };
}

/** A cheap key for what a list of functions says (names, inputs, tables). */
export const keyOf = (list) => list.map((f) => `${nameOf(f)}(${f.variables.join(",")})=${f.table}`).join(";");

import { casesHtml } from "./function-cases.js";
import { createUiSelect, hydrateSelects } from "../../shared/src/editor/ui-select.js";
import { floatField } from "../../shared/src/editor/float-field.js";
import { fill, W } from "./strings.js";

const VIEWS = [["truth-table", "Truth table", truthTable], ["kmap", "K-map", kmap], ["circuit", "Circuit", null], ["solver", "Algebra", solver]];

export async function mount(element, host) {
  const make = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  const button = (text, onclick) => make("button", { type: "button", className: "btn btn-sm fe-btn", textContent: text, onclick });
  const state = make("p", { className: "fe-fn-state" });
  state.setAttribute("role", "status");
  let shownList = null, readonly = false;   // readonly: the views hold a state machine's functions (D4)
  const style = createUiSelect(document, { options: STYLE_NAMES, value: STYLE_NAMES[0][0], label: W.gatesLabel, extra: { class: "fe-fn-style" } });
  style.classList.add("fe-fn-style");
  const styleText = () => STYLE_NAMES.find(([v]) => v === style.value)?.[1] ?? "";
  const build = button("Build circuit from function", () => {
    // What was written last, even before the refresh that follows it has run (the host refreshes 150 ms after a change).
    const list = host.written() ?? shownList;
    if (!list) return;
    try {
      const circuit = buildCircuit(list, { style: style.value }), gates = circuit.elements.length;
      const said = `Built the circuit from the function: ${gates} ${gates === 1 ? "gate" : "gates"}, ${styleText()}. Undo (Ctrl+Z) brings the figure back.`;
      host.build(JSON.stringify(circuit), list, namesFor(host.circuit(), host.names?.()), said);
    }
    catch (e) { host.status(`Could not build the circuit: ${e.message}`, true); }
  });
  build.classList.add("fe-fn-build");
  const follow = button("Follow the circuit", () => host.write(null));
  follow.classList.add("fe-fn-follow");
  const tabs = make("span", { className: "fe-seg ts-tabs fe-fn-tabs" });
  tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", W.functionViews);
  const bar = make("div", { className: "fe-fn-bar" });
  bar.append(tabs, state, style, build, follow);
  const body = make("div", { className: "fe-fn-body" });
  element.replaceChildren(bar, body);

  // INT2: a function written on an empty circuit builds it, and the circuit keeps following the function while it is
  // the one built here; once it is edited by hand, a write only sets the function (and the status bar says where they differ).
  let builtText = null;
  const isEmpty = (text) => { try { return !JSON.parse(text).elements?.length; } catch { return false; } };
  /** Build the circuit from a written list, if the circuit follows it; false when it does not (or a constant cannot be built). */
  function autoBuild(list) {
    const circuit = host.circuit();
    if (!isEmpty(circuit) && circuit !== builtText) return false;
    let built;
    try { built = buildCircuit(list, { style: style.value }); }
    catch (e) { host.write(list); host.status(`The circuit was not rebuilt: ${e.message}`, true); return true; }
    const gates = built.elements.length;
    host.build(JSON.stringify(built), list, namesFor(circuit, host.names?.()), `Built the circuit from the function: ${gates} ${gates === 1 ? "gate" : "gates"}, ${styleText()}. Undo (Ctrl+Z) brings the figure back.`);
    builtText = host.circuit();
    return true;
  }

  /** The Circuit view, as Function Lab draws it: the gates in the bar's style, and the Circuit Analyzer's reading of them. */
  async function drawn(el) {
    const picture = make("div", { className: "fl-drawing" }), reading = make("div");
    el.append(picture, reading);
    const tool = await analyzer.mount(reading, { chrome: false, features: ["analyze.export"], examples: [] });
    reading.querySelector(".ts-toolbar")?.remove();
    let drawing = 0, pack = null;
    async function draw(text, names) {
      const mine = ++drawing;
      try {
        const { loadPack, parseCircuit, convertHandLevels, resolveLogic, texNeeded, exportSvg } = await import("../../schematic-editor/src/index.js");
        const base = new URL("../../schematic-editor/symbol-pack/", import.meta.url);
        pack ??= loadPack(async (path) => { const r = await fetch(new URL(path, base)); if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.text(); });
        const symbols = await pack, doc = resolveLogic(convertHandLevels(parseCircuit(text).doc, symbols), symbols), typeset = new Map();
        await typesetSvg(texNeeded(doc, symbols), typeset);
        const svg = exportSvg(doc, symbols, { typeset, preserveLevels: true });
        if (mine === drawing) picture.replaceChildren(make("img", { src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, alt: `Gate circuit of ${names}` }));
      } catch (e) {
        if (mine === drawing) picture.replaceChildren(make("p", { className: "an-error", role: "alert", textContent: fill(W.noDrawing, { message: e.message }) }));
      }
    }
    return {
      load(_format, text) {
        const list = functionsOf(text);
        let circuit;
        try { circuit = JSON.stringify(buildCircuit(list, { style: style.value })); }
        catch (e) { picture.replaceChildren(make("p", { className: "an-error", textContent: e.message })); return { shown: false, message: e.message }; }
        draw(circuit, list.map(nameOf).join(", "));
        return tool.load("circuit", circuit);
      },
      on() {}, destroy: () => tool.destroy(),
    };
  }

  const views = [];
  // The Cases controls (the truth table that fills the Timing Diagram); the host wires them (casesPane)
  const cases = make("div", { className: "fe-fn-cases", innerHTML: casesHtml("btn btn-sm fe-btn") });
  hydrateSelects(cases, document);   // SEL2
  // UX2G: the port fields float their labels (the same text; the elements stay, so the truth-table wiring finds them)
  for (const input of cases.querySelectorAll("[data-truth-inputs], [data-truth-outputs]")) {
    const old = input.closest("label"), text = old?.textContent ?? "";
    const h = (tag, a = {}, ...k) => { const { class: c, text: t, ...rest } = a, e = make(tag); if (c) e.className = c; if (t != null) e.textContent = t; for (const [n, v] of Object.entries(rest)) e.setAttribute(n, v); e.append(...k); return e; };
    old?.replaceWith(floatField(h, text, input));
  }
  const shownViews = [];
  // FL2: the retired "cases" view id opens the truth table
  const select = (raw) => { const id = raw === "cases" ? "truth-table" : raw; for (const v of shownViews) { v.element.hidden = v.id !== id; v.tab.setAttribute("aria-selected", String(v.id === id)); if (v.slot) v.slot.hidden = v.id !== id; } };
  const schemaUrl = new URL("../../shared/src/logic/model/schema/function.schema.json", import.meta.url).href;
  for (const [id, label, module] of VIEWS) {
    const el = make("div", { className: "fe-fn-view" });
    el.dataset.fn = id;
    body.append(el);
    const tab = button(label, () => select(id));
    tab.setAttribute("role", "tab");
    tabs.append(tab);
    // The view's copy and export controls go to the host's Results pane, shown with the view.
    const slot = host.exportSlot ? host.exportSlot.appendChild(make("div", { hidden: true })) : null;
    const view = { id, element: el, tab, slot, key: null, tool: module ? await module.mount(el, { schemaUrl, exportSlot: slot, ...(id === "solver" ? { features: ["solver.goal", "solver.turn", "solver.export", "solver.input"] } : {}) }) : await drawn(el) };
    // The solver and the analyzer take no export slot: their button bars are moved there as they are drawn.
    if (slot && (id === "solver" || id === "circuit")) {
      view.observer = new MutationObserver(() => { const bars = el.querySelectorAll(".an-bar"); if (bars.length) slot.replaceChildren(...bars); });
      view.observer.observe(el, { childList: true, subtree: true });
    }
    views.push(view);
    shownViews.push(view);
    view.tool.on("change", (change) => {
      const list = functionsOf(change.text), key = keyOf(list);
      if (shownList && keyOf(shownList) === key) return;
      if (readonly) { for (const x of views) x.key = null; refresh(); return; }   // the views have no read-only option: an edit is put back
      view.key = keyOf(givenTo(view, list)) + JSON.stringify(namesFor(host.circuit(), host.names?.()));
      if (!autoBuild(list)) host.write(list);
    });
  }
  // FL2: the Cases controls share the Truth table tab (below the table)
  views.find((v) => v.id === "truth-table").element.append(cases);
  // The table's save and export buttons show in the Results pane too; each presses its own, which the host has wired.
  const truthSlot = views.find((v) => v.id === "truth-table").slot;
  if (truthSlot) for (const own of cases.querySelectorAll('[data-truth-action="save-copy"], [data-truth-action="export-copy"]')) {
    own.hidden = true;
    truthSlot.parentElement.append(button(own.textContent, () => own.click()));
  }
  select("truth-table");
  style.addEventListener("change", () => { const v = views.find((x) => x.id === "circuit"); v.key = null; refresh(); });

  // The solver works on one expression: with several outputs, this picks which.
  const algebra = views.find((v) => v.id === "solver");
  const output = createUiSelect(document, { label: W.output });
  const pick = make("div", { className: "fe-fn-pick", hidden: true });
  pick.append(make("span", { className: "fe-grouplabel label-mono", textContent: W.output }), output);
  const cannot = make("p", { className: "fe-fn-cannot", hidden: true });
  algebra.element.prepend(pick, cannot);
  output.addEventListener("change", () => { algebra.key = null; refresh(); });
  /** What a view is given: every output, except the solver, which takes the chosen one. */
  const givenTo = (v, list) => {
    if (v !== algebra) return list;
    const f = list.find((x) => nameOf(x) === output.value) ?? list[0];
    return [!f.expression && f.sop ? { ...f, expression: f.sop } : f];
  };

  function refresh() {
    const circuit = host.circuit(), written = host.written();
    const mode = host.mode?.() ?? null;   // EMB1.5: the domain's mode; none in the full Workbench
    let found = written ? null : circuitFunctions(circuit, mode);
    let problem = null;
    const machine = found?.message && mode !== "combinational" ? machineFunctions(circuit, mode) : null;   // Combinational never shows the state machine's functions
    if (machine?.functions) found = machine;
    readonly = !!machine?.functions;
    body.classList.toggle("fe-fn-ro", readonly);
    // A circuit with no function (empty, sequential, or parts the Analyzer cannot read) still shows the views, on a
    // starter table: writing a function there is how a circuit is built from one (WB1.1 hid them, leaving nothing to write in).
    try { shownList = written ?? (found.functions ? shareVariables(found.functions) : STARTER); }
    catch (e) { shownList = STARTER; problem = e.message; }
    const names = namesFor(circuit, host.names?.());
    if (shownList) {
      const ids = shownList.map(nameOf), chosen = ids.includes(output.value) ? output.value : ids[0];
      output.options = ids.map((n) => [n, names?.[n]?.text ?? n]);
      output.value = chosen;
      pick.hidden = ids.length < 2;
      for (const v of views) {
        const given = givenTo(v, shownList), key = keyOf(given) + JSON.stringify(names);
        if (v.key === key) continue;
        v.key = key;
        try {
          v.tool.names?.(names);
          const r = v.tool.load("function", functionText(given));
          if (!r.shown && v.id === "truth-table") problem = r.message;
          if (v === algebra) { cannot.hidden = r.shown; cannot.textContent = r.shown ? "" : r.message; }
        } catch (e) {
          if (v === algebra) { cannot.hidden = false; cannot.textContent = e.message; }
          else problem = e.message;
        }
      }
    }
    const m = readonly ? { state: "follows", text: READONLY } : written ? matchOf(circuit, written, host.names?.()) : found.message ? { state: "unknown", text: found.message } : { state: "follows", text: FOLLOWS };
    state.textContent = namedMessage(problem ?? m.text, names);
    state.dataset.state = m.state;
    build.disabled = !shownList || readonly;
    follow.disabled = !written || readonly;
    style.disabled = readonly;
  }
  /** INT3: a function written from outside (the timing pane's truth grid), as the views write one: the circuit builds itself if it follows. */
  const write = (list) => { if (!autoBuild(list)) host.write(list); };
  return { refresh, write, casesPane: cases, destroy() { for (const v of views) { v.observer?.disconnect(); v.tool.destroy(); v.slot?.remove(); } element.replaceChildren(); } };
}
