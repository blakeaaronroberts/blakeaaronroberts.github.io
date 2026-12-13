// INT4: "Open in Workbench" on every standalone tool page. The page hands its current state over through localStorage (one
// entry, read once and removed by the Workbench) and then goes to the Workbench. Nothing is added in an embed (?embed), and
// the Workbench's own embedded tools are mounted without it (the button is added by the page, not by the tool).
//
//   stash(storage, { format, text }, now)  store one hand-off ("circuit" or "function" text); false when storage refuses
//   take(storage, now)                     { format, text } once, then nothing; an entry older than MAX_AGE is dropped
//   workbenchUrl(page, view)               the Workbench address from a tool page, with ?handoff (and ?view when given)
//   addOpenInWorkbench(root, { get, view, ... })   add the button; false (and nothing added) in an embed

import { embedded, isEmbed, leaving } from "./embed.js";
import { buildCircuit } from "./logic/build.js";
import { functionsOf } from "./logic/functions.js";
import { fromExpression } from "./logic/model/logic/index.mjs";

export const KEY = "ts-handoff/v1";
export const MAX_AGE = 5 * 60 * 1000;
export const STRINGS = { open: "Open in Workbench" };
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

/**
 * Add the button to a tool page. `get()` returns { format, text } (or throws with the reason, which is shown); without `get`
 * the button is a plain link (the state is already shared through the site's storage, as the Timing Diagram's is).
 */
export function addOpenInWorkbench(root, { get, view, win = window, doc = document } = {}) {
  if (isEmbed(win.location.search)) return false;
  const go = (url) => win.location.assign(url.href);
  const note = doc.createElement("span");
  note.className = "ts-handoff-note"; note.setAttribute("role", "status");
  const button = doc.createElement("button");
  button.type = "button"; button.className = "fe-btn btn ts-handoff-btn"; button.textContent = STRINGS.open;
  button.addEventListener("click", () => {
    note.textContent = "";
    try {
      if (get) {
        const made = get();
        if (!stash(win.localStorage, made)) throw new Error("this browser would not keep the hand-off");
      }
      go(workbenchUrl(win.location.href, { view, handoff: !!get }));
    } catch (e) { note.textContent = e.message; }
  });
  const toolbar = root.querySelector(".fe-toolbar");
  const group = doc.createElement("div");
  group.className = toolbar ? "fe-group" : "ts-handoff";
  group.append(button, note);
  leaving(group);
  if (toolbar) toolbar.append(group); else root.prepend(group);
  return true;
}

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
