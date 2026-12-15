// Interface edits and form flags (PLAN1 step 4). Pure: every function returns new values and leaves its input alone.
// No DOM, no storage. Builds on schema.js (constructors), read.js (naming) and trace.js (flags). Import from this file (index.js does not export it yet).
import { OUTSIDE } from "./schema.js";
import { populate } from "./populate.js";
import { newInterfaceSet } from "./schema.js";
import { trace } from "./trace.js";

const END_KEYS = ["type", "from", "to", "fromLabel", "toLabel", "erIds"];
const PROP_KEYS = ["name", "value", "why", "how"];
const pick = (patch, keys) => Object.fromEntries(keys.filter((k) => k in patch).map((k) => [k, patch[k]]));
const find = (set, id) => set.interfaces.find((i) => i.id === id);

/** Change type, ends, outside labels or ER ids of one interface. Unknown fields are ignored. Throws for an unknown id. */
export function setInterface(set, id, patch) {
  if (!find(set, id)) throw new Error(`no interface "${id}"`);
  const next = pick(patch, END_KEYS);
  if ("erIds" in next) next.erIds = [...new Set(next.erIds)];
  return { ...set, interfaces: set.interfaces.map((i) => (i.id === id ? { ...i, ...next } : i)) };
}

/** Change name, value, why or how of one property. Throws for an unknown id. */
export function setProperty(set, interfaceId, propertyId, patch) {
  const i = find(set, interfaceId);
  if (!i?.properties.some((p) => p.id === propertyId)) throw new Error(`no property "${interfaceId}.${propertyId}"`);
  const next = pick(patch, PROP_KEYS);
  return { ...set, interfaces: set.interfaces.map((x) => (x === i ? { ...i, properties: i.properties.map((p) => (p.id === propertyId ? { ...p, ...next } : p)) } : x)) };
}

/** Remove a property; its id is not given out again (the counter is kept). */
export function removeProperty(set, interfaceId, propertyId) {
  const i = find(set, interfaceId);
  if (!i) throw new Error(`no interface "${interfaceId}"`);
  return { ...set, interfaces: set.interfaces.map((x) => (x === i ? { ...i, pseq: Math.max(i.pseq ?? 0, ...i.properties.map((p) => parseInt(p.id.slice(1), 10) || 0)), properties: i.properties.filter((p) => p.id !== propertyId) } : x)) };
}

/** "in" when it comes from outside (outside_to_type), "out" when it goes outside (from_outside_type), else null. */
export const boundary = (i) => (i.from === OUTSIDE ? "in" : i.to === OUTSIDE ? "out" : null);

/**
 * Arrow `props` of a Block Diagram document (the old way of keeping interface properties) as interfaces: one stub per
 * arrow with no interface yet, carrying its props as name and value, plus the links for the diagram's owner to store.
 * `set` defaults to an empty set. Nothing is written for a document that is not a Block Diagram.
 */
export function fromArrows(diagram, set = newInterfaceSet()) {
  const r = populate({ diagram, interfaces: set });
  return r.interfaces ? { set: r.interfaces, links: r.links } : { set, links: [] };
}

/** Whether two diagram documents would give different interfaces (the same arrows, labels and props are not different). */
export const arrowsDiffer = (a, b) => JSON.stringify(fromArrows(a).set.interfaces) !== JSON.stringify(fromArrows(b).set.interfaces);

/** Flags the form shows: [{ code, id, interfaceId, at }] with `at` the property id or null. Verification flags are not shown here. */
const FORM_CODES = new Set(["missing-end", "unknown-block", "orphan-interface", "unknown-er", "few-properties", "no-value", "no-why", "unknown-why", "no-how", "no-arrow"]);
export function interfaceFlags(set, docs = {}) {
  return trace({ ...docs, interfaces: set }).filter((f) => FORM_CODES.has(f.code)).map((f) => {
    const [interfaceId, at = null] = f.id.split(".");
    return { code: f.code, id: f.id, interfaceId, at };
  });
}
