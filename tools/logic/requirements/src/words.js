// DRAFT master word list for the Engineering Requirement tool. Blake approves line by line.
// Every entry: { word, source } where source says where in docs/inbox/engineering_requirements.md it comes from.
// Matching is case-insensitive, whole word (see traits.js). "approved" stays false until Blake says yes.
const e = (word, source) => ({ word, source, approved: false });

// Unambiguous: words the document calls vague. Hint only; the student judges.
export const VAGUE = [
  e("big", "Customer requirements: \"words like big, small, fast, or cheap\""),
  e("small", "Customer requirements: \"words like big, small, fast, or cheap\""),
  e("fast", "Customer requirements: \"words like big, small, fast, or cheap\""),
  e("cheap", "Customer requirements: \"words like big, small, fast, or cheap\""),
  e("long distances", "Unambiguous: \"transmit long distances is up to interpretation\""),
  e("long distance", "Unambiguous: same example, singular (not in the document; proposed)"),
  e("better", "Constraints: \"'better' or 'closer.'\" (proposed as vague without a reference)"),
  e("closer", "Constraints: \"'better' or 'closer.'\" (proposed as vague without a reference)"),
];

// Unambiguous: comparatives that need a reference value in the statement itself.
export const COMPARATIVES = [
  e("bigger than", "System requirements: \"bigger than, smaller than, faster than, and cheaper than\""),
  e("smaller than", "System requirements: same sentence"),
  e("faster than", "System requirements: same sentence"),
  e("cheaper than", "System requirements: same sentence"),
  e("bigger", "System requirements: \"A requirement that something must be bigger is not complete unless it is compared\""),
  e("smaller", "System requirements: same sentence, by symmetry (proposed)"),
  e("faster", "System requirements: same sentence, by symmetry (proposed)"),
  e("cheaper", "System requirements: same sentence, by symmetry (proposed)"),
];

// Abstract: names that say how, not what. Hint only.
export const HOW_TERMS = [
  e("802.11", "Abstract: \"must use an 802.11 wireless network\""),
  e("802.15", "Abstract: \"the use of an 802.15 network\""),
  e("wireless network", "Abstract: \"use an 802.11 wireless network\" (proposed as a how-phrase)"),
  e("router", "Abstract: \"purchased several routers\" (proposed)"),
];

// Terms the document says may be ambiguous but are accepted if everyone agrees. Shown as a hint, never a failure.
export const DEFINE_TERMS = [
  e("operate", "Usability and Reliability: \"the term 'operate' might be ambiguous\""),
  e("failure", "Reliability: \"The definition of failure would need to be clearly defined\""),
  e("failure rate", "Manufacturability: \"Failure rate is likely an ambiguous term\""),
  e("senior students", "Usability: \"This by itself might be considered ambiguous\""),
];

export const WORD_LISTS = { VAGUE, COMPARATIVES, HOW_TERMS, DEFINE_TERMS };
