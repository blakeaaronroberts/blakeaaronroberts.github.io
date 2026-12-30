// Rules for the live requirement checker (ER6.2). DOM-free. Property ids follow ISO/IEC/IEEE 29148:2018 (see model.js).
// Every rule is a hint: it never blocks and never proves a property. Weak/strong examples reuse the pairs approved in
// docs/inbox/engineering_requirements.md (the old "Spot the flaw" pairs) plus plan examples (unapproved wording).
import { EXAMPLES, REASON, fill } from "./strings.js";
/** Words that cannot be measured. */
export const VAGUE = ["big", "small", "fast", "slow", "cheap", "long distance", "long distances", "better", "closer", "easy", "user-friendly", "robust", "quickly", "efficient"];
/** Comparisons that need something to compare with. */
export const COMPARATIVES = ["bigger", "smaller", "faster", "slower", "cheaper", "better", "closer", "larger", "lighter", "heavier", "longer", "shorter"];
/** Names of parts and methods: they say how, not what. */
export const HOW_TERMS = ["802.11", "802.15", "wireless network", "router", "bluetooth", "wifi", "wi-fi", "usb", "arduino", "python", "sql"];
// Unit words the checker accepts after a number. "x" is a separator, not a unit.
export const UNITS = ["ms", "s", "sec", "second", "seconds", "min", "minute", "minutes", "h", "hr", "hour", "hours", "day", "days", "hz", "khz", "mhz", "ghz", "w", "mw", "kw", "v", "mv", "a", "ma", "in", "inch", "inches", "ft", "foot", "feet", "m", "cm", "mm", "km", "kg", "g", "lb", "lbs", "db", "mmhg", "c", "f", "k", "°c", "°f", "%", "percent", "b", "kb", "mb", "gb", "bit", "bits", "byte", "bytes", "bps", "kbps", "mbps", "users", "cycles", "times", "'", '"'];
// Unit words that cannot be an everyday word, so a bare one means "unit without a number".
export const SURE_UNITS = ["seconds", "minutes", "hours", "feet", "inches", "volts", "watts", "hertz", "percent", "ms"];
/** Units that make a number a time. */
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

export { EXAMPLES };

// Each rule: id, property, reason(ctx) -> text | null, soft (hint only), example key.
export const RULES = [
  { id: "opener", property: "conforming", example: "opener",
    reason: (c) => (c.opener ? null : REASON.opener) },
  { id: "vague", property: "unambiguous", example: "vague",
    reason: (c) => { const w = found(c.body, VAGUE); return w.length ? fill(REASON.vague, { word: w[0] }) : null; } },
  { id: "comparative", property: "complete", example: "comparative",
    reason: (c) => {
      const bare = found(c.body, COMPARATIVES).filter((w) => !new RegExp(`(?<![\\w-])${esc(w)}\\s+than\\s+-?\\d`, "i").test(c.body));
      return bare.length ? fill(REASON.comparative, { word: bare[0] }) : null;
    } },
  { id: "number", property: "verifiable", example: "number",
    reason: (c) => (c.nums.length === 0 && found(c.body, SURE_UNITS).length ? REASON.number : null) },
  { id: "unit", property: "complete", example: "unit",
    reason: (c) => (c.nums.some((m) => !m.unit) && !c.nums.some((m) => m.unit) ? REASON.unit : null) },
  { id: "noMeasure", property: "verifiable", example: "noMeasure",
    reason: (c) => {
      if (c.opener === "users") return null;
      return c.nums.length === 0 && !found(c.body, SURE_UNITS).length && c.body.trim() ? REASON.noMeasure : null;
    } },
  { id: "usersTime", property: "verifiable", example: "usersTime",
    reason: (c) => (c.opener === "users" && !c.nums.some((m) => m.unit && TIME_UNITS.includes(m.unit)) ? REASON.usersTime : null) },
  { id: "compound", property: "singular", example: "compound",
    reason: (c) => {
      const modals = (c.text.match(/\b(shall|must)\b/gi) || []).length;
      if (modals > 1) return REASON.compound;
      for (const m of c.body.matchAll(/\b([a-z]+)\s+(and|or)\s+([a-z]+)\b/gi)) {
        if (VERBS.includes(m[1].toLowerCase()) && VERBS.includes(m[3].toLowerCase())) return REASON.compound;
      }
      return null;
    } },
  { id: "andOr", property: "singular", soft: true, example: "compound",
    reason: (c) => {
      for (const m of c.body.matchAll(/(\S+)\s+(and|or)\s+(\S+)/gi)) if (!/\d/.test(m[1] + m[3])) return fill(REASON.andOr, { word: m[2].toLowerCase() });
      return null;
    } },
  { id: "how", property: "appropriate", example: "how",
    reason: (c) => { const w = found(c.body, HOW_TERMS); return w.length ? fill(REASON.how, { word: w[0] }) : null; } },
];

// Opener the sentence starts with (case-insensitive), or null.
export function openerOf(text, openers) {
  const t = text.trim().replace(/\s+/g, " ");
  const o = openers.find((x) => t.toLowerCase().startsWith(x.text.toLowerCase()));
  return o ? { id: o.id, rest: t.slice(o.text.length) } : null;
}
export { measures };
