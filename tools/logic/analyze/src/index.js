// The Circuit Analyzer, as a tool (W2, interface 1 in tools/shared/src/tool.js). Its own page is tools/logic/analyze/;
// a composite mounts it through this file only. The exports below have no DOM; mount loads the page code on demand.
//
//   const tool = await mount(element, { params, initial, examples })
//
// Formats: load "circuit"; save "function" (the circuit's function: one function/0.1 file, or an array, one per output) and
// "fsm" (the state machine of a sequential circuit). Option machineOnly (WB1.4): show state machines only; any other circuit
// is refused with the code not-a-state-machine.
// Events: change, with the function, after every analysis that gives one, including the analysis of a loaded circuit
// (a derived format, so not an echo of the load).

import { cannotShow, changes, emitter, requireFormat, shown } from "../../../shared/src/tool.js";
import { functionText } from "../../../shared/src/logic/functions.js";
import { fsmText } from "../../../shared/src/logic/machine.js";
import { analyzeText, detect, machineOnlyMessage, sequentialMessage } from "./analyze.js";

export const meta = {
  id: "analyze",
  name: "Circuit Analyzer",
  interface: 1,
  reads: ["circuit"],
  writes: ["function", "fsm"],
  options: ["initial", "params", "examples", "features", "links", "machineOnly", "chrome", "embedded", "storage"],   // it draws no link, whatever links says
  cannotShow: ["sequential", "not-combinational", "not-a-state-machine", "too-many-inputs"],
};

/** What load returns for an analysis (from analyzeText). Throws when the text could not be read as a circuit. */
export function resultOf(r, { machineOnly = false, mode = null } = {}) {
  if (r.empty) throw new Error("There is no circuit.");
  if (r.error) throw new Error(r.error);
  // WB1.4: the Workbench's State machine tab shows state machines only; anything else is refused with the reason.
  if (machineOnly) {
    return r.verdict.stateMachine ? shown()
      : cannotShow("not-a-state-machine", machineOnlyMessage(r, mode), { sequential: !!r.verdict.sequential, reasons: r.verdict.reasons.filter((x) => x.kind === "sequential") });
  }
  const reasons = r.verdict.reasons, tooMany = reasons.filter((x) => x.kind === "too_many_inputs"), other = reasons.filter((x) => x.kind !== "too_many_inputs");
  const stores = sequentialMessage(r, mode);
  if (stores) return cannotShow("sequential", stores, { machine: !!r.verdict.stateMachine, reasons: other.filter((x) => x.kind === "sequential"), elements: other.flatMap((x) => (x.kind === "sequential" && x.element ? [x.element] : [])) });
  if (!r.verdict.combinational && other.length) {
    return cannotShow("not-combinational", (mode ? `${other[0].message}.` : `Not combinational: ${other[0].message}.`),
      { reasons: other, nets: [...new Set(other.flatMap((x) => x.nets ?? []))], undecided: r.verdict.undecided });
  }
  if (tooMany.length) return cannotShow("too-many-inputs", `Too many inputs: ${tooMany[0].message}.`, { reasons: tooMany });
  return shown();
}

/** Whether an analysis gives the circuit's function: it can be shown (the model also tables some circuits that are not combinational). */
const gives = (r) => !!r && !r.empty && !r.error && r.functions?.length > 0 && resultOf(r).shown;

/** A cheap key for the function an analysis gives (names, inputs and tables), so an unchanged function is not a change. */
const keyOf = (r) => r.functions.map((f) => `${f.output ?? f.id}(${f.variables.join(",")})=${f.table}`).join(";");

/** Reading and writing the formats, with no DOM. */
export const formats = {
  /** { state, result }: the analysis and what load returns. Throws on text that is not a circuit. */
  read(format, text, opts = {}) {
    requireFormat(meta, "load", format);
    if (detect(String(text)) !== "circuit") throw new Error("This is not a circuit file.");
    const state = analyzeText(String(text));
    return { state, result: resultOf(state, { machineOnly: !!opts.machineOnly, mode: opts.mode ?? null }) };
  },
  /** The state machine of a sequential circuit as an fsm/0.1 file (text). Throws when there is none. */
  fsm(state) {
    if (!state?.machine?.verdict.stateMachine) throw new Error("There is no state machine: the circuit is not analyzed, or it is not a state machine.");
    return fsmText(state.machine);
  },
  write(format, state) {
    requireFormat(meta, "save", format);
    if (format === "fsm") return formats.fsm(state);
    if (!gives(state)) throw new Error("There is no function: the circuit is not analyzed, or it is not combinational.");
    return functionText(state.functions);
  },
};

/** The mode may be a name or a function returning it (the Workbench's mode changes without a remount). */
const modeNow = (m) => { const v = typeof m === "function" ? m() : m; return v === "combinational" || v === "sequential" ? v : null; };

export async function mount(element, options = {}) {
  const bus = emitter({ origin: meta.id });
  const events = changes(bus, meta.id);
  const { mount: mountApp } = await import("./app.js");
  const machineOnly = !!options.machineOnly;
  const report = (r) => {
    if (machineOnly) { if (r?.machine?.verdict.stateMachine) events.report("fsm", fsmText(r.machine), () => formats.fsm(r)); }
    else if (gives(r)) events.report("function", keyOf(r), () => formats.write("function", r));
  };
  const app = mountApp(element, { ...options, onResult: report });
  const tool = {
    load(format, text) {
      requireFormat(meta, "load", format);
      if (detect(String(text)) !== "circuit") throw new Error("This is not a circuit file.");
      return resultOf(app.load(String(text)), { machineOnly, mode: modeNow(options.mode) });
    },
    save(format) { return formats.write(format, app.result()); },
    on: bus.on,
    off: bus.off,
    command(name) { throw new Error(`the ${meta.name} has no command "${name}"`); },
    commands: () => [],
    panes: () => [...element.querySelectorAll(".fe-pane")],
    destroy() { app.destroy(); },
    /** The page's own API (set, run, editor), for the page and tests. */
    app,
  };
  if (options.initial) tool.load(options.initial.format, options.initial.text);
  return tool;
}
