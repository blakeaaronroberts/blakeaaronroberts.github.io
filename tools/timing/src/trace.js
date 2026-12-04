// E3.6: a simulator trace (trace/0.1) as a WaveDrom value, so the Timing Diagram can open what the simulator played. DOM-free.
//
//   fromTrace(trace, { signals, outputs })  -> { signal: [{ name, wave }, ...], head? }
//   traceSignals(trace, { outputs })        -> the signal names a trace gives lanes to by default
//
// One character a trace step (a step's duration is not drawn: every step is one step wide). Levels 0 and 1 stay, X and Z
// become x and z, any other value x; a level equal to the step before is written as a dot. A word bit (`sum.0`) is its
// own lane (word lanes are a later batch). Element outputs (`U1.Q`, which only repeat the net they drive) are left out
// unless `outputs: true`; `signals` picks and orders the lanes by name. Step labels go to the head's tock row, one per
// step: a space in a label becomes "_" (the row is split on spaces) and an unlabelled step shows its number. A single
// step gets no head, since a lone label could not be told from a number.

const LEVEL = { 0: "0", 1: "1", X: "x", Z: "z" };

/** True for an element output such as `U1.Q` or `U1.S_0`; false for a net and for a bit net such as `sum.0`. */
const isOutput = (name) => name.includes(".") && !/\.\d+$/.test(name);

/** The lanes a trace gets by default, in the trace's order: its nets and ports (and every output with `outputs: true`). */
export function traceSignals(trace, { outputs = false } = {}) {
  return (trace?.signals ?? []).filter((s) => outputs || !isOutput(s));
}

export function fromTrace(trace, { signals, outputs = false } = {}) {
  if (!trace || typeof trace !== "object" || trace.schema !== "trace/0.1") throw new Error("This is not a trace/0.1 file.");
  const steps = Array.isArray(trace.steps) ? trace.steps : [];
  if (!steps.length) throw new Error("The trace has no steps.");
  const known = new Set(trace.signals ?? []);
  for (const name of signals ?? []) if (!known.has(name)) throw new Error(`The trace has no signal "${name}".`);
  const names = signals ?? traceSignals(trace, { outputs });
  if (!names.length) throw new Error("The trace has no signals to draw.");

  const signal = names.map((name) => {
    let wave = "", prev = "";
    for (const s of steps) {
      const c = LEVEL[String(s?.values?.[name]).toUpperCase()] ?? "x";
      wave += c === prev ? "." : c;
      prev = c;
    }
    return { name, wave };
  });

  const value = { signal };
  if (steps.length > 1 && steps.some((s) => typeof s?.label === "string" && s.label.trim())) {
    value.head = { tock: steps.map((s, i) => (typeof s?.label === "string" && s.label.trim() ? s.label.trim().replace(/\s+/g, "_") : String(i))).join(" ") };
  }
  return value;
}
