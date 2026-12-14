// The K-map, as a tool (W2, interface 1 in tools/shared/src/tool.js). Its own page is tools/logic/kmap/; a composite
// mounts it through this file only. The exports below have no DOM; mount loads the page code on demand.
//
//   const tool = await mount(element, { params, initial, schemaUrl })
//
// Formats: load and save "function" (one function/0.1 file, or an array of them, one per output). Events: change.
// A function with more inputs than a map takes is still held (the page says why there is no map) and can be saved.

import { cannotShow, changes, emitter, requireFormat, shown } from "../../../shared/src/tool.js";
import { CAP, fromFunctions, toFunctions } from "../../../shared/src/logic/table.js";
import { functionsOf, functionText, inputsOf } from "../../../shared/src/logic/functions.js";
import { MAX_VARS, mapOf } from "./kmap.js";
import { S, fill } from "./strings.js";

export const meta = {
  id: "kmap",
  name: S.name,
  interface: 1,
  reads: ["function"],
  writes: ["function"],
  options: ["initial", "params", "schemaUrl", "features", "links", "chrome", "embedded", "storage", "exportSlot"],   // no module draws a link, whatever links says
  cannotShow: ["too-many-inputs"],
};

/** Reading and writing the formats, with no DOM. `schema` is the function schema (parsed JSON). */
export const formats = {
  /** { state, result }: the table state to show (absent when it cannot be held) and what load returns. Throws on unreadable text. */
  read(format, text, { schema } = {}) {
    requireFormat(meta, "load", format);
    const list = functionsOf(text);
    const n = inputsOf(list);
    if (n > CAP) return { result: cannotShow("too-many-inputs", fill(S.tooMany, { n, max: CAP }), { inputs: n, most: MAX_VARS }) };
    if (!schema) throw new Error(S.noSchema);
    const r = fromFunctions(list, schema);
    if (r.error) throw new Error(r.error);
    if (n > MAX_VARS) return { state: r.state, result: cannotShow("too-many-inputs", mapOf(r.state, 0).error, { inputs: n, most: MAX_VARS }) };
    return { state: r.state, result: shown() };
  },
  write(format, state, { schema } = {}) {
    requireFormat(meta, "save", format);
    return functionText(toFunctions(state, schema));
  },
};

export async function mount(element, options = {}) {
  const bus = emitter({ origin: meta.id });
  const events = changes(bus, meta.id);
  const { mount: mountApp } = await import("./app.js");
  let app = null;
  const report = (state) => {
    if (!app || !state) return;
    events.report("function", JSON.stringify(state), () => formats.write("function", state, { schema: app.schema() }));
  };
  app = mountApp(element, { ...options, onState: report });
  await app.ready;
  report(app.state());   // what the page opened with is the starting point, not a change
  const tool = {
    load(format, text) {
      const r = formats.read(format, text, { schema: app.schema() });
      if (r.state) events.loading("function", () => app.setState(r.state));
      return r.result;
    },
    save(format) { return formats.write(format, app.state(), { schema: app.schema() }); },
    /** The host's display names for ids ({ id: { text, tex } }): shown and copied in place of them. Files keep the ids. */
    names(map) { events.loading("function", () => app.setNames(map)); },
    on: bus.on,
    off: bus.off,
    command(name) { throw new Error(`the ${meta.name} has no command "${name}"`); },
    commands: () => [],
    panes: () => [...element.querySelectorAll(".fe-pane")],
    destroy() { app.destroy(); },
    /** The page's own API (draw, state), for the page and tests. */
    app,
  };
  if (options.initial) tool.load(options.initial.format, options.initial.text);
  return tool;
}
