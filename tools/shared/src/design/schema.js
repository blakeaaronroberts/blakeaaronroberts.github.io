// The design-flow data contract (PLAN1A): formats, stable ids, constructors and shape problems. No DOM, no storage.
// Draft. See README.md for every field.
export const INTERFACE_FORMAT = "design-interfaces/0.1";
export const OUTSIDE = "outside";   // an end beyond the system
export const SYSTEM = "system";     // an end on the system, not yet given to a block
/** Fewer properties than this raises the flag `few-properties`. */
export const MIN_PROPERTIES = 3;
/** What a property's value rests on: a requirement, a block, or the chosen components. */
export const WHY_KINDS = Object.freeze(["er", "block", "components"]);
/** How a property's value is shown to hold. */
export const HOW_KINDS = Object.freeze(["calculation", "simulation", "datasheet"]);
/** A signal's direction, relative to the interface's own ends: from -> to, to -> from, or both. */
export const SIGNAL_DIRECTIONS = Object.freeze(["forward", "reverse", "both"]);
export const MAX_WIDTH = 4096;   // bits of one signal
export const isWidth = (v) => Number.isInteger(v) && v >= 1 && v <= MAX_WIDTH;
/** A check's result; "" is not done yet. */
export const RESULTS = Object.freeze(["", "pass", "fail"]);

const str = (v) => (typeof v === "string" ? v : "");
const suffix = (id) => parseInt(String(id).replace(/^\D+/, ""), 10) || 0;
/** The next number: past both the stored counter and every id present, so a deleted id is never given out again. */
const nextSeq = (seq, rows) => 1 + Math.max(Number.isInteger(seq) ? seq : 0, ...rows.map((r) => suffix(r.id)));

/** A verification record: fields of an ER or of one side of an interface property. */
export const newCheck = (c = {}) => ({ setup: str(c.setup), steps: str(c.steps), passRule: str(c.passRule), result: RESULTS.includes(c.result) ? c.result : "" });

/** An empty interface set. */
export const newInterfaceSet = () => ({ format: INTERFACE_FORMAT, seq: 0, interfaces: [] });

/** A new interface, from any tool. Returns { set, id }; the input set is not changed. */
export function addInterface(set, { type = "", from = null, to = null, fromLabel = "", toLabel = "", erIds = [] } = {}) {
  const seq = nextSeq(set.seq, set.interfaces), id = `I${seq}`;
  const row = { id, type, from, to, ...(fromLabel ? { fromLabel } : {}), ...(toLabel ? { toLabel } : {}), erIds: [...erIds], pseq: 0, properties: [] };
  return { set: { ...set, seq, interfaces: [...set.interfaces, row] }, id };
}

/** Remove an interface. Its id is not given out again. */
export const removeInterface = (set, id) => ({ ...set, seq: nextSeq(set.seq, set.interfaces) - 1, interfaces: set.interfaces.filter((i) => i.id !== id) });

/** A new property. Its id is unique inside the interface; refer to it elsewhere as "I1.P2". */
export function addProperty(set, interfaceId, { name = "", value = "", why = null, how = null } = {}) {
  const i = set.interfaces.find((x) => x.id === interfaceId);
  if (!i) throw new Error(`no interface "${interfaceId}"`);
  const pseq = nextSeq(i.pseq, i.properties), id = `P${pseq}`;
  const row = { id, name, value, why, how, checks: {} };
  return { set: { ...set, interfaces: set.interfaces.map((x) => (x === i ? { ...i, pseq, properties: [...i.properties, row] } : x)) }, id };
}

const isEnd = (v) => v === null || (typeof v === "string" && v !== "");

/** Shape problems of an interface set (empty = readable). Missing content is not a problem here: trace() flags it. */
export function problems(set) {
  if (!set || typeof set !== "object" || Array.isArray(set)) return ["not an object"];
  if (set.format !== INTERFACE_FORMAT) return [`not ${INTERFACE_FORMAT}: ${set.format}`];
  if (!Array.isArray(set.interfaces)) return ["interfaces is not a list"];
  const out = [], ids = new Set();
  for (const i of set.interfaces) {
    if (!i || !/^I\d+$/.test(i.id ?? "")) { out.push("an interface has no id"); continue; }
    if (ids.has(i.id)) out.push(`${i.id}: duplicate id`);
    ids.add(i.id);
    if (!isEnd(i.from ?? null) || !isEnd(i.to ?? null)) out.push(`${i.id}: bad end`);
    if (i.erIds != null && !Array.isArray(i.erIds)) out.push(`${i.id}: erIds is not a list`);
    if (i.signals != null) {   // optional, with name and description (BDHOT1 step 4)
      const sids = new Set();
      if (!Array.isArray(i.signals)) out.push(`${i.id}: signals is not a list`);
      else for (const s of i.signals) {
        if (!s || !/^S\d+$/.test(s.id ?? "")) { out.push(`${i.id}: a signal has no id`); continue; }
        if (sids.has(s.id)) out.push(`${i.id}.${s.id}: duplicate id`);
        sids.add(s.id);
        if (!SIGNAL_DIRECTIONS.includes(s.direction)) out.push(`${i.id}.${s.id}: unknown direction`);
        if (!isWidth(s.width)) out.push(`${i.id}.${s.id}: bad width`);
      }
    }
    if (!Array.isArray(i.properties)) { out.push(`${i.id}: properties is not a list`); continue; }
    const pids = new Set();
    for (const p of i.properties) {
      if (!p || !/^P\d+$/.test(p.id ?? "")) { out.push(`${i.id}: a property has no id`); continue; }
      if (pids.has(p.id)) out.push(`${i.id}.${p.id}: duplicate id`);
      pids.add(p.id);
      if (p.why && !WHY_KINDS.includes(p.why.kind)) out.push(`${i.id}.${p.id}: unknown why kind`);
      if (p.how && !(Array.isArray(p.how.kinds) && p.how.kinds.every((k) => HOW_KINDS.includes(k)))) out.push(`${i.id}.${p.id}: unknown how kind`);
    }
  }
  return out;
}
