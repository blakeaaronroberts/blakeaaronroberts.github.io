// Rules for the live requirement checker (ER6.2). DOM-free. Property ids follow ISO/IEC/IEEE 29148:2018 (see model.js).
// Every rule is a hint: it never blocks and never proves a property. Weak/strong examples reuse the pairs approved in
// docs/inbox/engineering_requirements.md (the old "Spot the flaw" pairs) plus plan examples (unapproved wording).
export const VAGUE = ["big", "small", "fast", "slow", "cheap", "long distance", "long distances", "better", "closer", "easy", "user-friendly", "robust", "quickly", "efficient"];
export const COMPARATIVES = ["bigger", "smaller", "faster", "slower", "cheaper", "better", "closer", "larger", "lighter", "heavier", "longer", "shorter"];
export const HOW_TERMS = ["802.11", "802.15", "wireless network", "router", "bluetooth", "wifi", "wi-fi", "usb", "arduino", "python", "sql"];
// Unit words the checker accepts after a number. "x" is a separator, not a unit.
export const UNITS = ["ms", "s", "sec", "second", "seconds", "min", "minute", "minutes", "h", "hr", "hour", "hours", "day", "days", "hz", "khz", "mhz", "ghz", "w", "mw", "kw", "v", "mv", "a", "ma", "in", "inch", "inches", "ft", "foot", "feet", "m", "cm", "mm", "km", "kg", "g", "lb", "lbs", "db", "mmhg", "c", "f", "k", "°c", "°f", "%", "percent", "b", "kb", "mb", "gb", "bit", "bits", "byte", "bytes", "bps", "kbps", "mbps", "users", "cycles", "times", "'", '"'];
// Unit words that cannot be an everyday word, so a bare one means "unit without a number".
export const SURE_UNITS = ["seconds", "minutes", "hours", "feet", "inches", "volts", "watts", "hertz", "percent", "ms"];
export const TIME_UNITS = ["ms", "s", "sec", "second", "seconds", "min", "minute", "minutes", "h", "hr", "hour", "hours", "day", "days"];
export const VERBS = ["log", "upload", "download", "store", "send", "receive", "display", "record", "measure", "transmit", "read", "write", "save", "report", "alert", "notify", "detect", "monitor", "process", "charge", "start", "stop", "run", "connect", "encrypt", "decrypt", "print", "export", "import", "load", "delete", "update"];

const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const hasWord = (text, w) => new RegExp(`(?<![\\w-])${esc(w)}(?![\\w-])`, "i").test(text);
const found = (text, list) => list.filter((w) => hasWord(text, w));

// Numbers followed by an optional unit token; "802.11" style identifiers are not values.
function measures(body) {
  const clean = body.replace(/\b\d{3}\.\d+\b/g, " ");
  const out = [];
  for (const m of clean.matchAll(/(-?\d+(?:\.\d+)?)\s*([a-z°%'"]+)?/gi)) {
    const u = (m[2] || "").toLowerCase();
    out.push({ value: m[1], unit: UNITS.includes(u) ? u : null });
  }
  return out;
}

export const EXAMPLES = {
  vague: { weak: "The system shall be fast.", strong: "The system shall respond within 200 ms." },
  vagueDoc: { weak: "The system can transmit long distances.", strong: "The system can transmit at least 100'." },
  comparative: { weak: "The system must be bigger.", strong: "The system must be bigger than 4 inches." },
  unit: { weak: "The system shall run for 8.", strong: "The system shall run for 8 hours." },
  number: { weak: "The system shall run for hours.", strong: "The system shall run for 8 hours." },
  noMeasure: { weak: "The system shall be accurate.", strong: "The system shall be accurate to within 0.5 %." },
  users: { weak: "Users will like it.", strong: "9 out of 10 users shall complete setup in under 5 minutes." },
  usersTime: { weak: "9 out of 10 users shall like it.", strong: "9 out of 10 users shall complete setup in under 5 minutes." },
  compound: { weak: "The system shall log and upload data.", strong: "Two sentences: \"The system shall log data.\" and \"The system shall upload data.\"" },
  how: { weak: "The system must use an 802.11 wireless network.", strong: "The system must communicate over a distance of 100 feet." },
  howShort: { weak: "The system must use an 802.11 router.", strong: "The system must connect to a local network." },
  opener: { weak: "It should be quick.", strong: "The system shall respond within 200 ms." },
  // Not checkable by a tool: shown as author prompts (feasible/verifiable by test).
  testable: { weak: "The system will operate without error for 9 months.", strong: "The system will work at a pressure of 226 mmHg or less and a temperature of -46.64C or lower." },
};

// Each rule: id, property, reason(ctx) -> text | null, soft (hint only), example key.
export const RULES = [
  { id: "opener", property: "conforming", example: "opener",
    reason: (c) => (c.opener ? null : "Start with 'The system shall', 'The system must' or '9 out of 10 users'.") },
  { id: "vague", property: "unambiguous", example: "vague",
    reason: (c) => { const w = found(c.body, VAGUE); return w.length ? `Vague word: '${w[0]}'. Say how much.` : null; } },
  { id: "comparative", property: "complete", example: "comparative",
    reason: (c) => {
      const bare = found(c.body, COMPARATIVES).filter((w) => !new RegExp(`(?<![\\w-])${esc(w)}\\s+than\\s+-?\\d`, "i").test(c.body));
      return bare.length ? `Compared with nothing: '${bare[0]}'. Add 'than' and a value.` : null;
    } },
  { id: "number", property: "verifiable", example: "number",
    reason: (c) => (c.nums.length === 0 && found(c.body, SURE_UNITS).length ? "Has a unit but no number." : null) },
  { id: "unit", property: "complete", example: "unit",
    reason: (c) => (c.nums.some((m) => !m.unit) && !c.nums.some((m) => m.unit) ? "Needs a unit." : null) },
  { id: "noMeasure", property: "verifiable", example: "noMeasure",
    reason: (c) => {
      if (c.opener === "users") return null;
      return c.nums.length === 0 && !found(c.body, SURE_UNITS).length && c.body.trim() ? "Needs a number and a unit." : null;
    } },
  { id: "usersTime", property: "verifiable", example: "usersTime",
    reason: (c) => (c.opener === "users" && !c.nums.some((m) => m.unit && TIME_UNITS.includes(m.unit)) ? "Name a task and a time ('...complete setup in under 5 minutes')." : null) },
  { id: "compound", property: "singular", example: "compound",
    reason: (c) => {
      const modals = (c.text.match(/\b(shall|must)\b/gi) || []).length;
      if (modals > 1) return "Two requirements in one sentence. Split it.";
      for (const m of c.body.matchAll(/\b([a-z]+)\s+(and|or)\s+([a-z]+)\b/gi)) {
        if (VERBS.includes(m[1].toLowerCase()) && VERBS.includes(m[3].toLowerCase())) return "Two requirements in one sentence. Split it.";
      }
      return null;
    } },
  { id: "andOr", property: "singular", soft: true, example: "compound",
    reason: (c) => {
      for (const m of c.body.matchAll(/(\S+)\s+(and|or)\s+(\S+)/gi)) if (!/\d/.test(m[1] + m[3])) return `Check that '${m[2].toLowerCase()}' joins one thing, not two requirements.`;
      return null;
    } },
  { id: "how", property: "appropriate", example: "how",
    reason: (c) => { const w = found(c.body, HOW_TERMS); return w.length ? `Names how, not what: '${w[0]}'. If it is truly mandated, it is a constraint.` : null; } },
];

// Opener the sentence starts with (case-insensitive), or null.
export function openerOf(text, openers) {
  const t = text.trim().replace(/\s+/g, " ");
  const o = openers.find((x) => t.toLowerCase().startsWith(x.text.toLowerCase()));
  return o ? { id: o.id, rest: t.slice(o.text.length) } : null;
}
export { measures };
