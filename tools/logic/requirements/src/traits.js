// Trait checks. Only form checks are automatic (auto: true). Judgement traits need the student's confirmation. No AI.
// Result per trait: { ok, reason, auto }. auto true = the tool decided on form alone; false = waiting on or reflecting the student's tick.
import { TRAITS, getKind, assembleStatement } from "./model.js";
import { VAGUE, COMPARATIVES, HOW_TERMS, DEFINE_TERMS } from "./words.js";

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRe = (w) => new RegExp(`(^|[^\\w.])${esc(w)}(?![\\w])`, "i");
/** The words of `list` (words.js entries) found in the text as whole words, ignoring case. */
export const findWords = (text, list) => list.filter((e) => wordRe(e.word).test(text)).map((e) => e.word);

const MONTHS = "january|february|march|april|may|june|july|august|september|october|november|december";
const UNIT = String.raw`(?:%|'|"|[a-zA-Z]{1,12}\b)`;
// A number with a unit: "100'", "-2G", "10W", "9 months", "$15", "100ms", or a date such as "1st of December".
const NUM_UNIT = new RegExp(String.raw`(?:\$\s?\d|\d+(?:\.\d+)?\s?${UNIT}|\.\d+\s?${UNIT})`);
const DATE = new RegExp(`\\b(?:\\d{1,2}(?:st|nd|rd|th)?\\s+of\\s+(?:${MONTHS})|(?:${MONTHS})\\s+\\d{1,2})`, "i");
const NUMERIC_WORDS = /\b(?:\d+|\.\d+)/;

/** Whether the text holds a number followed by a unit, an amount in dollars, or a calendar date. */
export function hasNumberWithUnit(text) {
  const t = text.replace(/\b(?:\d+)(?:st|nd|rd|th)\b(?!\s+of)/gi, "");
  return NUM_UNIT.test(t) || DATE.test(text);
}

// Comparatives with no number after them anywhere in the statement.
export function danglingComparatives(text) {
  const out = [];
  for (const e of COMPARATIVES) {
    const m = wordRe(e.word).exec(text);
    if (!m) continue;
    if (e.word.indexOf(" ") < 0 && new RegExp(`${esc(e.word)}\\s+than\\b`, "i").test(text)) continue; // handled by the "x than" entry
    if (!NUMERIC_WORDS.test(text.slice(m.index + m[0].length))) out.push(e.word);
  }
  return out;
}

const UNIT_DAYS = { second: 1 / 86400, minute: 1 / 1440, hour: 1 / 24, day: 1, week: 7, month: 30, year: 365 };
// Longest duration in the text, in days; null if none.
export function longestDurationDays(text) {
  let best = null;
  for (const m of text.matchAll(/(\d+(?:\.\d+)?)\s?(second|minute|hour|day|week|month|year)s?\b/gi)) {
    const d = Number(m[1]) * UNIT_DAYS[m[2].toLowerCase()];
    if (best === null || d > best) best = d;
  }
  return best;
}

const R = (ok, reason, auto) => ({ ok, reason, auto });

/** Abstract: says what, not how. Unmet until the student confirms it. */
export function checkAbstract(req, text) {
  const how = findWords(text, HOW_TERMS);
  if (how.length) return R(false, `Names how, not what: ${how.join(", ")}. If truly mandated, make it a Constraint.`, true);
  if (!text.trim()) return R(false, "No statement yet.", true);
  return req.traits.abstract.confirmed ? R(true, "You confirmed it describes what, not how.", false) : R(false, "Needs your confirmation: it describes what, not how.", false);
}

/** Traceable: names a source; checked on form alone (`ctx.ids` holds the known requirement ids). */
export function checkTraceable(req, ctx) {
  const { stakeholder, parentId } = req.source || {};
  if (parentId) {
    if (ctx.ids && !ctx.ids.has(parentId)) return R(false, `Parent requirement ${parentId} does not exist.`, true);
    return R(true, `Traced to requirement ${parentId}.`, true);
  }
  if (stakeholder) return R(true, `Traced to ${stakeholder}.`, true);
  return R(false, "No source: pick a stakeholder or a parent requirement.", true);
}

/** Unambiguous: no vague word or comparative without a reference; the student confirms the rest. */
export function checkUnambiguous(req, text, ctx) {
  const kind = getKind(req.kind);
  const vague = findWords(text, VAGUE);
  if (vague.length) return R(false, `Vague wording: ${vague.join(", ")}. Use a specific numerical and measurable value.`, true);
  const dangling = danglingComparatives(text);
  if (dangling.length) return R(false, `Comparison without a reference: ${dangling.join(", ")}.`, true);
  const needsNumber = kind?.id !== "constraint" && !((req.categories || []).length && req.categories.every((c) => c === "functional"));
  if (needsNumber && !hasNumberWithUnit(text)) return R(false, "No number with a unit.", true);
  return req.traits.unambiguous.confirmed ? R(true, "You confirmed stakeholders could not disagree.", false) : R(false, "Needs your confirmation: stakeholders could not disagree.", false);
}

/** Verifiable: measurable within the time limit (`ctx.maxVerifyDays`); the student confirms the rest. */
export function checkVerifiable(req, text, ctx) {
  const v = req.verification || {};
  if (!String(v.method || "").trim()) return R(false, "No verification method.", true);
  const limit = ctx.maxVerifyDays;
  const days = longestDurationDays(text);
  if (limit != null && days != null && days > limit && !String(v.substitute || "").trim())
    return R(false, `Testing takes about ${Math.round(days)} days, over your limit of ${limit}. Record a substitute test.`, true);
  return req.traits.verifiable.confirmed ? R(true, "You confirmed you can test this in your time and budget.", false) : R(false, "Needs your confirmation: you can test this in your time and budget.", false);
}

// ctx: { ids?: Set of requirement ids, maxVerifyDays?: number }. Returns null traits for customer requirements (they are refined, not checked).
export function checkTraits(req, ctx = {}) {
  if (req.kind === "customer") return { applicable: false, traits: null, allMet: false };
  const text = assembleStatement(req);
  const traits = {
    abstract: checkAbstract(req, text),
    traceable: checkTraceable(req, ctx),
    unambiguous: checkUnambiguous(req, text, ctx),
    verifiable: checkVerifiable(req, text, ctx),
  };
  return { applicable: true, traits, allMet: TRAITS.every((t) => traits[t].ok), failing: TRAITS.filter((t) => !traits[t].ok) };
}

// Hints only: terms the document says need agreed definitions.
export const definitionHints = (text) => findWords(text, DEFINE_TERMS);

/** checkTraits for every requirement of a document. */
export function checkDocument(doc, opts = {}) {
  const ids = new Set(doc.requirements.map((r) => r.id));
  return doc.requirements.map((r) => ({ id: r.id, ...checkTraits(r, { ids, ...opts }) }));
}
