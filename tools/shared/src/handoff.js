// INT4: No "Open in Workbench" button (BUG28b); the hand-off helpers remain for every standalone tool page. The page hands its current state over through localStorage (one
// entry, read once and removed by the Workbench) and then goes to the Workbench. Nothing is added in an embed (?embed), and
// the Workbench's own embedded tools are mounted without it (the button is added by the page, not by the tool).
//
//   stash(storage, { format, text }, now)  store one hand-off ("circuit" or "function" text); false when storage refuses
//   take(storage, now)                     { format, text } once, then nothing; an entry older than MAX_AGE is dropped
//   workbenchUrl(page, view)               the Workbench address from a tool page, with ?handoff (and ?view when given)
//   addOpenInWorkbench(root, { get, view, ... })   add the button; false (and nothing added) in an embed

import { embedded } from "./embed.js";
import { buildCircuit } from "./logic/build.js";
import { functionsOf } from "./logic/functions.js";
import { fromExpression } from "./logic/model/logic/index.mjs";

export const KEY = "ts-handoff/v1";
export const MAX_AGE = 5 * 60 * 1000;
const FORMATS = ["circuit", "function"];

export function stash(storage, { format, text }, now = Date.now()) {
  if (embedded()) return false;   // SHELL2.6: an embed hands nothing over and takes nothing
  if (!FORMATS.includes(format) || typeof text !== "string" || !text) return false;
  try { storage.setItem(KEY, JSON.stringify({ format, text, at: now })); return true; } catch { return false; }
}

export function take(storage, now = Date.now()) {
  if (embedded()) return null;
  let raw = null;
  try { raw = storage.getItem(KEY); storage.removeItem(KEY); } catch { return null; }
  try {
    const v = JSON.parse(raw);
    return v && FORMATS.includes(v.format) && typeof v.text === "string" && now - v.at <= MAX_AGE && now >= v.at ? { format: v.format, text: v.text } : null;
  } catch { return null; }
}

/** `page` is the tool page's address; the Workbench is at /tools/workbench/ on the same site. `handoff`: false for a plain link. */
export function workbenchUrl(page, { view, handoff = true } = {}) {
  const here = new URL(page), at = here.pathname.indexOf("/tools/");
  const url = new URL(`${here.pathname.slice(0, at < 0 ? 0 : at)}/tools/workbench/`, here.origin);
  if (handoff) url.searchParams.set("handoff", "1");
  if (view) url.searchParams.set("view", view);
  return url;
}

/** BUG28b: no button. The suite routes automatically; kept as a no-op so pages that still call it do not break. Always false. */
export function addOpenInWorkbench() { return false; }

/**
 * The Workbench's side: the circuit text to load for a hand-off, { text } or { error }. A circuit loads as it is. A function is
 * built into a circuit (as the Function section's Build does) and keeps its table as the written function.
 */
export function circuitOf({ format, text }) {
  if (format === "circuit") return { text };
  try {
    const list = functionsOf(text);
    const built = buildCircuit(list);
    return { text: JSON.stringify({ ...built, groups: { ...built.groups, function: list } }) };
  } catch (e) { return { error: `Could not build a circuit from the function: ${e.message}` }; }
}

/** A solver line, `name = expression` or just an expression, as a function file hand-off. Throws with the reason. */
export function functionOfLine(line) {
  const [, name, rest] = /^\s*(?:([A-Za-z]\w*)\s*=(?!=))?(.*)$/s.exec(String(line));
  if (!rest.trim()) throw new Error("There is no expression to hand over.");
  return { format: "function", text: JSON.stringify(fromExpression(rest.trim(), { id: name ?? "F" })) };
}
