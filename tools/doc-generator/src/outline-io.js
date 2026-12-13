// Outline files (DG2.5). Pure, no DOM. A shared file is untrusted: size cap, JSON only, checked with outlineProblems, and copied
// field by field so nothing unknown (or `__proto__`) comes along.
//   one outline: a doc-outline/1 object        all of them: a JSON array of those objects
import { outlineProblems } from "./outline.js";

export const MAX_OUTLINE = 1024 * 1024;       // one outline
export const MAX_FILE = 4 * MAX_OUTLINE;      // a file of many

const str = (v) => typeof v === "string";
const pick = (from, keys, test) => Object.fromEntries(keys.filter((k) => Object.hasOwn(from, k) && test(from[k])).map((k) => [k, from[k]]));

function node(n) {
  const out = {};
  for (const k of Object.keys(n)) {
    if (["id", "title", "hint", "kind", "autofill", "starter"].includes(k) && str(n[k])) out[k] = n[k];
    else if (k === "body" && n[k] === false) out[k] = false;
    else if (k === "repeat" && n[k]) out[k] = pick(n[k], ["id", "label"], str);
    else if (k === "children" && n[k]) out[k] = n[k].map(node);
  }
  return out;
}

/** A copy holding only the known fields, in the order they were written. `o` must already pass outlineProblems. */
export function cleanOutline(o) {
  const out = {};
  for (const k of Object.keys(o)) {
    if (["format", "id", "name"].includes(k)) out[k] = o[k];
    else if ((k === "version" || k === "nextId") && Number.isInteger(o[k]) && o[k] >= 0) out[k] = o[k];
    else if (k === "origin" && o[k] && str(o[k].preset)) out[k] = pick(o[k], ["preset", "presetVersion"], (v) => str(v) || Number.isInteger(v));
    else if (k === "front" && Array.isArray(o[k])) out[k] = o[k].map((f) => pick(f, ["key", "label", "hint"], str));
    else if (k === "sections") out[k] = o[k].map(node);
  }
  return out;
}

export const serializeOutline = (o) => JSON.stringify(o, null, 2) + "\n";
export const serializeOutlines = (list) => JSON.stringify(list, null, 2) + "\n";

/** `{ outlines, problems }`: every usable outline in the file, and a plain message for each that is not. */
export function parseOutlineFile(text) {
  const refuse = (m) => ({ outlines: [], problems: [m] });
  if (String(text).length > MAX_FILE) return refuse("The file is too large for an outline.");
  let o;
  try { o = JSON.parse(text); } catch { return refuse("The outline is not readable JSON."); }
  const outlines = [], problems = [];
  for (const item of Array.isArray(o) ? o : [o]) {
    let p;
    try { p = JSON.stringify(item).length > MAX_OUTLINE ? ["The file is too large for an outline."] : outlineProblems(item); }
    catch { p = ["The outline is not usable."]; }
    if (p.length) problems.push(p[0]); else outlines.push(cleanOutline(item));
  }
  return outlines.length || problems.length ? { outlines, problems } : refuse("The file holds no outline.");
}

/** What changes from outline `a` to `b`, by section place (ids): { added: [title], removed: [title], renamed: [[old, new]] }. */
export function diffOutlines(a, b) {
  const all = (o) => {
    const out = new Map();
    const walk = (list, at) => list.forEach((n) => { out.set(`${at}${n.id}`, n.title); walk(n.children ?? [], `${at}${n.id}/`); });
    walk(o.sections, "");
    return out;
  };
  const was = all(a), now = all(b);
  return {
    added: [...now].filter(([k]) => !was.has(k)).map(([, t]) => t),
    removed: [...was].filter(([k]) => !now.has(k)).map(([, t]) => t),
    renamed: [...was].filter(([k, t]) => now.has(k) && now.get(k) !== t).map(([k, t]) => [t, now.get(k)]),
  };
}
