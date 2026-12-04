// The Boolean Solver, as a tool (W2, interface 1 in tools/shared/src/tool.js). Its own page is tools/logic/solver/;
// a composite mounts it through this file only. The exports below have no DOM; mount loads the page code on demand.
//
//   const tool = await mount(element, { params, initial, schemaUrl })
//
// Formats: load "function" (its expression, else its smallest sum of products; of an array, the first output).
// It saves nothing. With the feature "solver.input", typing expressions (one per line, or separated by `;`) is a change in format
// "function"; invalid text changes nothing.

import { cannotShow, emitter, requireFormat, shown } from "../../../shared/src/tool.js";
import { functionsOf, inputsOf } from "../../../shared/src/logic/functions.js";
import { expressionOfFunction } from "../../../shared/src/logic/handoff.js";
import { checkFunction } from "../../../shared/src/logic/model/logic/index.mjs";
import { CAP } from "./solver.js";

export const meta = {
  id: "solver",
  name: "Boolean Solver",
  interface: 1,
  reads: ["function"],
  writes: [],
  options: ["initial", "params", "schemaUrl", "features", "links"],   // no module draws a link, whatever links says
  cannotShow: ["too-many-inputs"],
};

/** Reading the format, with no DOM. `schema` is the function schema (parsed JSON). */
export const formats = {
  /** { state, result }: the line to work on (`name = expression`) and what load returns. Throws on unreadable text. */
  read(format, text, { schema } = {}) {
    requireFormat(meta, "load", format);
    const fn = functionsOf(text)[0];
    const n = inputsOf([fn]);
    if (n > CAP) return { result: cannotShow("too-many-inputs", `${n} inputs is too many: this tool takes at most ${CAP}.`, { inputs: n, most: CAP }) };
    if (!schema) throw new Error("The function schema did not load, so the file cannot be checked.");
    const problems = checkFunction(schema, fn);
    if (problems.length) throw new Error(problems[0]);
    const expression = expressionOfFunction(fn);
    if (!expression) throw new Error("This function has no expression or sum of products to work on.");
    return { state: { text: `${fn.output ?? fn.id} = ${expression}` }, result: shown() };
  },
  write(format) { requireFormat(meta, "save", format); },
};

export async function mount(element, options = {}) {
  const bus = emitter({ origin: meta.id });
  const { mount: mountApp } = await import("./app.js");
  const app = mountApp(element, { ...options, bus });
  await app.ready;
  const tool = {
    load(format, text) {
      const r = formats.read(format, text, { schema: app.schema() });
      if (r.state && options.features?.includes("solver.input")) {
        // The box holds every output, one per line, whatever was typed in it before.
        app.setExpression(functionsOf(text).map((fn) => `${fn.output ?? fn.id} = ${expressionOfFunction(fn) ?? ""}`).join("\n"));
      } else if (r.state) app.setExpression(r.state.text);
      return r.result;
    },
    save(format) { return formats.write(format); },
    /** The host's display names for variables ({ id: { text, tex } }): shown and copied in place of them. */
    names(map) { app.setNames(map); },
    on: bus.on,
    off: bus.off,
    command(name) { throw new Error(`the ${meta.name} has no command "${name}"`); },
    commands: () => [],
    panes: () => [],
    destroy() { app.destroy(); },
    /** The page's own API (draw, first, second, goal, current), for the page and tests. */
    app,
  };
  if (options.initial) tool.load(options.initial.format, options.initial.text);
  return tool;
}
