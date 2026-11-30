// W3 (Blake, 2026-11-29): "The label should always supersede the node name when generating anything for the user."
// One naming rule for every view: the TeX a signal is drawn with is, in order, a label edited in the Timing Diagram
// (saved in the design as groups.signal_labels), the label of its port (drawn as the canvas draws labels), or, for an
// unlabelled net, the naming rule (svlabels.js signalTex). Code and data files keep the real names. No DOM.

import { texOf } from "./labels.js";
import { namingLabel, signalTex } from "../../shared/src/svlabels.js";
import { deriveNets, wiresForRefs } from "./doc.js";
import { namedNetNames } from "./demo.js";

/** A signal's edited label, or "". */
export function editedLabel(doc, name) {
  const v = doc.groups?.signal_labels?.[name];
  return typeof v === "string" ? v.trim() : "";
}

/** The port a signal name stands for (by id, by its label, or by the name the Timing Diagram knows it by), or null. */
export const portNamed = (doc, name) => doc.ports.find((p) => p.id === name || p.label === name || namingLabel(p) === name) ?? null;

/** The wires of a port's net (it needs the symbol pack to follow them). */
function portWires(doc, pack, port) {
  const refs = Object.values(deriveNets(doc, pack)).find((r) => r.includes(port.id)) ?? [port.id];
  return wiresForRefs(doc, pack, refs);
}

/** The net label on a port's net, or "". */
export function netLabel(doc, pack, port) {
  const labels = doc.groups?.wire_labels;
  if (!pack || !port || !labels || !Object.keys(labels).length) return "";
  for (const id of portWires(doc, pack, port)) { const v = labels[id]; if (typeof v === "string" && v.trim()) return v.trim(); }
  return "";
}

/**
 * The label text a signal is shown with, or "" (the name is shown): an edited one, else the label someone gave its port,
 * else the label on its net, else the label an import made for the port. Net labels are seen only when `pack` is given.
 */
export function labelText(doc, name, pack = null) {
  const edited = editedLabel(doc, name), port = portNamed(doc, name);
  if (edited || !port) return edited;
  return (namingLabel(port) ?? "") || netLabel(doc, pack, port) || port.label || "";
}

/** The TeX every view draws a signal with. */
export function shownTex(doc, name, pack = null) {
  const label = labelText(doc, name, pack);
  if (label) { try { return texOf(label); } catch { /* an unclosed $: the name instead */ } }
  return signalTex(name);
}

/** The design with a signal's edited label set (or cleared: empty text, or the port's own label). */
export function withSignalLabel(doc, name, text) {
  const labels = { ...(doc.groups?.signal_labels ?? {}) }, t = String(text ?? "").trim();
  if (t && t !== (portNamed(doc, name)?.label ?? "")) labels[name] = t; else delete labels[name];
  const groups = { ...(doc.groups ?? {}) };
  if (Object.keys(labels).length) groups.signal_labels = labels; else delete groups.signal_labels;
  const out = { ...doc, groups };
  if (!Object.keys(groups).length) delete out.groups;
  return out;
}

/** What every view's names depend on: the ports' labels and the edited labels. */
export const namesKey = (doc) => JSON.stringify([doc.ports.map((p) => [p.id, p.label ?? ""]), doc.groups?.signal_labels ?? {}, doc.groups?.wire_labels ?? {}]);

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

/** A signal as plain text: its label, else its name. */
export const plainName = (doc, name, pack = null) => plainLabel(labelText(doc, name, pack)) || name;

/** The name a typed token stands for: one of `names` itself, or the one shown as that plain text; else the token. */
export const nameFromPlain = (doc, names, token, pack = null) => names.find((n) => n === token) ?? names.find((n) => plainName(doc, n, pack) === token) ?? token;

/** The named nets a person chooses from, once each: a net label that sits on a port's net is that port, so it is left out. */
export function signalNames(doc, pack) {
  const onPorts = new Set(doc.ports.flatMap((p) => (doc.groups?.wire_labels ? portWires(doc, pack, p) : []).map((id) => doc.groups.wire_labels[id]?.trim())));
  return namedNetNames(doc).filter((n) => doc.ports.some((p) => p.id === n) || !onPorts.has(n));
}

/** A signal as a column heading: its plain label, unless another signal is shown the same way (then its name). */
export function headingOf(doc, pack, name, among = signalNames(doc, pack)) {
  const plain = plainName(doc, name, pack);
  return among.some((n) => n !== name && (n === plain || plainName(doc, n, pack) === plain)) ? name : plain;
}

/** Every port as the views show it: { id: { text, tex, label } }, `label` being the label text itself ("" when it has none). */
export const displayNames = (doc, pack) => Object.fromEntries(doc.ports.map((p) =>
  [p.id, { text: plainName(doc, p.id, pack), tex: shownTex(doc, p.id, pack), label: labelText(doc, p.id, pack) }]));
