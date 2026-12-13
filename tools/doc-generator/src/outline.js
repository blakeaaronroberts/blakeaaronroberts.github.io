// Outlines: data in, flat section list out. No DOM. The engine takes any outline object; presets are only data files.
//
//   Outline: { format: "doc-outline/1", id, name, front: [{ key, label, hint }], sections: [Node] }
//   Node:    { id, title, hint?, kind?: "text" | "references" | "toc", body?: false (a heading only), autofill?: name,
//              starter?: Markdown inserted on request, repeat?: { id, label }, children?: [Node] }
//   A node with `repeat` is written once per instance of that repeat in the document (`Block 1`, `Block 2`...): its title may use
//   {n} {name} {owner}, and its section ids become `<id>@<instance key>`.
import { ADAPTERS } from "./autofill.js";
import systemDoc from "./presets/system-doc.js";
import blockDoc from "./presets/block-doc.js";
import jd1 from "./presets/jd1.js";

export const OUTLINE_FORMAT = "doc-outline/1";
export const KINDS = Object.freeze(["text", "references", "toc"]);
export const PRESETS = Object.freeze([systemDoc, blockDoc, jd1]);
export const presetById = (id) => PRESETS.find((p) => p.id === id) ?? null;
export const MAX_DEPTH = 5;
const ID = /^[A-Za-z0-9_-]+$/;
const BAD_ID = new Set(["__proto__", "constructor", "prototype"]);

/** Problems with an outline (a list of messages; empty means usable). Never throws. */
export function outlineProblems(o) {
  const out = [];
  if (!o || typeof o !== "object" || Array.isArray(o)) return ["The outline is not an object."];
  if (o.format !== OUTLINE_FORMAT) out.push(`The outline format must be "${OUTLINE_FORMAT}".`);
  if (typeof o.id !== "string" || !ID.test(o.id)) out.push("The outline needs an id (letters, digits, - and _).");
  if (typeof o.name !== "string" || !o.name.trim()) out.push("The outline needs a name.");
  if (o.front !== undefined) {
    if (!Array.isArray(o.front)) out.push("front must be a list.");
    else for (const f of o.front) if (!f || typeof f.key !== "string" || !ID.test(f.key) || BAD_ID.has(f.key) || typeof f.label !== "string") out.push("A front field needs a key and a label.");
  }
  if (!Array.isArray(o.sections) || !o.sections.length) return [...out, "The outline needs a list of sections."];
  if (o.nextId !== undefined && !(Number.isInteger(o.nextId) && o.nextId >= 0)) out.push("nextId must be a whole number.");
  const ids = new Set(), repeats = new Set();
  let refs = 0;
  const walk = (nodes, path, depth) => {
    if (depth > MAX_DEPTH) { out.push(`Sections nest at most ${MAX_DEPTH} levels deep.`); return; }
    for (const n of nodes) {
      if (!n || typeof n !== "object") { out.push(`${path}: a section is not an object.`); continue; }
      if (typeof n.id !== "string" || !ID.test(n.id)) { out.push(`${path}: a section id is missing or has odd characters.`); continue; }
      if (BAD_ID.has(n.id)) { out.push(`${path}: the section id ${n.id} is not allowed.`); continue; }
      if (typeof n.title !== "string" || !n.title.trim()) out.push(`Section ${n.id} needs a title.`);
      if (n.kind !== undefined && !KINDS.includes(n.kind)) out.push(`Section ${n.id}: unknown kind "${n.kind}".`);
      if (n.kind === "references" && ++refs === 2) out.push("An outline can have only one References section.");
      if (n.autofill !== undefined && !ADAPTERS.includes(n.autofill)) out.push(`Section ${n.id}: unknown autofill "${n.autofill}".`);
      if (n.hint !== undefined && typeof n.hint !== "string") out.push(`Section ${n.id}: hint must be text.`);
      if (n.repeat !== undefined) {
        if (!n.repeat || typeof n.repeat.id !== "string" || !ID.test(n.repeat.id) || BAD_ID.has(n.repeat.id)) out.push(`Section ${n.id}: repeat needs an id.`);
        else if (repeats.has(n.repeat.id)) out.push(`Repeat "${n.repeat.id}" is used twice.`);
        else repeats.add(n.repeat.id);
      }
      const key = `${path}/${n.id}`;
      if (ids.has(key)) out.push(`Section id ${n.id} is used twice in the same place.`);
      ids.add(key);
      if (n.children !== undefined) { if (!Array.isArray(n.children)) out.push(`Section ${n.id}: children must be a list.`); else walk(n.children, key, depth + 1); }
      else if (n.body === false) out.push(`Section ${n.id} has no body and no children.`);
    }
  };
  walk(o.sections, "", 1);
  return out;
}

/** Parse outline text (JSON): `{ outline, problems }`. */
export function parseOutline(text) {
  let o;
  try { o = JSON.parse(text); } catch (e) { return { outline: null, problems: [`The outline is not readable JSON: ${e.message}`] }; }
  const problems = outlineProblems(o);
  return { outline: problems.length ? null : o, problems };
}

const fill = (t, vars) => String(t).replace(/\{(n|name|owner)\}/g, (_, k) => (vars?.[k] ? String(vars[k]) : k === "n" ? "?" : `[${k}]`));

/**
 * The outline as a flat list, in document order, with repeats expanded for `repeats` ({ <repeat id>: [{ key, name, owner }] }).
 * Item: { id, nodeId, title, depth, hint, kind, hasBody, autofill, starter, instance: { key, name, owner, n } | null, repeatId }.
 */
export function expand(outline, repeats = {}) {
  const out = [];
  const walk = (nodes, depth, inst, parentId) => {
    for (const n of nodes) {
      const run = (instance) => {
        const iv = instance ?? inst;
        const id = (iv ? `${n.id}@${iv.key}` : n.id);
        const full = `${parentId ? parentId + "/" : ""}${id}`;
        const kind = n.kind ?? "text";
        out.push({ id: full, nodeId: n.id, title: fill(n.title, iv), depth, hint: n.hint ?? "", kind, hasBody: n.body !== false && kind !== "toc", autofill: n.autofill ?? null, starter: n.starter ?? "", instance: iv ?? null, repeatId: n.repeat?.id ?? null });
        if (n.children) walk(n.children, depth + 1, iv, full);
      };
      if (n.repeat) (repeats[n.repeat.id] ?? []).forEach((r, k) => run({ key: r.key, name: r.name ?? "", owner: r.owner ?? "", n: k + 1 }));
      else run(null);
    }
  };
  walk(outline.sections, 1, null, "");
  return out;
}
