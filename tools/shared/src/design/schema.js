// The design-flow data contract (PLAN1A): formats, stable ids, constructors and shape problems. No DOM, no storage.
// Draft. See README.md for every field.
export const INTERFACE_FORMAT = "design-interfaces/0.1";
export const OUTSIDE = "outside";   // an end beyond the system
export const SYSTEM = "system";     // an end on the system, not yet given to a block
export const MIN_PROPERTIES = 3;
export const WHY_KINDS = Object.freeze(["er", "block", "components"]);
export const HOW_KINDS = Object.freeze(["calculation", "simulation", "datasheet"]);
export const RESULTS = Object.freeze(["", "pass", "fail"]);

const str = (v) => (typeof v === "string" ? v : "");
const suffix = (id) => parseInt(String(id).replace(/^\D+/, ""), 10) || 0;
/** The next number: past both the stored counter and every id present, so a deleted id is never given out again. */
const nextSeq = (seq, rows) => 1 + Math.max(Number.isInteger(seq) ? seq : 0, ...rows.map((r) => suffix(r.id)));

/** A verification record: fields of an ER or of one side of an interface property. */
export const newCheck = (c = {}) => ({ setup: str(c.setup), steps: str(c.steps), passRule: str(c.passRule), result: RESULTS.includes(c.result) ? c.result : "" });

export const newInterfaceSet = () => ({ format: INTERFACE_FORMAT, seq: 0, interfaces: [] });

/** A new interface, from any tool. Returns { set, id }; the input set is not changed. */
export function addInterface(set, { type = "", from = null, to = null, fromLabel = "", toLabel = "", erIds = [] } = {}) {
  const seq = nextSeq(set.seq, set.interfaces), id = `I${seq}`;
  const row = { id, type, from, to, ...(fromLabel ? { fromLabel } : {}), ...(toLabel ? { toLabel } : {}), erIds: [...erIds], pseq: 0, properties: [] };
  return { set: { ...set, seq, interfaces: [...set.interfaces, row] }, id };
}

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
