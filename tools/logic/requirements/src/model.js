// Engineering Requirement data model and field schema. DOM-free.
// Names, fields and examples are quoted from docs/inbox/engineering_requirements.md.
export const VERSION = 1;

/** Requirement kinds. `categorised` kinds pick from CATEGORIES; the others use KIND_FIELDS. */
export const KINDS = [
  { id: "customer", label: "Customer/Marketing/Project Partner Requirements", fields: ["stakeholder", "vagueWord", "worldview"] },
  { id: "system", label: "System Requirements", categorised: true },
  { id: "project", label: "Project Requirements", categorised: true },
  { id: "constraint", label: "Constraints", fields: ["imposedBy", "why"] },
];

const f = (key, label, type = "text") => ({ key, label, type });
const QM = f("qualityMetric", "quality metric");
const QU = f("qualifier", "qualifier");
const ACT = f("action", "action");

/** Requirement categories, each with the fields its statement is assembled from. */
export const CATEGORIES = [
  { id: "performance", label: "Performance", fields: [f("canDo", "what the system can do"), QM],
    example: "The system will measure acceleration in 3 axes from at least -2G to 2G with an accuracy of 5% or .05G, whichever is greater." },
  { id: "project", label: "Project", fields: [f("action", "action that needs to be performed"), f("deadline", "deadline", "date"), QM],
    example: "The project will have a final user guide completed by the 1st of December that the project partner has approved." },
  { id: "functional", label: "Functional", fields: [f("functions", "functions/abilities"), f("inputConditions", "input conditions"), f("outputConditions", "output conditions")],
    example: "The system will allow for users to calibrate, take measurements, and calculate averages." },
  { id: "usability", label: "Usability", fields: [f("userGroup", "user group"), f("userAction", "what the user group is able to do"), QM, QU],
    example: "9 out of 10 senior students can operate the system without instruction in under 1 minute." },
  { id: "reliability", label: "Reliability/Availability", fields: [ACT, f("duration", "duration", "duration"), QM],
    example: "The system will operate for 9 months without a failure." },
  { id: "economic", label: "Economic", fields: [QM, QU],
    example: "The system will cost no more than $15 to produce in quantities of 1000 or more units." },
  { id: "energy", label: "Energy", fields: [QM, QU],
    example: "The system will consume no more than 10W averaged over an hour of use." },
  { id: "environmental", label: "Environmental", fields: [f("task", "description of the task"), QM],
    example: "The system will be composed of at least 50% modular components that will be repairable and/or reusable in similar products." },
  { id: "healthSafety", label: "Health and Safety", fields: [ACT, f("detection", "qualifier for detection"), f("safetyNeed", "action causing a safety need")],
    example: "The system will stop all motion within 100ms of an object over 2\" in profile entering the combustion chamber." },
  { id: "manufacturability", label: "Manufacturability", fields: [QM, f("term", "term to define")],
    example: "The project will have a failure rate of completed boards of no more than 10%" },
];

// Kind-specific field labels (the document's phrases where it has them).
export const KIND_FIELDS = {
  stakeholder: f("stakeholder", "stakeholder"),
  vagueWord: f("vagueWord", "the vague word (big, small, fast, or cheap)"),
  worldview: f("worldview", "stakeholder's worldview"),
  imposedBy: f("imposedBy", "imposed by"),
  why: f("why", "why"),
};
// Comparative wording "requires a reference to be included in the statement itself".
export const COMPARISON_FIELD = { type: "comparison", parts: ["relation", "reference", "unit"] };

/** The four traits traits.js checks, in display order. */
export const TRAITS = ["abstract", "traceable", "unambiguous", "verifiable"];
export const TRAIT_LABELS = { abstract: "Abstract", traceable: "Traceable", unambiguous: "Unambiguous", verifiable: "Verifiable" };
// IEEE Std. 1233-1998 hint per trait. Link text is data; urls are null until Blake supplies them (OSU network only).
export const IEEE_HINTS = Object.fromEntries(TRAITS.map((t) => [t, { text: "IEEE Std. 1233-1998", url: null }]));

export const getCategory = (id) => CATEGORIES.find((c) => c.id === id) || null;
export const getKind = (id) => KINDS.find((k) => k.id === id) || null;

// Fields shown for a requirement: its categories' fields (deduplicated by key), or the kind's own.
export function fieldsFor(req) {
  const kind = getKind(req.kind);
  if (!kind) return [];
  if (!kind.categorised) return kind.fields.map((k) => KIND_FIELDS[k]);
  const seen = new Set(), out = [];
  for (const cid of req.categories || []) {
    for (const fl of getCategory(cid)?.fields || []) if (!seen.has(fl.key)) { seen.add(fl.key); out.push(fl); }
  }
  return out;
}

/** An empty version 1 requirement. */
export function newRequirement(id, kind, categories = []) {
  return {
    id, kind, categories: [...categories], fields: {}, statement: "", statementEdited: false,
    source: { stakeholder: "", parentId: "" },
    verification: { method: "", condition: "", substitute: "" },
    traits: Object.fromEntries(TRAITS.map((t) => [t, { confirmed: false }])),
    status: "draft", notes: "",
  };
}
export const newDocument = (title = "") => ({ version: VERSION, title, requirements: [] });

// Statement assembled from filled fields in schema order, unless the student edited it.
export function assembleStatement(req) {
  if (isV2Requirement(req)) return String(req.statement ?? "");
  if (req.statementEdited && req.statement) return req.statement;
  return fieldsFor(req).map((fl) => String(req.fields?.[fl.key] ?? "").trim()).filter(Boolean).join(" ");
}

export const VERSION_2 = 2;
// v2 ER rows carry a plain `statement` and no `fields` object.
export const isV2Requirement = (req) => !!req && typeof req.statement === "string" && !req.fields && !req.kind;

// v1 document -> v2 document. Dropped fields are kept in `_legacy` on each ER for one release (Blake, D4).
export function migrateToV2(doc) {
  if (doc?.version === VERSION_2) return doc;
  const rows = doc.requirements || [], customers = [], map = new Map(), requirements = [];
  for (const r of rows) if (r.kind === "customer") {
    const id = `C${customers.length + 1}`; map.set(r.id, id); customers.push({ id, text: assembleStatement(r) });
  }
  for (const r of rows) if (r.kind !== "customer") {
    const v = r.verification || {}, cat = (r.categories || [])[0];
    const { id, kind, categories, fields, statement, statementEdited, source, verification, traits, status, notes } = r;
    const er = { id, customerId: map.get(r.source?.parentId) ?? null, statement: assembleStatement(r), opener: null };
    const ver = [v.method, v.condition].map((x) => String(x ?? "").trim()).filter(Boolean).join(", ");
    if (ver) er.verification = ver;
    const label = cat ? getCategory(cat)?.label : "";
    if (label) er.type = label;
    er._legacy = { kind, categories, fields, statement, statementEdited, source, verification, traits, status, notes };
    requirements.push(er);
  }
  return { version: VERSION_2, title: doc.title ?? "", customers, requirements };
}

export const toJSON = (doc) => JSON.stringify(doc, null, 2);
// Accepts v1 (returned as is, so the v1 tool keeps working; use migrateToV2) and v2.
export function fromJSON(text) {
  const d = JSON.parse(text);
  if (!d || typeof d !== "object" || !Array.isArray(d.requirements)) throw new Error("Not a requirements document");
  if (d.version !== VERSION && d.version !== VERSION_2) throw new Error(`Unsupported version ${d.version}`);
  return d;
}
