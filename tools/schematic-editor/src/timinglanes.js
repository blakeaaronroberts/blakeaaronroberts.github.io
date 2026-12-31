// Timing lanes from a calculated run: one per port, then each labelled net, then each internal net (n1, n2, ...).
import { fill, LANES } from "./strings.js";
import * as D from "./doc.js";
import { wireLabelOf } from "./levelframes.js";
import { namingLabel } from "../../shared/src/svlabels.js";

/** Rows of nets for the node-level list and calculated timing: ports, labelled nets, then unlabelled nets in derived order. */
export function nodeLevelRows(doc, pack) {
  const rows = [], nets = D.deriveNets(doc, pack), seen = new Set();
  for (const port of doc.ports) {
    const wires = D.levelWireIds(doc, D.wiresForRefs(doc, pack, [port.id]), pack);
    rows.push({ name: namingLabel(port) || port.id, show: port.label || port.id, wires, ports: [port.id] });
  }
  const named = [], unnamed = [];
  for (const wire of doc.wires) {
    if (seen.has(wire.id)) continue;
    const wires = D.levelWireIds(doc, [wire.id], pack);
    wires.forEach((id) => seen.add(id));
    const label = wires.map((id) => wireLabelOf(doc, id)).find(Boolean);
    const name = label || Object.entries(nets).find(([, refs]) => D.wiresForRefs(doc, pack, refs).some((id) => wires.includes(id)))?.[0] || fill(LANES.unconnected, { id: wire.id });
    (label ? named : unnamed).push({ name, wires, ports: [] });
  }
  const order = (row) => Number(/^n(\d+)$/.exec(row.name)?.[1] ?? Infinity);
  unnamed.sort((a, b) => order(a) - order(b));
  return [...rows, ...named, ...unnamed];
}

/** {lane name: {step: level}} for every row that is not unconnected; `extra` lanes (name -> ids) override. */
export function calculatedLevelUpdates(doc, pack, results, extra = new Map()) {
  const candidates = new Map(nodeLevelRows(doc, pack).filter((row) => !row.name.startsWith(LANES.unconnectedPrefix)).map((row) => [row.name, [...row.wires, ...row.ports]]));
  for (const [name, ids] of extra) candidates.set(name, ids);
  const updates = {};
  for (const [name, ids] of candidates) for (const [step, generated] of results.entries()) {
    const levels = [...new Set(ids.map((id) => generated[id]).filter(Boolean))];
    if (levels.length === 1) (updates[name] ??= {})[step] = levels[0];
  }
  return updates;
}
