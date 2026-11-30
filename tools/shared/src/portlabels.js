// Port labels where a person reads a circuit's signals. No DOM. The Schematic Editor's full rule is names.js; this is the
// part a module without the editor needs: a saved circuit file's port labels and net labels, in the same order of
// preference (a label someone gave the port, the label on its net, the label an import made). Code keeps the real names.

import { namingLabel } from "./svlabels.js";

/** A label as plain text, for a text field or a list that cannot draw TeX: "$C_{out}$" -> "C_out", "\text{carry}" -> "carry". */
export function plainLabel(text) {
  return String(text ?? "")
    .replace(/\\(?:text|mathrm|mathit|mathbf|operatorname)\{([^{}]*)\}/g, "$1")
    .replace(/\\overline\{([^{}]*)\}/g, "$1'")
    .replace(/\$/g, "")
    .replace(/([_^])\{([^{}]*)\}/g, "$1$2")
    .replace(/\\([A-Za-z]+)/g, "$1")
    .replace(/[{}\\]/g, "")
    .trim();
}

/** A label as TeX: what is between its dollar signs, else upright text. */
const labelTex = (label) => /^\$([^$]+)\$$/.exec(label)?.[1] ?? `\\text{${label.replace(/[\\{}$&#%^~_]/g, (c) => (c === "_" ? "\\_" : ""))}}`;

const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);

/** The first net label on a wire that reaches a port, directly or through junctions. */
function netLabel(circuit, labels, id) {
  const seen = new Set([id]), todo = [id];
  while (todo.length) {
    const at = todo.pop();
    for (const w of circuit.wires ?? []) {
      if (w.from !== at && w.to !== at) continue;
      if (typeof labels[w.id] === "string" && labels[w.id].trim()) return labels[w.id].trim();
      const other = w.from === at ? w.to : w.from;
      if (typeof other === "string" && !other.includes(".") && !seen.has(other)) { seen.add(other); todo.push(other); }
    }
  }
  return "";
}

/** { portId: { text, tex } } for the ports of a parsed circuit file that have a label to be shown by. */
export function portLabels(circuit) {
  const data = isObject(circuit?.annotations) ? Object.assign({}, ...Object.values(circuit.annotations).filter(isObject)) : circuit?.groups;
  const wires = data?.wire_labels ?? {}, out = {};
  for (const p of circuit?.ports ?? []) {
    const label = namingLabel(p) || netLabel(circuit, wires, p.id) || p.label;
    const text = plainLabel(label);
    if (text) out[p.id] = { text, tex: labelTex(label) };
  }
  return out;
}
