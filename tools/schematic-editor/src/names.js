// W3 (Blake, 2026-11-29): "The label should always supersede the node name when generating anything for the user."
// One naming rule for every view: the TeX a signal is drawn with is, in order, a label edited in the Timing Diagram
// (saved in the design as groups.signal_labels), the label of its port (drawn as the canvas draws labels), or, for an
// unlabelled net, the naming rule (svlabels.js signalTex). Code and data files keep the real names. No DOM.

import { fill, NAMES } from "./strings.js";
import { texOf } from "./labels.js";
import { namingLabel, signalTex } from "../../shared/src/svlabels.js";
import { deriveNets, wiresForRefs } from "./doc.js";
import { namedNetNames } from "./demo.js";
import { plainLabel } from "../../shared/src/portlabels.js";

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

/**
 * FX2: rename a net everywhere (the timing lane that is this node, the circuit's net label). The net is found by its name
 * (a net label, a port's name or the name the net is derived with); the new name is written as the net label on its wires
 * (every wire already labelled with the old name, else the net's first wire), a free label with the old text is renamed,
 * and an edited signal label follows the name. Returns { doc } or { error }; a name already in use is refused.
 */
export function renameNet(doc, pack, from, to) {
  const old = String(from ?? "").trim(), name = String(to ?? "").trim();
  if (!old || !name || old === name) return { error: "" };
  const wl = doc.groups?.wire_labels ?? {}, text = (v) => (typeof v === "string" ? v.trim() : "");
  const nets = deriveNets(doc, pack), named = (p) => p.id === old || namingLabel(p) === old;
  let ids = doc.wires.filter((w) => text(wl[w.id]) === old).map((w) => w.id);
  const free = (doc.labels ?? []).filter((l) => text(l?.text) === old);
  // The net the old name is on: a name of the net, of one of its ports, or the label on one of its wires.
  const own = Object.entries(nets).find(([key, refs]) => key === old || doc.ports.some((p) => refs.includes(p.id) && named(p)) || wiresForRefs(doc, pack, refs).some((id) => ids.includes(id)));
  if (!own && !ids.length && !free.length) return { error: doc.ports.some(named) ? fill(NAMES.hasNoWireToCarry, { old }) : fill(NAMES.isNotANetOf, { old }) };
  const mine = new Set(own ? [own[0], ...doc.ports.filter((p) => own[1].includes(p.id)).flatMap((p) => [p.id, namingLabel(p)])] : []);   // a net may be given back the name of its own port
  const taken = new Set([...Object.keys(nets), ...doc.ports.flatMap((p) => [p.id, namingLabel(p)]), ...Object.values(wl).map(text), ...(doc.labels ?? []).map((l) => text(l?.text))].filter((n) => n && !mine.has(n)));
  if (taken.has(name)) return { error: fill(NAMES.isAlreadyASignalName, { name }) };
  if (!ids.length && !free.length) {
    const wires = wiresForRefs(doc, pack, own[1]);
    if (!wires.length) return { error: fill(NAMES.hasNoWireToCarry, { old }) };
    ids = [wires[0]];
  }
  const out = { ...doc, groups: { ...(doc.groups ?? {}) } };
  if (ids.length) out.groups.wire_labels = { ...wl, ...Object.fromEntries(ids.map((id) => [id, name])) };
  if (free.length) out.labels = doc.labels.map((l) => (free.includes(l) ? { ...l, text: name } : l));
  const sl = doc.groups?.signal_labels;
  if (sl && old in sl) { const { [old]: kept, ...rest } = sl; out.groups.signal_labels = { ...rest, [name]: kept }; }
  return { doc: out };
}

/** What every view's names depend on: the ports' labels and the edited labels. */
export const namesKey = (doc) => JSON.stringify([doc.ports.map((p) => [p.id, p.label ?? ""]), doc.groups?.signal_labels ?? {}, doc.groups?.wire_labels ?? {}]);

export { plainLabel };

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

/** Every port as the views show it: { id: { text, tex, label, code } }: `label` is the label text itself ("" when it has none), `code` the name code uses. */
export const displayNames = (doc, pack) => Object.fromEntries(doc.ports.map((p) =>
  [p.id, { text: plainName(doc, p.id, pack), tex: shownTex(doc, p.id, pack), label: labelText(doc, p.id, pack), code: p.id }]));
