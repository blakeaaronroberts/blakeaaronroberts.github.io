// Pure readers: each takes a parsed JSON value and returns one plain shape, or null when it is not that document.
// No reader writes, migrates or keeps a reference into its input. No DOM, no storage.
import { newCheck, OUTSIDE, problems } from "./schema.js";
import { crIdsOf } from "./requirements.js";

const str = (v) => (typeof v === "string" ? v : "");
const list = (v) => (Array.isArray(v) ? v : []);
const copy = (v) => (v == null ? null : structuredClone(v));

/** The Engineering Requirement document (v2, or its autosave wrapper { version, doc }). */
export function readRequirements(value) {
  const d = value?.doc ?? value;
  if (!d || !Array.isArray(d.customers) || !Array.isArray(d.requirements)) return null;
  return {
    crs: d.customers.map((c) => ({ id: c.id, text: str(c.text) })),
    ers: d.requirements.map((r) => ({
      id: r.id,
      crIds: crIdsOf(r),
      statement: str(r.statement),
      testIdea: str(r.verification),
      approval: r.approval?.by && r.approval?.date ? { by: r.approval.by, date: r.approval.date } : null,
      check: r.check ? newCheck(r.check) : null,
    })),
  };
}

const isExternal = (b) => str(b.tag).trim().toLowerCase() === "external" || str(b.tag).trim().toLowerCase() === "outside";

/** A Block Diagram document. Blocks tagged external read as the end "outside"; arrows run from tail to head. */
export function readDiagram(value) {
  if (!str(value?.format).startsWith("block-diagram/")) return null;
  const all = list(value.blocks), outer = new Map(all.filter(isExternal).map((b) => [b.id, str(b.name)]));
  const arrows = [];
  for (const e of list(value.edges)) {
    const [tail, head] = e.arrows === "start" ? [e.to.block, e.from.block] : [e.from.block, e.to.block];
    if (outer.has(tail) && outer.has(head)) continue;
    arrows.push({
      id: e.id,
      from: outer.has(tail) ? OUTSIDE : tail,
      to: outer.has(head) ? OUTSIDE : head,
      ...(outer.get(tail) ? { fromLabel: outer.get(tail) } : {}),
      ...(outer.get(head) ? { toLabel: outer.get(head) } : {}),
      interfaceId: str(e.interfaceId) || null,
      label: str(e.label?.text),
      props: { ...(e.props ?? {}) },
    });
  }
  return { blocks: all.filter((b) => !outer.has(b.id)).map((b) => ({ id: b.id, name: str(b.name) })), arrows };
}

/** An interface set (design-interfaces/0.1). */
export function readInterfaces(value) {
  if (problems(value).length) return null;
  return {
    interfaces: value.interfaces.map((i) => ({
      id: i.id,
      type: str(i.type),
      from: i.from ?? null,
      to: i.to ?? null,
      fromLabel: str(i.fromLabel),
      toLabel: str(i.toLabel),
      name: str(i.name),
      description: str(i.description),
      signals: list(i.signals).map((s) => ({ id: s.id, name: str(s.name), direction: s.direction, width: s.width })),
      erIds: [...list(i.erIds)],
      properties: i.properties.map((p) => ({
        id: p.id,
        name: str(p.name),
        value: str(p.value),
        why: copy(p.why),
        how: copy(p.how),
        checks: Object.fromEntries(Object.entries(p.checks ?? {}).map(([side, c]) => [side, newCheck(c)])),
      })),
    })),
  };
}

const part = (s) => str(s).trim().replace(/[\s_]+/g, "-");

/** from_to_type, derived from the ends every time; `diagram` (from readDiagram, or null) gives block names. */
export function interfaceName(i, diagram) {
  const end = (v) => (v == null ? "unset" : part(diagram?.blocks.find((b) => b.id === v)?.name) || v);
  return `${end(i.from)}_${end(i.to)}_${i.type || "other"}`;
}
