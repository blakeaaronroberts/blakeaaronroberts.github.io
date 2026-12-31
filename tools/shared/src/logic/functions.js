// W2: the `function` format as text, for the logic tools' load and save (tools/shared/src/tool.js). No DOM.
// One function/0.1 object, or a JSON array of them (one per output, sharing their inputs).

import { S, fill } from "./strings.js";
import { functionFile } from "./export.js";

/** The function objects in `text`. Throws, with the reason, when it is not JSON or not function objects. */
export function functionsOf(text) {
  let value;
  try { value = JSON.parse(String(text)); } catch (e) { throw new Error(fill(S.common.badJson, { message: e.message })); }
  const list = Array.isArray(value) ? value : [value];
  if (!list.length || list.some((fn) => !fn || typeof fn !== "object" || Array.isArray(fn))) throw new Error(S.common.notFunction);
  return list;
}

/** The text for a list of function objects: a function file for one, an array for several. */
export const functionText = (fns) => (fns.length === 1 ? functionFile(fns[0]) : JSON.stringify(fns, null, 2) + "\n");

/** The most inputs any of the functions has. */
export const inputsOf = (list) => Math.max(0, ...list.map((fn) => (Array.isArray(fn.variables) ? fn.variables.length : 0)));
