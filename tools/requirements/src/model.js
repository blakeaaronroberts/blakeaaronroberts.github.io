// Engineering Requirement tool, v2 model (ER6.1). DOM-free. Reuses the logic core's v1 reader; see migrate.js.
// v2: { version, title, customers: [{id, text}], requirements: [{id, customerId|null, statement, opener, verification?, type?}] }
export const VERSION = 2;

// Property names: ISO/IEC/IEEE 29148:2018 (Blake, ER6 D1). IEEE Std 1233-1998 is cited as predecessor only.
// No clause numbers until Blake confirms them on the OSU copy.
export const STANDARD = { cite: "ISO/IEC/IEEE 29148:2018", predecessor: "IEEE Std 1233-1998" };
export const PROPERTIES = [
  { id: "abstract", label: "Abstract" },
  { id: "traceable", label: "Traceable" },
  { id: "unambiguous", label: "Unambiguous" },
  { id: "verifiable", label: "Verifiable" },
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
  if (!d || typeof d !== "object" || Array.isArray(d)) return ["not an object"];
  if (d.version !== VERSION) out.push(`version ${d.version}`);
  if (!Array.isArray(d.customers)) out.push("customers is not a list");
  if (!Array.isArray(d.requirements)) out.push("requirements is not a list");
  if (out.length) return out;
  const cids = new Set(), rids = new Set();
  for (const c of d.customers) {
    if (!c || typeof c.id !== "string" || typeof c.text !== "string") out.push("bad customer row");
    else if (cids.has(c.id)) out.push(`duplicate customer id ${c.id}`); else cids.add(c.id);
  }
  for (const r of d.requirements) {
    if (!r || typeof r.id !== "string") { out.push("bad requirement row"); continue; }
    if (rids.has(r.id)) out.push(`duplicate requirement id ${r.id}`); rids.add(r.id);
    if (typeof r.statement !== "string") out.push(`${r.id}: statement is not text`);
    if (r.customerId != null && !cids.has(r.customerId)) out.push(`${r.id}: unknown customer ${r.customerId}`);
    if (r.opener != null && !OPENER_IDS.includes(r.opener)) out.push(`${r.id}: unknown opener ${r.opener}`);
  }
  return out;
}

export const toJson = (d) => JSON.stringify(d, null, 2);
