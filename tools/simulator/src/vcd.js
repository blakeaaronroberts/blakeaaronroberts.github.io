// WAVE1: a simulator trace/0.1 as VCD text, a file other waveform viewers read (the Surfer plan was dropped, WAVE2). Pure, no DOM; not used by the pane.
//
//   traceToVcd(trace) -> string
//
// One 1-bit wire per signal (per-bit signals, as the trace has them), every signal x before the first change, changes in
// time order. The trace's times have no unit: they are written as ns, or as ps (times x 1000) when any time is fractional.

const LEVEL = { 0: "0", 1: "1", X: "x", Z: "z" };
const ID_FIRST = 33, ID_RANGE = 94;   // printable ASCII "!" to "~"

/** The n-th short identifier: "!", then '"', ... then two characters once 94 are used. */
function idOf(n) {
  let s = "";
  do { s = String.fromCharCode(ID_FIRST + (n % ID_RANGE)) + s; n = Math.floor(n / ID_RANGE) - 1; } while (n >= 0);
  return s;
}

/** A trace/0.1 as VCD text. Throws for anything else. */
export function traceToVcd(trace) {
  if (!trace || typeof trace !== "object" || trace.schema !== "trace/0.1" || !Array.isArray(trace.signals)) throw new Error("This is not a trace/0.1 file.");
  const changes = Array.isArray(trace.changes) ? trace.changes : [];
  const times = [...changes.map((c) => c.t), Number(trace.end) || 0];
  const fractional = times.some((t) => !Number.isInteger(t));
  const scale = fractional ? 1000 : 1, unit = fractional ? "ps" : "ns";
  const at = (t) => Math.round(t * scale);
  const ids = new Map(trace.signals.map((s, i) => [s, idOf(i)]));

  const out = ["$date", "  trace/0.1 export", "$end", "$version", "  site simulator", "$end", `$timescale 1 ${unit} $end`, "$scope module trace $end"];
  for (const [name, id] of ids) out.push(`$var wire 1 ${id} ${String(name).replace(/\s+/g, "_")} $end`);
  out.push("$upscope $end", "$enddefinitions $end", "$dumpvars");
  for (const id of ids.values()) out.push(`x${id}`);
  out.push("$end");

  let now = -1;
  for (const c of [...changes].sort((a, b) => a.t - b.t)) {   // stable: equal times keep the trace's order
    const id = ids.get(c.signal);
    if (id === undefined) continue;
    if (at(c.t) !== now) { now = at(c.t); out.push(`#${now}`); }
    out.push(`${LEVEL[String(c.value).toUpperCase()] ?? "x"}${id}`);
  }
  const end = at(Number(trace.end) || 0);
  if (end > now) out.push(`#${end}`);
  return out.join("\n") + "\n";
}
