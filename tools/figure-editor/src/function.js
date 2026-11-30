// The Workbench's Function section: the Truth Table, K-map and Boolean Solver (Algebra) modules (through their index.js,
// tool interface 1), kept on one function. The function either follows the circuit (the Circuit Analyser computes it) or was written by hand, and
// then it is saved with the figure; the host (the Schematic Editor) holds both, so Undo covers either.
//
//   const section = await mount(element, { circuit, written, write, build, status }); section.refresh()
//
// matchOf and circuitFunctions have no DOM.

import * as analyzer from "../../logic/analyze/src/index.js";
import * as truthTable from "../../logic/truth-table/src/index.js";
import * as kmap from "../../logic/kmap/src/index.js";
import * as solver from "../../logic/solver/src/index.js";
import { functionsOf, functionText } from "../../shared/src/logic/functions.js";
import { compareFunctions } from "../../shared/src/logic/model/logic/index.mjs";
import { buildCircuit, shareVariables } from "../../shared/src/logic/build.js";
import { buildExport } from "../../shared/src/logic/termforms.js";

const MOST_ROWS = 8;
const FOLLOWS = "Function follows the circuit";

/** { functions } of a circuit (one per output), or { message } saying why it has none. */
export function circuitFunctions(circuitText) {
  try {
    const r = analyzer.formats.read("circuit", circuitText);
    if (!r.result.shown) return { message: r.result.message };
    return r.state.functions?.length ? { functions: r.state.functions } : { message: "The circuit has no function." };
  } catch (e) { return { message: e.message }; }
}

const nameOf = (f) => f.output ?? f.id;

/** What a written function and the circuit say of each other: { state: "follows" | "matches" | "differs" | "unknown", text }. */
export function matchOf(circuitText, written) {
  if (!written?.length) return { state: "follows", text: FOLLOWS };
  const c = circuitFunctions(circuitText);
  if (c.message) return { state: "unknown", text: c.message };
  const rows = new Set();
  for (const fn of written) {
    const mine = c.functions.find((f) => nameOf(f) === nameOf(fn)) ?? (written.length === 1 && c.functions.length === 1 ? c.functions[0] : null);
    if (!mine) return { state: "differs", text: `The circuit has no output called ${nameOf(fn)}.` };
    const [a, b] = shareVariables([{ ...fn, output: "f" }, { ...mine, output: "g" }]);
    for (const row of compareFunctions(a, b).rows) rows.add(row.row);
  }
  if (!rows.size) return { state: "matches", text: "Circuit matches the function" };
  const list = [...rows].sort((a, b) => a - b);
  return { state: "differs", text: `Circuit differs from the function at ${list.length === 1 ? "row" : "rows"} ${list.slice(0, MOST_ROWS).join(", ")}${list.length > MOST_ROWS ? ", …" : ""}` };
}

/** The files of one of the shared exports (termforms.js) for the written function, else the circuit's: { files } or { error }. */
export function exportFiles(id, circuitText, written) {
  const found = written ? { functions: written } : circuitFunctions(circuitText);
  if (!found.functions) return { error: found.message };
  const list = shareVariables(found.functions);
  const r = buildExport(id, { variables: list[0].variables, outputs: list.map((x) => ({ name: nameOf(x), table: x.table })) });
  return r.error ? r : { files: r };
}

/** A cheap key for what a list of functions says (names, inputs, tables). */
export const keyOf = (list) => list.map((f) => `${nameOf(f)}(${f.variables.join(",")})=${f.table}`).join(";");

const VIEWS = [["truth-table", "Truth table", truthTable], ["kmap", "K-map", kmap], ["solver", "Algebra", solver]];

export async function mount(element, host) {
  const make = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  const button = (text, onclick) => make("button", { type: "button", className: "btn btn-sm fe-btn", textContent: text, onclick });
  const state = make("p", { className: "fe-fn-state" });
  state.setAttribute("role", "status");
  let shownList = null;
  const build = button("Build circuit from function", () => {
    if (!shownList) return;
    try { host.build(JSON.stringify(buildCircuit(shownList)), shownList); }
    catch (e) { host.status(`Could not build the circuit: ${e.message}`, true); }
  });
  build.classList.add("fe-fn-build");
  const follow = button("Follow the circuit", () => host.write(null));
  follow.classList.add("fe-fn-follow");
  const tabs = make("span", { className: "fe-seg ts-tabs fe-fn-tabs" });
  tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", "Function views");
  const bar = make("div", { className: "fe-fn-bar" });
  bar.append(tabs, state, build, follow);
  const body = make("div", { className: "fe-fn-body" });
  element.replaceChildren(bar, body);

  const views = [];
  const select = (id) => { for (const v of views) { v.element.hidden = v.id !== id; v.tab.setAttribute("aria-selected", String(v.id === id)); } };
  const schemaUrl = new URL("../../shared/src/logic/model/schema/function.schema.json", import.meta.url).href;
  for (const [id, label, module] of VIEWS) {
    const el = make("div", { className: "fe-fn-view" });
    el.dataset.fn = id;
    body.append(el);
    const tab = button(label, () => select(id));
    tab.setAttribute("role", "tab");
    tabs.append(tab);
    const view = { id, element: el, tab, key: null, tool: await module.mount(el, { schemaUrl }) };
    views.push(view);
    view.tool.on("change", (change) => {
      const list = functionsOf(change.text), key = keyOf(list);
      view.key = key;
      if (shownList && keyOf(shownList) === key) return;
      host.write(list);
    });
  }
  select("truth-table");

  // The solver works on one expression: with several outputs, this picks which.
  const algebra = views.find((v) => v.id === "solver");
  const output = make("select", { ariaLabel: "Output" });
  const pick = make("label", { className: "fe-fn-pick", hidden: true }, );
  pick.append(make("span", { className: "fe-grouplabel label-mono", textContent: "Output" }), output);
  const cannot = make("p", { className: "fe-fn-cannot", hidden: true });
  algebra.element.prepend(pick, cannot);
  output.addEventListener("change", () => { algebra.key = null; refresh(); });
  /** What a view is given: every output, except the solver, which takes the chosen one. */
  const givenTo = (v, list) => (v === algebra ? [list.find((f) => nameOf(f) === output.value) ?? list[0]] : list);

  function refresh() {
    const circuit = host.circuit(), written = host.written();
    const found = written ? null : circuitFunctions(circuit);
    let problem = null;
    try { shownList = written ?? (found.functions ? shareVariables(found.functions) : null); }
    catch (e) { shownList = null; problem = e.message; }
    if (shownList) {
      const names = shownList.map(nameOf), chosen = names.includes(output.value) ? output.value : names[0];
      output.replaceChildren(...names.map((n) => make("option", { value: n, textContent: n, selected: n === chosen })));
      pick.hidden = names.length < 2;
      for (const v of views) {
        const given = givenTo(v, shownList), key = keyOf(given);
        if (v.key === key) continue;
        v.key = key;
        try {
          const r = v.tool.load("function", functionText(given));
          if (!r.shown && v.id === "truth-table") problem = r.message;
          if (v === algebra) { cannot.hidden = r.shown; cannot.textContent = r.shown ? "" : r.message; }
        } catch (e) {
          if (v === algebra) { cannot.hidden = false; cannot.textContent = e.message; }
          else problem = e.message;
        }
      }
    }
    const m = written ? matchOf(circuit, written) : found.message ? { state: "unknown", text: found.message } : { state: "follows", text: FOLLOWS };
    state.textContent = problem ?? m.text;
    state.dataset.state = m.state;
    build.disabled = !shownList;
    follow.disabled = !written;
  }
  return { refresh, destroy() { for (const v of views) v.tool.destroy(); element.replaceChildren(); } };
}
