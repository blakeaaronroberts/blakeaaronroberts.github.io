// Engineering Requirement tool, v2 model (ER6.1). DOM-free. Reuses the logic core's v1 reader; see migrate.js.
// v2: { version, title, customers: [{id, text}], requirements: [{id, customerId|null, statement, opener, verification?, type?}] }
import { S, PROPERTY, PROBLEM, fill } from "./strings.js";
export const VERSION = 2;

// Property names: ISO/IEC/IEEE 29148:2018 (Blake, ER6 D1). IEEE Std 1233-1998 is cited as predecessor only.
// No clause numbers until Blake confirms them on the OSU copy.
export const STANDARD = { cite: "ISO/IEC/IEEE 29148:2018", predecessor: "IEEE Std 1233-1998" };
// auto: the checker can honestly test it (as a hint). Others stay author prompts (`ask`); the tool never judges them.
export const PROPERTIES = [
  { id: "necessary", label: PROPERTY.necessary.label, auto: false, ask: PROPERTY.necessary.ask },
  { id: "appropriate", label: PROPERTY.appropriate.label, auto: true, ask: PROPERTY.appropriate.ask },
  { id: "unambiguous", label: PROPERTY.unambiguous.label, auto: true, ask: PROPERTY.unambiguous.ask },
  { id: "complete", label: PROPERTY.complete.label, auto: true, ask: PROPERTY.complete.ask },
  { id: "singular", label: PROPERTY.singular.label, auto: true, ask: PROPERTY.singular.ask },
  { id: "feasible", label: PROPERTY.feasible.label, auto: false, ask: PROPERTY.feasible.ask },
  { id: "verifiable", label: PROPERTY.verifiable.label, auto: true, ask: PROPERTY.verifiable.ask },
  { id: "correct", label: PROPERTY.correct.label, auto: false, ask: PROPERTY.correct.ask },
  { id: "conforming", label: PROPERTY.conforming.label, auto: true, ask: PROPERTY.conforming.ask },
];
export const OPENERS = [
  { id: "shall", text: "The system shall" },
  { id: "must", text: "The system must" },
  { id: "users", text: "9 out of 10 users" },
];
const OPENER_IDS = OPENERS.map((o) => o.id);

export const newDocument = (title = "") => ({ version: VERSION, title, customers: [], requirements: [] });
export const newCustomer = (id, text = "") => ({ id, text });
export function newER(id, { customerId = null, statement = "", opener = null, verification, type } = {}) {
  const er = { id, customerId, statement, opener };
  if (verification) er.verification = verification;
  if (type) er.type = type;
  return er;
}

// Next free id with a prefix ("C" or "R"): max numeric suffix + 1.
export const nextId = (prefix, rows) => `${prefix}${1 + Math.max(0, ...rows.map((r) => parseInt(String(r.id).slice(prefix.length), 10) || 0))}`;

// List of problems (empty = valid v2 document).
export function problems(d) {
  const out = [];
  if (!d || typeof d !== "object" || Array.isArray(d)) return [PROBLEM.notObject];
  if (d.version !== VERSION) out.push(fill(PROBLEM.badVersion, { version: d.version }));
  if (!Array.isArray(d.customers)) out.push(PROBLEM.customersList);
  if (!Array.isArray(d.requirements)) out.push(PROBLEM.requirementsList);
  if (out.length) return out;
  const cids = new Set(), rids = new Set();
  for (const c of d.customers) {
    if (!c || typeof c.id !== "string" || typeof c.text !== "string") out.push(PROBLEM.customerRow);
    else if (cids.has(c.id)) out.push(fill(PROBLEM.duplicateCustomer, { id: c.id })); else cids.add(c.id);
  }
  for (const r of d.requirements) {
    if (!r || typeof r.id !== "string") { out.push(PROBLEM.requirementRow); continue; }
    if (rids.has(r.id)) out.push(fill(PROBLEM.duplicateRequirement, { id: r.id })); rids.add(r.id);
    if (typeof r.statement !== "string") out.push(fill(PROBLEM.statementText, { id: r.id }));
    if (r.customerId != null && !cids.has(r.customerId)) out.push(fill(PROBLEM.unknownCustomer, { id: r.id, customer: r.customerId }));
    if (r.opener != null && !OPENER_IDS.includes(r.opener)) out.push(fill(PROBLEM.unknownOpener, { id: r.id, opener: r.opener }));
  }
  return out;
}

// Heading of the bucket for ERs with no customer requirement (unapproved string).
export const UNGROUPED = S.ungrouped;

// [{customer|null, ers}]: customers in order, then the ungrouped bucket only if it has ERs. Shared by session and exports.
export function groupsOf(d) {
  const out = d.customers.map((c) => ({ customer: c, ers: d.requirements.filter((r) => r.customerId === c.id) }));
  const loose = d.requirements.filter((r) => r.customerId == null || !d.customers.some((c) => c.id === r.customerId));
  if (loose.length) out.push({ customer: null, ers: loose });
  return out;
}

export const toJson = (d) => JSON.stringify(d, null, 2);
