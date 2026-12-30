// Outline edits: pure functions, no DOM. Each takes an outline and returns a result and never changes its input:
//   { outline, id?, error: null }   the edited copy (checked with outlineProblems), `id` is the new section's id
//   { outline: null, error }        refused, with a plain message
// Section ids are never made from titles and never reused, so renaming or moving a section keeps its text attached.
import { S, fill } from "./strings.js";
import { ADAPTERS } from "./autofill.js";
import { KINDS, MAX_DEPTH, outlineProblems, presetById } from "./outline.js";

const clone = (o) => JSON.parse(JSON.stringify(o));
const refuse = (error) => ({ outline: null, error });

/**
 * The list holding a node: { list, index, parent, depth } or null. `parent` is null at top level.
 * `id` is a section id (the first match) or a path "parent/child", for outlines that use an id in two places.
 * Every function below that takes an id takes either.
 */
export function locate(o, id) {
  if (String(id).includes("/")) {
    let list = o.sections, parent = null, at = null, depth = 0;
    for (const part of String(id).split("/")) {
      const index = (list ?? []).findIndex((n) => n.id === part);
      if (index < 0) return null;
      at = { list, index, parent, depth: ++depth };
      parent = list[index]; list = parent.children;
    }
    return at;
  }
  const walk = (list, parent, depth) => {
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === id) return { list, index: i, parent, depth };
      const r = list[i].children && walk(list[i].children, list[i], depth + 1);
      if (r) return r;
    }
    return null;
  };
  return walk(o.sections, null, 1);
}
const everyId = (o) => { const ids = new Set(); const w = (l) => l.forEach((n) => { ids.add(n.id); n.children && w(n.children); }); w(o.sections); return ids; };

/** The next unused section id (`s<number>`); also what addSection will use. */
export function nextId(o) {
  const used = everyId(o);
  let n = Math.max(Number.isInteger(o.nextId) ? o.nextId : 0, 0);
  for (const id of used) { const m = /^s(\d+)$/.exec(id); if (m) n = Math.max(n, Number(m[1])); }
  return `s${n + 1}`;
}

const done = (o, extra = {}) => {
  const p = outlineProblems(o);
  return p.length ? refuse(p[0]) : { outline: o, error: null, ...extra };
};
/** Edit a copy of the node `id` with `fn(node)`; `fn` may return a message to refuse. */
function editNode(o, id, fn) {
  const c = clone(o), at = locate(c, id);
  if (!at) return refuse(fill(S.problem.noSection, { id }));
  const bad = fn(at.list[at.index], at);
  return bad ? refuse(bad) : done(c);
}
const clean = (n, key, value) => { if (value === undefined || value === "" || value === null) delete n[key]; else n[key] = value; };
const insert = (c, parentId, index, node) => {
  let list = c.sections;
  if (parentId !== null && parentId !== undefined) {
    const p = locate(c, parentId);
    if (!p) return fill(S.problem.noSection, { id: parentId });
    const n = p.list[p.index];
    if (p.depth + 1 > MAX_DEPTH) return fill(S.problem.tooDeep, { max: MAX_DEPTH });
    n.children ??= [];
    list = n.children;
  }
  list.splice(Math.max(0, Math.min(index ?? list.length, list.length)), 0, node);
  return null;
};

/** A new empty section under `parentId` (null: top level) at `index` (default: last). Result has `id`. */
export function addSection(o, parentId = null, index, title = S.newSection) {
  const c = clone(o), id = nextId(c);
  const bad = insert(c, parentId, index, { id, title });
  if (bad) return refuse(bad);
  c.nextId = Number(id.slice(1));
  return done(c, { id });
}
export const renameSection = (o, id, title) => editNode(o, id, (n) => (String(title ?? "").trim() ? void (n.title = String(title)) : S.problem.titleNeeded));
export const setHint = (o, id, hint) => editNode(o, id, (n) => void clean(n, "hint", hint === undefined ? undefined : String(hint)));
/** "text" (the default, not stored), "references" or "toc". */
export const setKind = (o, id, kind) => editNode(o, id, (n) => (kind === "text" || kind === undefined ? void delete n.kind : KINDS.includes(kind) ? void (n.kind = kind) : fill(S.problem.unknownKind, { kind })));
/** An adapter name from autofill.js, or nothing to clear. */
export const setAutofill = (o, id, name) => editNode(o, id, (n) => (!name ? void delete n.autofill : ADAPTERS.includes(name) ? void (n.autofill = name) : fill(S.problem.unknownAutofill, { name })));
/** `repeat`: { id, label } or null to clear. */
export const setRepeat = (o, id, repeat) => editNode(o, id, (n) => (repeat ? void (n.repeat = { id: repeat.id, label: repeat.label ?? "" }) : void delete n.repeat));
/** `body` false: a heading only. */
export const setBody = (o, id, body) => editNode(o, id, (n) => void (body === false ? (n.body = false) : delete n.body));
/** The Markdown a new section starts with; undefined clears it. */
export const setStarter = (o, id, text) => editNode(o, id, (n) => void clean(n, "starter", text === undefined ? undefined : String(text)));

/** Remove a section and everything under it. A parent left with no children and no body is refused (give it a body first). */
export function removeSection(o, id) {
  const c = clone(o), at = locate(c, id);
  if (!at) return refuse(fill(S.problem.noSection, { id }));
  if (c.sections.length === 1 && !at.parent) return refuse(S.problem.lastSection);
  at.list.splice(at.index, 1);
  if (at.parent && !at.list.length) delete at.parent.children;
  return done(c);
}

/** Move a section (with its children) to `newParentId` (null: top level) at `index` (default: last). Reorders, nests and un-nests. */
export function moveSection(o, id, newParentId = null, index) {
  const c = clone(o), at = locate(c, id);
  if (!at) return refuse(fill(S.problem.noSection, { id }));
  const node = at.list[at.index];
  const target = newParentId === null ? null : locate(c, newParentId);
  if (target) { const n = target.list[target.index]; if (n === node || (node.children && locate({ sections: node.children }, n.id)?.list.includes(n))) return refuse(S.problem.intoItself); }
  at.list.splice(at.index, 1);
  if (at.parent && !at.list.length) delete at.parent.children;
  // Moving within the same list: the index was given in the list without the node.
  const bad = insert(c, newParentId, index, node);
  if (bad) return refuse(bad);
  return done(c);
}

/** Replace the front matter fields: [{ key, label, hint? }]. */
export const setFrontFields = (o, front) => { const c = clone(o); c.front = clone(front); return done(c); };
export const setName = (o, name) => (String(name ?? "").trim() ? done({ ...clone(o), name: String(name) }) : refuse(S.problem.needsName));

const BLOCK_ADAPTERS = ["block-diagram", "block-interfaces"];
/** True when section `id` autofills from one block but nothing says which: not under a repeat, and no `block` front field. */
export function needsBlock(o, id) {
  const at = locate(o, id), node = at?.list[at.index];
  if (!node || !BLOCK_ADAPTERS.includes(node.autofill) || (o.front ?? []).some((f) => f.key === "block")) return false;
  const repeated = (list, inside) => list.some((n) => (n === node ? inside || !!n.repeat : repeated(n.children ?? [], inside || !!n.repeat)));
  return !repeated(o.sections, false);
}

/** A copy of the preset the outline came from (`origin.preset`, else the default). Null when that preset is not known. */
export function reset(o) {
  const p = presetById(o?.origin?.preset ?? "system-doc");
  return p ? clone(p) : null;
}
