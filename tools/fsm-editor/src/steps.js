// Worked steps of a machine, in the order a student does them (FSM2.6): state table, encoding, transition table, excitation
// table, K-maps, equations. Data blocks, not DOM; stepsMarkdown writes them as text. Same idea as the solver's steps.
import { kmap } from "../../shared/src/logic/model/logic/index.mjs";
import { toEquations } from "./equations.js";
import { flagText } from "./analysis.js";
import { excitationTable } from "./excitation.js";
import { stateTable, transitionTable } from "./tabled.js";
import { toFsm } from "./doc.js";
import { encode } from "../../shared/src/logic/model/fsm/fsm.mjs";

const NAMES = { binary: "Binary", gray: "Gray code", one_hot: "One-hot", user: "Chosen by hand" };

/**
 * { blocks }. options: { flipflop, kmaps (default true), unused }. Block kinds:
 *   table      { id, title, columns, rows: [[cell]] }
 *   excitation { id, title, flipflop, pins, rows: [{ state, code, inputs, next, next_code, pins }] }
 *   kmap       { id, title, name, variables, rowVariables, colVariables, rowCodes, colCodes, cells, groups, minimized }
 *   note       { id, title, text }   a K-map left out, with the reason
 *   equations  { id, title, rows: [{ name, raw, minimized }] }
 *   flags      { id, title, lines }  what is wrong with the machine, empty when nothing
 * Throws a plain sentence when the machine cannot be tabled.
 */
export function stepsOf(doc, options = {}) {
  const m = doc.machine, ff = options.flipflop ?? m.flipflop ?? "d", moore = m.kind === "moore";
  const st = stateTable(doc), tt = transitionTable(doc), ex = excitationTable(doc, ff), eqs = toEquations(doc, { flipflop: ff, unused: options.unused });
  const enc = encode(toFsm(doc));
  const blocks = [
    { id: "state-table", kind: "table", title: "State table", columns: ["State", "Code", ...(moore ? m.outputs : [])], rows: st.map((r) => [r.state, r.code, ...(moore ? m.outputs.map((n) => r.outputs[n]) : [])]) },
    { id: "encoding", kind: "table", title: `State encoding (${NAMES[enc.type] ?? enc.type}, ${enc.width} bit${enc.width === 1 ? "" : "s"})`, columns: ["State", ...enc.bits], rows: st.map((r) => [r.state, ...r.code]) },
    { id: "transition-table", kind: "table", title: "Transition table", columns: ["State", ...m.inputs, "Next", ...(moore ? [] : m.outputs)], rows: tt.rows.map((r) => [r.state, ...r.inputs, r.next, ...(moore ? [] : m.outputs.map((n) => r.outputs[n]))]) },
    { id: "excitation-table", kind: "excitation", title: `Excitation table (${ff.toUpperCase()} flip-flops)`, flipflop: ff, pins: ex.pins, rows: ex.rows.map((r) => ({ state: r.state, code: r.code, inputs: r.inputs, next: r.next, next_code: r.next_code, pins: r.pins })) },
  ];
  if (options.kmaps !== false) {
    for (const f of [...eqs.next, ...eqs.output_functions]) {
      const id = `kmap-${f.output}`, title = `K-map of ${f.output}`;
      if (f.variables.length > 4) { blocks.push({ id, kind: "note", title, text: `${f.output} has more than 4 variables (${f.variables.join(", ")}), so no K-map is drawn; the equation is found by the minimizer.` }); continue; }
      const k = kmap(f.variables, f.table);
      blocks.push({
        id, kind: "kmap", title, name: f.output, variables: f.variables, rowVariables: k.rowVariables, colVariables: k.colVariables, rowCodes: k.rowCodes, colCodes: k.colCodes,
        cells: k.cells, groups: (k.sop[0]?.groups ?? []).map((g) => ({ term: g.term, cells: g.cells })), minimized: f.minimal.sop[0],
      });
    }
  }
  blocks.push({ id: "equations", kind: "equations", title: "Equations", rows: [...eqs.next, ...eqs.output_functions].map((f) => ({ name: f.output, raw: f.sop, minimized: f.minimal.sop[0] })) });
  blocks.push({ id: "flags", kind: "flags", title: "Flags", lines: flagText(doc) });
  return { blocks };
}

const row = (cells) => `| ${cells.join(" | ")} |`;
const grid = (columns, rows) => [row(columns), row(columns.map(() => "---")), ...rows.map(row)].join("\n");

/** The steps as Markdown (a heading and a pipe table or list per block). */
export function stepsMarkdown(steps) {
  return steps.blocks.map((b) => {
    const head = `## ${b.title}\n\n`;
    if (b.kind === "table") return head + grid(b.columns, b.rows);
    if (b.kind === "excitation") return head + grid(["State", "Inputs", "Next", ...b.pins], b.rows.map((r) => [r.state, r.inputs || "-", r.next, ...b.pins.map((p) => r.pins[p])]));
    if (b.kind === "kmap") {
      const cols = b.colCodes.map((c) => c || "-");
      return `${head}Rows ${b.rowVariables.join("") || "-"}, columns ${b.colVariables.join("") || "-"}.\n\n${grid(["", ...cols], b.cells.map((r, i) => [b.rowCodes[i] || "-", ...r.map((c) => c.value)]))}\n\nGroups: ${b.groups.map((g) => g.term).join(", ") || "none"}. ${b.name} = ${b.minimized}`;
    }
    if (b.kind === "equations") return head + b.rows.map((r) => `- ${r.name} = ${r.minimized} (canonical: ${r.raw})`).join("\n");
    if (b.kind === "flags") return b.lines.length ? head + b.lines.map((l) => `- ${l}`).join("\n") : "";
    return `${head}${b.text}`;
  }).filter(Boolean).join("\n\n") + "\n";
}
