// What one tool's edits imply for the others. Pure: it returns proposals and writes nothing, so a host that holds only
// one document (a tool embedded alone) simply gets nothing back for the others.
//   populate({ diagram?, interfaces? }, { only?, reuse? }) -> { interfaces, links, arrows }
//     only: arrow ids to give an interface (default: every arrow with none); reuse: false always makes a new one, even if an unused one fits
//     interfaces  the interface set with a stub for every arrow that had none (null without both documents)
//     links       [{ arrowId, interfaceId }]  for the diagram's owner to store on its arrows
//     arrows      [{ interfaceId, from, to }]  interfaces with both ends and no arrow yet, for the diagram to draw
import { fits } from "./ends.js";
import { addInterface, addProperty, SYSTEM } from "./schema.js";
import { readDiagram, readInterfaces } from "./read.js";

/** The type part of an arrow label: from_to_type gives type, anything else is taken whole. */
export const typeOf = (label) => { const bits = label.split("_"); return bits.length >= 3 ? bits.slice(2).join("_") : label; };

export function populate(docs = {}, { only = null, reuse = true } = {}) {
  const bd = readDiagram(docs.diagram);
  if (!bd || !readInterfaces(docs.interfaces)) return { interfaces: null, links: [], arrows: [] };
  let set = structuredClone(docs.interfaces);
  const claimed = new Set(bd.arrows.map((a) => a.interfaceId).filter(Boolean)), links = [];
  for (const a of bd.arrows) {
    if (a.interfaceId || (only && !only.includes(a.id))) continue;   // a link to an unknown interface is left alone and flagged by trace()
    let id = reuse && set.interfaces.find((i) => !claimed.has(i.id) && fits(i, a))?.id;
    if (!id) {
      ({ set, id } = addInterface(set, { type: typeOf(a.label), from: a.from, to: a.to, fromLabel: a.fromLabel, toLabel: a.toLabel }));
      for (const [name, value] of Object.entries(a.props)) ({ set } = addProperty(set, id, { name, value: String(value) }));
    }
    claimed.add(id);
    links.push({ arrowId: a.id, interfaceId: id });
  }
  const ready = (v) => v != null && v !== SYSTEM;
  const arrows = set.interfaces.filter((i) => !claimed.has(i.id) && ready(i.from) && ready(i.to)).map((i) => ({ interfaceId: i.id, from: i.from, to: i.to }));
  return { interfaces: set, links, arrows };
}
