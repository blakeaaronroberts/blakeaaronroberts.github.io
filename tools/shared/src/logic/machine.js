// WB1.2: a clocked circuit read as a state machine, as data for the views. No DOM.
// The derivation is circuit-model's circuitToFsm (pinned in ./model, tag in MANIFEST.json); this file only reshapes its result:
// plain refusal text, the state table, the equations (with the don't-care switch, D5), the verdict sentences, and the downloads.

import { S, fill } from "./strings.js";
import { circuitToFsm } from "./model/analyze/sequential.mjs";
import { toTable, combinations } from "./model/fsm/fsm.mjs";
import { fromTable } from "./model/logic/index.mjs";
import { formsOf } from "./forms.js";

export const STORAGE_NAMES = S.machine.storage;

/** Most inputs for which the state table is one row per state with a column per input combination. */
export const WIDE_TABLE_INPUTS = 4;
/** Most reachable states for which the diagram is drawn (WB1.3). */
export const DIAGRAM_STATES = 16;

const REFUSALS = {
  latch: S.machine.latch,
  loop: S.machine.latch,
  word_storage: S.machine.word,
  word_pins: S.machine.word,
  two_clocks: S.machine.clocks,
  derived_clock: S.machine.clocks,
  mixed_edges: S.machine.clocks,
};
const sentence = (s) => { const t = String(s).trim(); return `${t.charAt(0).toUpperCase()}${t.slice(1)}${/[.!?]$/.test(t) ? "" : "."}`; };

/** The plain message for a circuit that could not be read as a state machine, or null when it was. */
export function refusalText(machine) {
  if (!machine || machine.verdict.stateMachine) return null;
  const why = machine.verdict.reasons[0];
  if (!why) return S.machine.unreadable;
  const base = REFUSALS[why.kind] ?? sentence(why.message);
  return why.element && REFUSALS[why.kind] ? fill(S.machine.element, { base, element: why.element }) : base;
}

/**
 * Read a circuit as a state machine. Never throws. `start` is the chosen start code when there is no reset (D2); a code of the
 * wrong length is ignored. Returns the model's result, with `refusal` (text or null) and `unreachable` (codes) added.
 */
export function readMachine(circuit, { start } = {}) {
  let m;
  try { m = circuitToFsm(circuit, start ? { start } : {}); } catch (e) { m = null; }
  if (m && !m.verdict.stateMachine && start && m.verdict.reasons.some((x) => x.kind === "bad_start")) {
    try { m = circuitToFsm(circuit); } catch (e) { m = null; }
  }
  if (!m) return { verdict: { stateMachine: false, reasons: [{ kind: "invalid", message: S.machine.unreadableReason }] }, refusal: S.machine.unreadable };
  return { ...m, refusal: refusalText(m), unreachable: (m.report?.unreachable ?? []).map((u) => u.code) };
}

/** The display name of a stand-in variable, input or output (the circuit's own label). */
export const shownName = (m, id) => m.names?.[id] ?? id;

/** Rows for the "State bits" table: variable, element, type, label. */
export const stateBits = (m) => m.storage.map((s) => ({ variable: s.variable, element: s.element, type: STORAGE_NAMES[s.type] ?? s.type.replace(/_/g, " "), label: s.label }));

/** The id of the state with a code. */
export const stateOfCode = (m, code) => Object.entries(m.fsm.encoding.codes).find(([, c]) => c === code)?.[0] ?? `S${code}`;

/** "Moore machine: ..." or "Mealy machine: ..." with the evidence. */
export function kindText(m) {
  if (m.kind === "moore") return S.machine.moore;
  const w = m.report.mealy;
  return w ? fill(S.machine.mealyWitness, { output: shownName(m, w.output), input: shownName(m, w.input), state: stateOfCode(m, w.state) }) : S.machine.mealy;
}

/** The reset sentence, or null when there is none (the page then offers the start state to choose). */
export function resetText(m) {
  const r = m.reset;
  if (r.kind === "sync") return fill(S.machine.syncReset, { input: shownName(m, r.input), code: r.code });
  if (r.kind === "async") return fill(S.machine.asyncReset, { pins: r.pins.join(", "), code: r.code });
  return null;
}

/**
 * The state table. Up to WIDE_TABLE_INPUTS inputs: one row per state, a column per input combination (`combos`), each cell the next
 * state (Moore) or `next / outputs` (Mealy). Above that: one row per state and combination. Outputs are in `outputs` (Moore: per state).
 */
export function stateTable(m) {
  const t = toTable(m.fsm);
  const inputs = m.fsm.inputs.map((id) => ({ id, shown: shownName(m, id) }));
  const outputs = m.fsm.outputs.map((id) => ({ id, shown: shownName(m, id) }));
  const mealy = m.kind === "mealy";
  const levels = (o) => m.fsm.outputs.map((n) => o[n]).join("");
  const wide = inputs.length > WIDE_TABLE_INPUTS;
  const states = m.fsm.states.map((s) => ({ id: s.id, code: t.codes[s.id], outputs: mealy ? null : m.fsm.outputs.map((n) => s.outputs[n]) }));
  const cell = (r) => ({ combo: r.inputs, next: r.next, nextCode: r.next_code, outputs: mealy ? m.fsm.outputs.map((n) => r.outputs[n]) : null });
  const combos = combinations(inputs.length);
  const rows = wide
    ? t.rows.map((r) => ({ state: r.state, code: r.code, ...cell(r) }))
    : states.map((s) => ({ state: s.id, code: s.code, outputs: s.outputs, cells: combos.map((c) => cell(t.rows.find((r) => r.state === s.id && r.inputs === c))) }));
  return { inputs, outputs, bits: t.bits, kind: m.kind, wide, combos, states, rows, levels };
}

/** A cell as text: the next state, with the outputs after a slash for a Mealy machine. */
export const cellText = (c) => (c.outputs ? `${c.next} / ${c.outputs.join("")}` : c.next);

/** The function with every row of an unreachable code a don't care (D5). Rows of the first `w` variables are the state code. */
function withDontCares(fn, w, unreachable) {
  const dead = new Set(unreachable);
  const table = [...fn.table].map((ch, r) => (dead.has(r.toString(2).padStart(fn.variables.length, "0").slice(0, w)) ? "-" : ch)).join("");
  return table === fn.table ? fn : fromTable({ id: fn.id, variables: fn.variables, table, title: fn.title, output: fn.output });
}

/**
 * The equations, in three sections. Each entry is { section, name (plain), heading, fn, forms }.
 * options.dontCare: make the rows of unreachable codes don't cares (D5); otherwise they keep the circuit's real values.
 * A D flip-flop's excitation equation equals its next-state equation, so it is listed once (the second, equal one is left out).
 */
export function equationsOf(m, { dontCare = false } = {}) {
  const w = m.storage.length;
  const fix = (fn) => (dontCare && m.unreachable.length ? withDontCares(fn, w, m.unreachable) : fn);
  const out = [];
  const nextOf = new Map(m.equations.next.map((f) => [f.output, f]));
  for (const f of m.equations.next) {
    const bit = f.output.replace(/_next$/, "");
    const s = m.storage.find((x) => x.variable === bit);
    out.push({ section: "next", tex: `${bit[0]}_{${bit.slice(1)}}^{+}`, name: `${bit}+`, heading: fill(S.machine.nextHeading, { bit, label: s.label }), fn: fix(f) });
  }
  for (const x of m.excitation) {
    const twin = nextOf.get(`${x.bit}_next`);
    if (x.pin === "D" && twin && twin.table === x.function.table) continue;
    const s = m.storage.find((y) => y.variable === x.bit);
    out.push({ section: "excitation", tex: `${x.pin.length === 1 ? x.pin : `\\mathrm{${x.pin}}`}_{${x.bit.slice(1)}}`, name: `${x.pin}(${x.bit})`, heading: fill(S.machine.excitationHeading, { pin: x.pin, label: s.label, element: x.element }), fn: fix(x.function) });
  }
  for (const f of m.equations.output_functions) out.push({ section: "output", name: f.output, heading: shownName(m, f.output), fn: fix(f) });
  return out.map((e) => ({ ...e, forms: { ...formsOf(e.fn, e.name), ...(e.tex ? { tex: e.tex } : {}) } }));
}

export const SECTIONS = S.machine.sections;

/** The fsm file, as text. */
export const fsmText = (m) => JSON.stringify(m.fsm, null, 2) + "\n";

const esc = (s) => String(s).replace(/\|/g, "\\|");

/** Markdown for the whole machine: verdict, state bits, start and reset, state table and equations. */
export function machineMarkdown(m, { title = "", dontCare = false } = {}) {
  const out = [`# ${title || "State machine"}`, "", "**Verdict:** sequential: a state machine.", "", kindText(m), ""];
  out.push(`Clock ${m.clock.port}, ${m.clock.edge} edge.`, "");
  out.push("## State bits", "", "| Variable | Element | Type | Label |", "|:-:|:-:|:-:|:-:|");
  for (const b of stateBits(m)) out.push(`| ${[b.variable, b.element, b.type, b.label].map(esc).join(" | ")} |`);
  out.push("", "## Start state", "", resetText(m) ?? `No reset found. Start state: ${m.reset.code}.`, "");
  if (m.unreachable.length) out.push(`Codes ${m.unreachable.join(", ")} cannot be reached from ${m.reset.code}.`, "");
  const t = stateTable(m);
  out.push("## State table", "");
  if (t.wide) {
    const heads = ["Present state", "Code", ...t.inputs.map((c) => c.shown), "Next state", ...(t.kind === "mealy" ? t.outputs.map((c) => c.shown) : [])];
    out.push(`| ${heads.map(esc).join(" | ")} |`, `|${heads.map(() => ":-:").join("|")}|`);
    for (const r of t.rows) out.push(`| ${[r.state, r.code, ...r.combo.split(""), r.next, ...(r.outputs ?? [])].join(" | ")} |`);
  } else {
    const heads = ["Present state", "Code", ...t.combos.map((c) => (c ? `${t.inputs.map((i) => i.shown).join("")} = ${c}` : "no inputs")), ...(t.kind === "moore" ? t.outputs.map((c) => c.shown) : [])];
    out.push(`| ${heads.map(esc).join(" | ")} |`, `|${heads.map(() => ":-:").join("|")}|`);
    for (const r of t.rows) out.push(`| ${[r.state, r.code, ...r.cells.map(cellText), ...(r.outputs ?? [])].join(" | ")} |`);
  }
  out.push("");
  let last = "";
  for (const e of equationsOf(m, { dontCare })) {
    if (e.section !== last) { out.push(`## ${SECTIONS[e.section]}`, ""); last = e.section; }
    out.push(e.forms.error ? `- ${e.heading}: ${e.forms.error}` : `- ${e.heading}: minimal SOP \`${e.forms.minimal.sop[0].text}\`, minimal POS \`${e.forms.minimal.pos[0].text}\``);
  }
  return out.join("\n") + "\n";
}
