// Arrow-to-interface links (PLAN1 step 6). Pure. A Block Diagram arrow keeps `interfaceId`; with no interface set at hand
// (the diagram embedded alone) nothing is flagged and the arrow keeps its own props.
import { readDiagram, readInterfaces } from "./read.js";
import { fromArrows, setInterface } from "./interface.js";
import { typeOf } from "./populate.js";
import { OUTSIDE } from "./schema.js";

/** Flags for arrows: [{ code: "unlinked-arrow" | "unknown-interface", arrowId }]. Empty with no interface set (severed). */
export function arrowLinkFlags(diagram, set) {
  const bd = readDiagram(diagram), is = set && readInterfaces(set);
  if (!bd || !is) return [];
  const ids = new Set(is.interfaces.map((i) => i.id));
  return bd.arrows.flatMap((a) => (!a.interfaceId ? [{ code: "unlinked-arrow", arrowId: a.id }] : ids.has(a.interfaceId) ? [] : [{ code: "unknown-interface", arrowId: a.id }]));
}

/** A stub interface for every unlinked arrow: { set, links: [{ arrowId, interfaceId }] }. `only` (arrow ids) limits it; `reuse: false` never takes an unused interface that fits. */
export const stubInterfaces = (diagram, set, only = null, { reuse = true } = {}) => fromArrows(diagram, set, { only, reuse });

/** What a linked interface took from its arrow when it was made. */
const TAKEN = { fromLabel: (a) => a.fromLabel ?? "", toLabel: (a) => a.toLabel ?? "", type: (a) => typeOf(a.label) };

/**
 * The set after a rename in the diagram (`before` to `after`: a free end or an outside block): the outside names and the type that
 * linked interfaces took from the old name follow it. A value changed since, or one that another linked arrow still has, stays.
 */
export function followNames(before, after, set) {
  const was = new Map((readDiagram(before)?.arrows ?? []).map((a) => [a.id, a])), arrows = readDiagram(after)?.arrows ?? [];
  return set.interfaces.reduce((acc, i) => {
    const mine = arrows.filter((a) => a.interfaceId === i.id && was.has(a.id)), patch = {};
    for (const [key, of] of Object.entries(TAKEN)) {
      if ((key === "fromLabel" && i.from !== OUTSIDE) || (key === "toLabel" && i.to !== OUTSIDE)) continue;
      const now = new Set(mine.map(of)), [name] = now, cur = i[key] ?? "";
      if (now.size === 1 && name !== cur && mine.some((a) => of(was.get(a.id)) === cur)) patch[key] = name;
    }
    return Object.keys(patch).length ? setInterface(acc, i.id, patch) : acc;
  }, set);
}
