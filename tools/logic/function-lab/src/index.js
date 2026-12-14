// Function Lab, as a tool (W2, interface 1 in tools/shared/src/tool.js). One function, shown as a truth table, a Karnaugh
// map, a gate circuit and algebra steps (BUG5). Its own page is tools/logic/function-lab/; a composite mounts it through
// this file only. The exports below have no DOM; mount loads the page code on demand.
//
//   const tool = await mount(element, { params, initial, schemaUrl, views })
//   views   which of "truth-table", "kmap", "circuit", "steps" to offer (all by default)
// One view on its own, with no input of the lab's: mountView(name, element) from ./views.js.
//
// Formats: load "function" or "circuit" (its function); save "function". Events: change, with the function.

import { changes, emitter, requireFormat, shown } from "../../../shared/src/tool.js";
import { functionsOf } from "../../../shared/src/logic/functions.js";
import { formats as analyzer } from "../../analyze/src/index.js";
import { S } from "./strings.js";

export { mountView, VIEW_NAMES, FEATURES } from "./views.js";

export const meta = {
  id: "function-lab",
  name: S.name,
  interface: 1,
  reads: ["function", "circuit"],
  writes: ["function"],
  options: ["initial", "params", "schemaUrl", "features", "links", "chrome", "embedded", "storage", "views"],
  cannotShow: ["sequential", "not-combinational", "too-many-inputs"],
};

/** The function file of a circuit file, or what stops it: { text } or { result }. */
export function functionOfCircuit(text) {
  const { state, result } = analyzer.read("circuit", text);
  return result.shown ? { text: analyzer.write("function", state) } : { result };
}

export async function mount(element, options = {}) {
  const bus = emitter({ origin: meta.id });
  const events = changes(bus, meta.id);
  const { mount: mountApp } = await import("./app.js");
  const fromCircuit = (text) => { const r = functionOfCircuit(text); if (!r.text) throw new Error(r.result.message); return r.text; };
  let app = null;
  app = mountApp(element, { ...options, fromCircuit, onState: (text) => { if (app) events.report("function", text, text); } });
  await app.ready;
  events.report("function", app.state() ?? "", app.state());   // what the page opened with is the starting point
  const tool = {
    load(format, text) {
      requireFormat(meta, "load", format);
      let fn = text, result = shown();
      if (format === "circuit") {
        const r = functionOfCircuit(text);
        if (!r.text) return r.result;
        fn = r.text;
      } else functionsOf(text);
      events.loading(format, () => app.setFunction(fn));
      return result;
    },
    save(format) {
      requireFormat(meta, "save", format);
      return app.state();
    },
    on: bus.on,
    off: bus.off,
    command(name) { throw new Error(`the ${meta.name} has no command "${name}"`); },
    commands: () => [],
    panes: () => [...element.querySelectorAll(".fe-pane")],
    destroy() { app.destroy(); },
    /** The page's own API (input, show, view, settled), for the page and tests. */
    app,
  };
  if (options.initial) tool.load(options.initial.format, options.initial.text);
  return tool;
}
