// Hierarchy (F22.2): a block whose params.module names an entry of `modules` (circuit/0.4) is an instance of that
// module. The editor opens an instance by making the module's body the document it edits, and folds the body back into
// `modules` on the way out. No DOM.
//
// - openModule(parent, name): the module's body as an editor document. It carries the parent's `modules` (so the
//   instances inside it can be opened in turn and the simulator can flatten them) and the parent's style.
// - closeModule(parent, child, name, pack): the parent with the edited body written to modules[name]. Then every
//   instance anywhere in the file gets pins that match its module's ports again (syncInstances).
// - Editor data made inside a module (frames, net labels, port taps) has no place in a module entry, so it is kept in
//   the editor's own data as groups.module_data[name]: annotations["schematic-editor"] in the file.
// - canPlace(modules, name, inside): a module may never contain itself, directly or through others.

import * as D from "./doc.js";
import { BLOCK, BLOCK_SIDES, canonicalParams } from "./block.js";

const BODY = ["title", "elements", "ports", "nets", "wires", "junctions", "groups", "labels"];
const pinName = (p) => (typeof p === "string" ? p : p.name);
const isEmpty = (o) => !o || !Object.keys(o).length;

/** The module a block is an instance of, or null. */
export const instanceOf = (el) => (el?.type === BLOCK && typeof el.params?.module === "string" ? el.params.module : null);

/** A module name as block text: $\texttt{half\_adder}$, the way the SystemVerilog importer writes it. */
export const moduleTex = (name) => `$\\texttt{${name.replaceAll("_", "\\_")}}$`;

/** Every module `name` uses, directly or through others. */
export function usesOf(modules, name, seen = new Set()) {
  for (const el of modules?.[name]?.elements ?? []) {
    const m = instanceOf(el);
    if (m && !seen.has(m)) { seen.add(m); usesOf(modules, m, seen); }
  }
  return seen;
}

/** Whether an instance of module `name` may be placed in module `inside` (null: the top level). */
export function canPlace(modules, name, inside) {
  if (!modules?.[name]) return false;
  return inside === null || (name !== inside && !usesOf(modules, name).has(inside));
}

/** A new instance's block params: the module's inputs on the left and outputs on the right, in port order. */
export function instanceParams(name, body) {
  const ports = body?.ports ?? [];
  const pins = { left: ports.filter((p) => p.dir === "in").map((p) => p.id), right: ports.filter((p) => p.dir === "out").map((p) => p.id) };
  return canonicalParams({ shape: "rect", w: 4, h: 2, label: moduleTex(name), module: name, pins });
}

/** A module's body as an editor document named after it (throws, readably, if the body is not a sub-circuit). */
export function bodyDoc(name, body, modules) {
  const raw = { schema: D.SCHEMA_04, id: name, grid_cm: 0.25, elements: [] };
  for (const k of BODY) if (body[k] !== undefined) raw[k] = body[k];
  if (!isEmpty(modules)) raw.modules = modules;
  return D.parse(JSON.stringify(raw)).doc;
}

/**
 * The derived nets with the names the module had before (the SystemVerilog signal names, such as c0), where a net
 * still holds a member of a net of that name. A port's net keeps the port's name; new nets keep the names given.
 */
export function keepNetNames(nets, before) {
  if (isEmpty(before)) return nets;
  const owner = new Map(Object.entries(before).flatMap(([name, refs]) => refs.map((r) => [r, name])));
  const taken = new Set(Object.keys(nets).filter((n) => !/^n\d+$/.test(n) || n in before));
  const rename = new Map();
  for (const [name, refs] of Object.entries(nets)) {
    if (taken.has(name)) continue;
    const old = refs.map((r) => owner.get(r)).find((n) => n !== undefined && !taken.has(n) && !(n in nets && n !== name));
    if (old !== undefined) { rename.set(name, old); taken.add(old); }
  }
  return Object.fromEntries(Object.entries(nets).map(([name, refs]) => [rename.get(name) ?? name, refs]));
}

/** The module entry an editor document saves as: its body fields, nets derived from the drawing (port taps count). */
export function bodyOf(doc, pack, beforeNets = {}) {
  const raw = JSON.parse(D.serialize({ ...doc, modules: undefined }, pack));   // its annotations are not a body field
  const body = {};
  for (const k of BODY) if (raw[k] !== undefined) body[k] = raw[k];
  body.nets = keepNetNames(body.nets ?? {}, beforeNets);
  return body;
}

/** Open module `name` of `parent`: the document to edit. */
export function openModule(parent, name) {
  const body = parent.modules?.[name];
  if (!body) throw new Error(`there is no module ${name} in this file`);
  const doc = bodyDoc(name, body, parent.modules);
  const all = parent.groups?.module_data;
  const groups = { ...(all?.[name] ?? {}), ...(isEmpty(all) ? {} : { module_data: all }) };
  if (!isEmpty(groups)) doc.groups = structuredClone(groups); else delete doc.groups;
  if (parent.style) doc.style = structuredClone(parent.style);
  return doc;
}

/**
 * Fold the edited `child` (module `name`) back into `parent`. Returns {doc, synced}: synced lists the instances whose
 * pins changed to follow their module's ports, as {module, id, inside, added, removed} (inside is null at this level).
 */
export function closeModule(parent, child, name, pack) {
  const next = D.clone(parent);
  next.modules = { ...structuredClone(child.modules ?? parent.modules ?? {}), [name]: bodyOf(child, pack, parent.modules?.[name]?.nets) };
  const { module_data: data = {}, ...own } = child.groups ?? {};
  const all = { ...structuredClone(data) };
  if (isEmpty(own)) delete all[name]; else all[name] = structuredClone(own);
  const groups = { ...(next.groups ?? {}) };
  if (isEmpty(all)) delete groups.module_data; else groups.module_data = all;
  if (isEmpty(groups)) delete next.groups; else next.groups = groups;
  if (child.style) next.style = structuredClone(child.style); else delete next.style;
  return syncInstances(next, pack);
}

/** The pins an instance should have: the ones it keeps where they are, new inputs left, new outputs right. */
function wantedPins(params, body) {
  const ports = body.ports ?? [];
  const ids = new Set(ports.map((p) => p.id));
  const pins = {}, have = new Set(), removed = [];
  for (const side of BLOCK_SIDES) {
    const list = (params.pins?.[side] ?? []).filter((p) => { const keep = ids.has(pinName(p)); if (keep) have.add(pinName(p)); else removed.push(pinName(p)); return keep; });
    if (list.length) pins[side] = list;
  }
  const added = ports.filter((p) => !have.has(p.id));
  for (const p of added) (pins[p.dir === "in" ? "left" : "right"] ??= []).push(p.id);
  return { pins, added: added.map((p) => p.id), removed };
}

/** Give block `id` these pins. A wire on a pin that is gone keeps a free end where the pin was. */
function setPins(doc, pack, id, pins) {
  const before = doc;
  doc = D.clone(doc);
  const el = doc.elements.find((e) => e.id === id);
  el.params = canonicalParams({ ...el.params, pins });
  const keep = new Set(Object.values(el.params.pins ?? {}).flat().map(pinName));
  for (const w of doc.wires) {
    for (const side of ["from", "to"]) {
      const end = w[side];
      if (D.isPoint(end) || !end.startsWith(`${id}.`) || keep.has(end.slice(id.length + 1))) continue;
      w[side] = [...D.endpoint(before, pack, end).at];
    }
  }
  return D.normalize(doc, pack);
}

/** One document's instances brought into line with `modules`. */
function syncDoc(doc, modules, pack, inside, synced) {
  for (const el of doc.elements) {
    const name = instanceOf(el), body = name && modules[name];
    if (!body) continue;
    const w = wantedPins(el.params, body);
    if (!w.added.length && !w.removed.length) continue;
    doc = setPins(doc, pack, el.id, w.pins);
    synced.push({ module: name, id: el.id, inside, added: w.added, removed: w.removed });
  }
  return doc;
}

/** Every instance in `doc` and in its modules, with pins that match its module's ports. Returns {doc, synced}. */
export function syncInstances(doc, pack) {
  const synced = [];
  const modules = doc.modules ?? {};
  let next = syncDoc(doc, modules, pack, null, synced);
  for (const [name, body] of Object.entries(modules)) {
    if (!body.elements?.some((el) => { const m = instanceOf(el); return m && modules[m] && (wantedPins(el.params, modules[m]).added.length || wantedPins(el.params, modules[m]).removed.length); })) continue;
    const fixed = syncDoc(bodyDoc(name, body, undefined), modules, pack, name, synced);
    next = { ...next, modules: { ...next.modules, [name]: bodyOf(fixed, pack, body.nets) } };
  }
  return { doc: next, synced };
}
