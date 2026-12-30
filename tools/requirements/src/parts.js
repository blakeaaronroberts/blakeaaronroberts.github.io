// ER parts (BUG18a, PLAN1 section 4). DOM-free. An ER sentence is a list of parts: free text and chips.
// Part: { kind, ... }. text {text}; opener {id}; action|object|environment|reference|tolerance|mode {text}; measure {cmp, value, unit};
// condition|time {lead, text}. The statement is derived from the parts; old ERs have no parts and read as free text.
import { OPENERS } from "./model-openers.js";

/** Every kind of sentence part. "text" is free text, and what an older requirement without parts reads as. */
export const PART_KINDS = ["text", "opener", "action", "object", "measure", "tolerance", "condition", "time", "mode", "environment", "reference"];
const LEADS = { condition: "when", time: "within" };
const str = (v) => (typeof v === "string" ? v : "");

/** A part of `kind` with its fields filled from `p` or empty. Throws for an unknown kind. */
export function newPart(kind, p = {}) {
  if (!PART_KINDS.includes(kind)) throw new Error(`unknown part kind ${kind}`);
  if (kind === "opener") return { kind, id: OPENERS.some((o) => o.id === p.id) ? p.id : "shall" };
  if (kind === "measure") return { kind, cmp: str(p.cmp) || "at most", value: str(p.value), unit: str(p.unit) };
  if (kind === "condition" || kind === "time") return { kind, lead: str(p.lead) || LEADS[kind], text: str(p.text) };
  return { kind, text: str(p.text) };
}

/** The words a part adds to the sentence; "" when it is empty. */
export function partText(p) {
  switch (p.kind) {
    case "opener": return OPENERS.find((o) => o.id === p.id)?.text ?? "";
    case "measure": return [p.cmp, p.value, p.unit].map((x) => str(x).trim()).filter(Boolean).join(" ");
    case "condition": case "time": return [p.lead, p.text].map((x) => str(x).trim()).filter(Boolean).join(" ");
    default: return str(p.text).trim();
  }
}
/** The sentence made by a list of parts. */
export const statementOf = (parts) => (parts ?? []).map(partText).filter(Boolean).join(" ");
/** A typed sentence as one free-text part. */
export const partsFromStatement = (s) => (String(s ?? "").trim() ? [{ kind: "text", text: String(s).trim() }] : []);

// Measures missing a value or a unit: [{ index, missing: ["value"|"unit"] }]. A draft may keep them; approval warns.
export function measureProblems(parts) {
  const out = [];
  (parts ?? []).forEach((p, index) => {
    if (p.kind !== "measure") return;
    const missing = ["value", "unit"].filter((k) => !str(p[k]).trim());
    if (missing.length) out.push({ index, missing });
  });
  return out;
}

/** Whether a saved part has a known kind (and a known opener). */
export const partOk = (p) => !!p && PART_KINDS.includes(p.kind) && (p.kind !== "opener" || OPENERS.some((o) => o.id === p.id));

/** A copy of the list with one item moved; the list itself when the move is not possible. */
export function moveItem(list, from, to) {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const out = [...list]; const [x] = out.splice(from, 1); out.splice(to, 0, x); return out;
}

// ER9: typing in the Sentence field. Best-effort parse of free words into parts so the chips above follow along.
// Opener prefix -> opener chip; "when ..." -> condition chip; "within ..." -> time chip; the rest stays text.
// A clause ends at the next "when" or "within". Lossless: statementOf(parseSentence(s)) === s, apart from spacing.
export function parseSentence(s) {
  let t = String(s ?? "").replace(/\s+/g, " ").trim();
  if (!t) return [];
  const parts = [];
  const o = OPENERS.find((x) => t.toLowerCase().startsWith(x.text.toLowerCase()) && (t.length === x.text.length || t[x.text.length] === " "));
  if (o) { parts.push({ kind: "opener", id: o.id }); t = t.slice(o.text.length).trim(); }
  const re = /(^|\s)(when|within)(?=\s|$)/gi;
  let last = 0, m, lead = null;
  const flush = (end) => {
    const body = t.slice(last, end).trim();
    if (lead) parts.push({ kind: lead === "when" ? "condition" : "time", lead, text: body });
    else if (body) parts.push({ kind: "text", text: body });
  };
  while ((m = re.exec(t))) { flush(m.index); lead = m[2].toLowerCase(); last = m.index + m[0].length; }
  flush(t.length);
  return parts;
}
