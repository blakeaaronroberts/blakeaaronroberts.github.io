// Port labels for imported SystemVerilog. No DOM. The pinned importer gives a port no label; runImport (svjob.js) fills
// it here, as the TeX the editor already draws ($...$). Only `label` changes: ids, nets and connections keep the SV names.
//
//   c_out -> $C_{out}$     a -> $A$     sum -> $SUM$     a_b_c -> $A_{b,c}$
//
// - Before the first underscore: upper case, in maths italic.
// - After it: one lower-case italic subscript; further underscores separate its parts with commas (never nested).
// - Digits are ordinary characters (a0 -> $A0$, c_in2 -> $C_{in2}$), also for the bits of a vector.
// - Leading, trailing and doubled underscores are dropped.
// - An escaped identifier loses its backslash. A name with anything but letters, digits and _ gets no label (the pinned
//   importer refuses such a name anyway).

/** The TeX label for a SystemVerilog name, or null if it cannot be made. */
export function svPortLabel(name) {
  const s = String(name ?? "").trim().replace(/^\\/, "");
  if (!/^[A-Za-z0-9_]+$/.test(s)) return null;
  const [head, ...rest] = s.split("_").filter(Boolean);
  if (head === undefined) return null;
  const base = head.toUpperCase();
  return rest.length ? `$${base}_{${rest.join(",").toLowerCase()}}$` : `$${base}$`;
}

const labelPorts = (ports) => ports.map((p) => {
  const label = p && !p.label ? svPortLabel(p.id) : null;
  return label ? { ...p, label } : p;
});
const labelBody = (body) => (Array.isArray(body?.ports) ? { ...body, ports: labelPorts(body.ports) } : body);

/** An imported circuit with a label on every port that has none, in the top level and in every module. Not mutated. */
export function labelSvPorts(circuit) {
  if (!circuit || typeof circuit !== "object") return circuit;
  const out = labelBody(circuit);
  if (!out.modules) return out;
  return { ...out, modules: Object.fromEntries(Object.entries(out.modules).map(([name, body]) => [name, labelBody(body)])) };
}

/**
 * A port's label where it names a signal (timing diagrams, node lists), or undefined to use the port's id: a label made
 * here is only how the id is drawn, so the signal keeps the SystemVerilog name. A label that is just the id between
 * dollars ($A$ on port A, as hand-drawn figures have it) still counts as the signal's name.
 */
export function namingLabel(port) {
  const label = port?.label;
  return label && label === svPortLabel(port.id) && label !== `$${port.id}$` ? undefined : label;
}

/**
 * W3: the TeX (no dollars) every view draws a signal's name with: the truth table, the Timing Diagram, the K-map and the
 * node lists. A name already written as TeX ($C_{in}$) is kept; any other name follows svPortLabel (c_out -> C_{out});
 * a name svPortLabel cannot make (spaces, punctuation) is set as upright text. The name itself never changes.
 */
export function signalTex(name) {
  const s = String(name ?? "").trim();
  const whole = /^\$([^$]+)\$$/.exec(s);
  if (whole) return whole[1].trim();
  const label = svPortLabel(s);
  if (label) return label.slice(1, -1);
  const special = { "\\": "\\textbackslash{}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}" };
  return `\\text{${s.replace(/[\\{}$&#^_%~]/g, (c) => special[c] ?? `\\${c}`)}}`;
}
