// W3 (Blake, 2026-11-29): "The label should always supersede the node name when generating anything for the user."
// One naming rule for every view: the TeX a signal is drawn with is, in order, a label edited in the Timing Diagram
// (saved in the design as groups.signal_labels), the label of its port (drawn as the canvas draws labels), or, for an
// unlabelled net, the naming rule (svlabels.js signalTex). Code and data files keep the real names. No DOM.

import { texOf } from "./labels.js";
import { namingLabel, signalTex } from "../../shared/src/svlabels.js";

/** A signal's edited label, or "". */
export function editedLabel(doc, name) {
  const v = doc.groups?.signal_labels?.[name];
  return typeof v === "string" ? v.trim() : "";
}

/** The port a signal name stands for (by id, by its label, or by the name the Timing Diagram knows it by), or null. */
export const portNamed = (doc, name) => doc.ports.find((p) => p.id === name || p.label === name || namingLabel(p) === name) ?? null;

/** The label text a signal is shown with: an edited one, else its port's label, else "" (the name is shown). */
export const labelText = (doc, name) => editedLabel(doc, name) || portNamed(doc, name)?.label || "";

/** The TeX every view draws a signal with. */
export function shownTex(doc, name) {
  const label = labelText(doc, name);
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
export const namesKey = (doc) => JSON.stringify([doc.ports.map((p) => [p.id, p.label ?? ""]), doc.groups?.signal_labels ?? {}]);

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
export const plainName = (doc, name) => plainLabel(labelText(doc, name)) || name;

/** The name a typed token stands for: one of `names` itself, or the one shown as that plain text; else the token. */
export const nameFromPlain = (doc, names, token) => names.find((n) => n === token) ?? names.find((n) => plainName(doc, n) === token) ?? token;
