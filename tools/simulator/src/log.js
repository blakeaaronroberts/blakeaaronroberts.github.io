// The simulator's log (SIM1.1): a trace as terminal-style text lines, and the report to paste into a bug. No DOM.
// Written here from the trace; circuit-model's format.mjs prints JSON for diffs and is not used.
//
//   logLines(trace, { notSimulated, signals, match })  -> [{ kind, index, t, text }]
//   shownAt(lines, cursorIndex)                         the lines a cursor has reached
//   logText(lines)                                      the lines as one text
//   bugReport({ scenario, trace, circuit, engine, delays })  -> text
//
// `index` is the line's instant (see playback.js); header and note lines have index -1 and are always shown.
// Lines look like `t=40  U3.Q  0 -> 1`. A signal that is `element.pin` is an element's output; by default only nets
// are listed, since each output is also on a net (signals: "all" lists both).

import { instantsOf } from "./playback.js";

const isOutput = (signal) => signal.includes(".");

/** Why each element that has no simulation model says so: factual, one line each. */
export const noModelNote = ({ id, type }) => `note: ${id} (${type}) has no simulation model; nothing drives its outputs.`;

export function logLines(trace, { notSimulated = [], signals = "nets", match = "" } = {}) {
  const lines = [];
  const add = (kind, index, t, text) => lines.push({ kind, index, t, text });
  const instants = instantsOf(trace);
  const needle = match.trim().toLowerCase();
  const wanted = (s) => (signals === "all" || !isOutput(s)) && (!needle || s.toLowerCase().includes(needle));

  add("header", -1, null, `${trace.schema}  circuit ${trace.circuit}  scenario ${trace.scenario}`);
  add("header", -1, null, `${trace.signals.length} signals, ${trace.steps.length} steps, end t=${trace.end}`);
  for (const e of notSimulated) add("note", -1, null, noModelNote(e));
  for (const t of trace.forced ?? []) add("note", -1, null, `note: ${t.net} is forced from step ${t.from} to step ${t.to}.`);

  const shownSignals = instants.flatMap((i) => i.changes.map((c) => c.signal)).filter(wanted);
  const sw = Math.max(0, ...shownSignals.map((s) => s.length));
  const tw = String(Math.max(0, ...instants.map((i) => i.t))).length;
  const warnings = (step) => (trace.warnings ?? []).filter((w) => w.step === step);

  instants.forEach((inst, index) => {
    const t = inst.t;
    if (inst.stepStart) {
      const s = trace.steps[inst.step];
      add("step", index, t, `-- step ${s.index} (t=${s.start} to ${s.end})${s.label ? `  ${s.label}` : ""}`);
    }
    const mine = inst.changes.filter((c) => wanted(c.signal));
    for (const c of mine) add("change", index, t, `t=${String(t).padStart(tw)}  ${c.signal.padEnd(sw)}  ${c.prev} -> ${c.value}`);
    if (inst.stepStart && inst.changes.length === 0) add("none", index, t, `t=${String(t).padStart(tw)}  no change`);
    if (inst.stepStart) for (const w of warnings(inst.step)) add("warning", index, t, `warning: ${w.kind} in step ${w.step}: ${w.signals.join(", ")}${w.message ? `: ${w.message}` : ""}`);
  });
  if (instants.length) add("end", instants.length - 1, trace.end, `-- end of run at t=${trace.end}`);
  return lines;
}

/** The lines a cursor has reached: the header and notes, and every instant up to the cursor (-1: before the run). */
export const shownAt = (lines, cursor) => lines.filter((l) => l.index <= cursor);

export const logText = (lines) => lines.map((l) => l.text).join("\n") + (lines.length ? "\n" : "");

/**
 * What to paste into a bug report: the scenario and the trace it gave, as two JSON blocks under a short header. The
 * circuit follows when given, since the pair cannot be replayed without it.
 */
export function bugReport({ scenario, trace, circuit, engine, delays = false }) {
  const head = [`simulator report: scenario ${scenario?.id ?? "?"}, circuit ${trace?.circuit ?? scenario?.circuit ?? "?"}`,
    `unit delays: ${delays ? "on" : "off"}`, ...(engine ? [`engine: ${engine}`] : [])];
  const block = (name, value) => `${name}:\n${JSON.stringify(value, null, 2)}`;
  return [head.join("\n"), block("scenario", scenario), block("trace", trace), ...(circuit ? [block("circuit", circuit)] : [])].join("\n\n") + "\n";
}

/** One plain line on which element types in this circuit have no simulation model (from describe().notSimulated), with counts. */
export function coverageText(notSimulated = []) {
  if (!notSimulated.length) return "Every element in this circuit simulates.";
  const count = new Map();
  for (const e of notSimulated) count.set(e.type, (count.get(e.type) ?? 0) + 1);
  const list = [...count].sort((a, b) => a[0].localeCompare(b[0])).map(([type, n]) => `${type} (${n})`).join(", ");
  return `Not simulated: ${list}. Nothing drives their outputs.`;
}
