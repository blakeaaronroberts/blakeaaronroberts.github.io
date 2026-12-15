// Arrow-to-interface links (PLAN1 step 6). Pure. A Block Diagram arrow keeps `interfaceId`; with no interface set at hand
// (the diagram embedded alone) nothing is flagged and the arrow keeps its own props.
import { readDiagram, readInterfaces } from "./read.js";
import { fromArrows } from "./interface.js";

/** Flags for arrows: [{ code: "unlinked-arrow" | "unknown-interface", arrowId }]. Empty with no interface set (severed). */
export function arrowLinkFlags(diagram, set) {
  const bd = readDiagram(diagram), is = set && readInterfaces(set);
  if (!bd || !is) return [];
  const ids = new Set(is.interfaces.map((i) => i.id));
  return bd.arrows.flatMap((a) => (!a.interfaceId ? [{ code: "unlinked-arrow", arrowId: a.id }] : ids.has(a.interfaceId) ? [] : [{ code: "unknown-interface", arrowId: a.id }]));
}

/** A stub interface for every unlinked arrow: { set, links: [{ arrowId, interfaceId }] }. Pass `only` (arrow ids) to limit it. */
export function stubInterfaces(diagram, set, only = null) {
  const r = fromArrows(diagram, set);
  return only ? { set: r.set, links: r.links.filter((l) => only.includes(l.arrowId)) } : r;
}
