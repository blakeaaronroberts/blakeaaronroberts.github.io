// L2.3: adder delays (ripple, block lookahead, prefix) and a critical-path calculator. No DOM.
// Delays are in any one unit (the page says ps); the formulas are the usual ones for these three adders.

const ceilLog2 = (n) => Math.ceil(Math.log2(n));

/** Ripple carry: the carry passes through every full adder, so N x tFA. */
export const rippleDelay = ({ n, tFA }) => n * tFA;
/** Block lookahead: bit generate and propagate, block generate and propagate, a carry through each other block, then the last block ripples. */
export const claDelay = ({ n, k, tpg, tpgBlock, tAndOr, tFA }) => tpg + tpgBlock + (Math.ceil(n / k) - 1) * tAndOr + k * tFA;
/** Prefix: bit generate and propagate, log2(N) prefix levels, then the sum XOR. */
export const prefixDelay = ({ n, tpg, tPrefix, tXor }) => tpg + ceilLog2(n) * tPrefix + tXor;

/** The three delays, the fastest, and the working as steps ({ key, params }). */
export function compareAdders(p) {
  const ripple = rippleDelay(p), cla = claDelay(p), prefix = prefixDelay(p);
  const fastest = [["ripple", ripple], ["cla", cla], ["prefix", prefix]].reduce((a, b) => (b[1] < a[1] ? b : a))[0];
  return {
    ripple, cla, prefix, fastest,
    steps: [
      { key: "ripple", params: { n: p.n, tFA: p.tFA, total: ripple } },
      { key: "cla", params: { n: p.n, k: p.k, blocks: Math.ceil(p.n / p.k), tpg: p.tpg, tpgBlock: p.tpgBlock, tAndOr: p.tAndOr, tFA: p.tFA, total: cla } },
      { key: "prefix", params: { n: p.n, levels: ceilLog2(p.n), tpg: p.tpg, tPrefix: p.tPrefix, tXor: p.tXor, total: prefix } },
    ],
  };
}

/** The same comparison for several widths (k kept at most N). */
export const sweep = (p, widths) => widths.map((n) => ({ n, ...compareAdders({ ...p, n, k: Math.min(p.k, n) }) }));

const FIELDS = ["n", "k", "tFA", "tpg", "tpgBlock", "tAndOr", "tPrefix", "tXor"];
/** Text fields to numbers: { n, k, ... } or { error: key }. n and k are whole, n >= 2, k <= n; delays are 0 or more. */
export function readNumbers(raw) {
  const out = {};
  for (const f of FIELDS) {
    const t = String(raw[f] ?? "").trim();
    const v = t === "" ? NaN : Number(t);
    if (!Number.isFinite(v)) return { error: "notNumber", field: f };
    if (v < 0) return { error: "negative", field: f };
    out[f] = v;
  }
  if (!Number.isInteger(out.n) || out.n < 2) return { error: "badWidth", field: "n" };
  if (!Number.isInteger(out.k) || out.k < 1 || out.k > out.n) return { error: "badBlock", field: "k" };
  return out;
}

/**
 * Longest and shortest path through gates. One gate per line: `name delay: input input ...`.
 * A name that is no gate is a primary input, arriving at 0. Returns { empty } for no text, { error, line? } or
 * { nodes: [{ name, delay, inputs, late, early, from }], inputs, output, longest, shortest, path }.
 * `late` is the longest arrival (setup, critical path); `early` the shortest (hold, contamination delay).
 * The output is the gate with the largest `late` (the first of equals).
 */
export function criticalPath(text) {
  const lines = String(text ?? "").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  if (!lines.length) return { empty: true };
  const gates = new Map();
  for (const line of lines) {
    const m = /^([A-Za-z_][\w]*)\s+([0-9]*\.?[0-9]+)\s*:\s*(.*)$/.exec(line);
    if (!m) return { error: /^[A-Za-z_]\w*\s+\S+\s*:/.test(line) ? "badDelay" : "badLine", line };
    if (gates.has(m[1])) return { error: "duplicate", line: m[1] };
    const inputs = m[3].split(/[\s,]+/).filter(Boolean);
    if (!inputs.length) return { error: "noInputs", line: m[1] };
    gates.set(m[1], { name: m[1], delay: Number(m[2]), inputs });
  }
  const primary = [];
  for (const g of gates.values()) for (const i of g.inputs) if (!gates.has(i) && !primary.includes(i)) primary.push(i);
  const done = new Map(), busy = new Set();
  const visit = (name) => {
    if (!gates.has(name)) return { late: 0, early: 0, from: null };
    if (done.has(name)) return done.get(name);
    if (busy.has(name)) return null;
    busy.add(name);
    const g = gates.get(name);
    let late = -1, early = Infinity, from = null;
    for (const i of g.inputs) {
      const r = visit(i);
      if (!r) return null;
      if (r.late > late) { late = r.late; from = i; }
      if (r.early < early) early = r.early;
    }
    busy.delete(name);
    const res = { late: late + g.delay, early: early + g.delay, from };
    done.set(name, res);
    return res;
  };
  for (const name of gates.keys()) if (!visit(name)) return { error: "cycle" };
  const nodes = [...gates.values()].map((g) => ({ ...g, ...done.get(g.name) }));
  const out = nodes.reduce((a, b) => (b.late > a.late ? b : a));
  const path = [];
  for (let at = out.name; gates.has(at); at = done.get(at).from) path.unshift(at);
  // The shortest path ends at the same gate: the least early arrival there is the shortest way to it.
  return { nodes, inputs: primary, output: out.name, longest: out.late, shortest: out.early, path };
}
