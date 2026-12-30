// The tables of a machine, as LaTeX. The rows are the transition table's (tabled.js): the ones the suite's toTable gives for
// the same fsm/0.1, and "-" where the state's don't cares leave the next state open. No DOM.
import { encode } from "../../shared/src/logic/model/fsm/fsm.mjs";
import { problems, toFsm } from "./doc.js";
import { transitionTable } from "./tabled.js";

/** Text for a LaTeX cell: names and bits as written, TeX's special characters escaped. */
export const cell = (s) => String(s).replace(/[\\{}#%&_^~$]/g, (c) => (c === "\\" ? "\\textbackslash{}" : c === "~" ? "\\textasciitilde{}" : c === "^" ? "\\textasciicircum{}" : `\\${c}`));

const tabular = (head, rows) => `\\begin{tabular}{${"c".repeat(head.length)}}\n\\hline\n${head.map(cell).join(" & ")} \\\\\n\\hline\n${rows.map((r) => `${r.map(cell).join(" & ")} \\\\`).join("\n")}\n\\hline\n\\end{tabular}`;

/**
 * The machine's tables: { codes: { head, rows }, transitions: { head, rows } }. A Moore machine's outputs sit in the state table,
 * a Mealy machine's in the transition table. Throws the first problem when the machine is not complete.
 */
export function tablesOf(doc) {
  const bad = problems(doc);
  if (bad.length) throw new Error(bad[0]);
  const fsm = toFsm(doc), enc = encode(fsm), t = transitionTable(doc), moore = fsm.kind === "moore";
  const levels = (o) => fsm.outputs.map((n) => o?.[n] ?? "-");
  return {
    codes: {
      head: ["State", ...enc.bits, ...(moore ? fsm.outputs : [])],
      rows: fsm.states.map((s) => [s.id, ...[...enc.codes[s.id]], ...(moore ? levels(s.outputs) : [])]),
    },
    transitions: {
      head: ["State", ...enc.bits, ...fsm.inputs, "Next", ...enc.bits.map((b) => `${b}+`), ...(moore ? [] : fsm.outputs)],
      rows: t.rows.map((r) => [r.state, ...[...r.code], ...[...r.inputs], r.next, ...[...r.next_code], ...(moore ? [] : levels(r.outputs))]),
    },
  };
}

/** The two tables as LaTeX (state encoding, state transitions), without the figure. */
export function tablesLatex(doc) {
  const t = tablesOf(doc);
  return [
    `\\begin{table}\n\\centering\n\\caption{State encoding}\n${tabular(t.codes.head, t.codes.rows)}\n\\end{table}`,
    `\\begin{table}\n\\centering\n\\caption{State transitions}\n${tabular(t.transitions.head, t.transitions.rows)}\n\\end{table}`,
  ].join("\n\n") + "\n";
}

/** The LaTeX of the machine: the figure, the state table, the transition table. `stem` names the exported picture. */
export function latexOf(doc, stem) {
  return `\\includegraphics{${stem}}\n\n${tablesLatex(doc)}`;
}
