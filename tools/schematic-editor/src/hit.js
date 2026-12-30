// What is under the pointer, in grid steps. No DOM. Four providers on the shared ranking
// (tools/shared/src/editor/hit.js): points, wires, text, bodies.

import { elementBox, pinOf } from "./geometry.js";
import { allCorners } from "./doc.js";
import { nearestOnPolyline, onSegment, snapOntoPolyline } from "./router.js";
import { dist, hitAt, inBoxOf, within } from "../../shared/src/editor/hit.js";

const NEAR_POINT = 0.9;   // grid steps: how close counts as "on" a pin tip, junction or port
const NEAR_WIRE = 0.7;    // grid steps: how close counts as "on" a wire

/** Pin tips, junctions and ports: the wire targets. Nearest first. */
const points = {
  hits(doc, p, { pack }) {
    const hits = [];
    for (const el of [...doc.elements].reverse()) {
      const def = pack.defFor(el);
      if (!def) continue;
      for (const name of Object.keys(def.pins)) {
        const { at } = pinOf(el, def, name);
        if (dist(at, p) <= NEAR_POINT) hits.push({ kind: "pin", ref: `${el.id}.${name}`, at, d: dist(at, p) });
      }
    }
    for (const j of doc.junctions) if (dist(j.at, p) <= NEAR_POINT) hits.push({ kind: "junction", id: j.id, at: j.at, d: dist(j.at, p) });
    for (const port of doc.ports) if (dist(port.at, p) <= NEAR_POINT) hits.push({ kind: "port", id: port.id, at: port.at, d: dist(port.at, p) });
    return hits;
  },
  inBox: (doc, box) => ({ ports: doc.ports.filter((x) => within(x.at, box)).map((x) => x.id) }),
};

/** Wires, nearest first. */
const wires = {
  hits(doc, p, { corners }) {
    const out = [];
    for (const [id, c] of corners) {
      const n = nearestOnPolyline(p, c);
      if (n.d <= NEAR_WIRE) {
        const at = snapOntoPolyline([Math.round(p[0]), Math.round(p[1])], c);
        const tap = onSegment(at, c[n.segment], c[n.segment + 1]) && dist(at, n.at) <= NEAR_POINT;
        out.push({ kind: "wire", id, at, tap, d: n.d });
      }
    }
    return out;
  },
  inBox: (doc, box, { corners }) => ({ wires: [...corners].filter(([, c]) => c.every((pt) => within(pt, box))).map(([id]) => id) }),
};

/** The text of free labels and ports (`boxes` from export.js labelBoxes), in the order given. */
const text = {
  hits(doc, p, { boxes }) {
    const out = [];
    for (const b of boxes) {
      if (!within(p, b.box)) continue;
      if (b.kind === "label") out.push({ kind: "label", index: b.index });
      else if (b.kind === "port") out.push({ kind: "port", id: b.id, at: doc.ports.find((x) => x.id === b.id)?.at, textOnly: true });
    }
    return out;
  },
  inBox: (doc, box) => ({ labels: doc.labels.map((l, i) => (within(l.at, box) ? i : -1)).filter((i) => i >= 0) }),
};

/** Element bodies, topmost first. */
const bodies = {
  hits(doc, p, { pack }) {
    const out = [];
    for (const el of [...doc.elements].reverse()) {
      const def = pack.defFor(el);
      if (!def) continue;
      if (within(p, elementBox(el, def))) out.push({ kind: "element", id: el.id });
    }
    return out;
  },
  inBox(doc, box, { pack }) {
    return { elements: doc.elements.filter((el) => {
      const def = pack.defFor(el);
      if (!def) return false;
      const b = elementBox(el, def);
      return within(b.min, box) && within(b.max, box);
    }).map((el) => el.id) };
  },
};

/** Hit tests in priority order: the first one that answers wins. */
export const PROVIDERS = [points, wires, text, bodies];

/**
 * Things under p, most specific first: pins, junctions and ports (wire targets), then wires, then
 * the text of free labels and ports (`boxes` from export.js labelBoxes), then element bodies.
 */
export function hitTest(doc, pack, p, corners = allCorners(doc, pack), boxes = []) {
  return hitAt(PROVIDERS, doc, p, { pack, corners, boxes });
}

/** Everything wholly inside a box (grid steps): elements and wires by their extent, ports and labels by their anchor. */
export function inBox(doc, pack, box, corners = allCorners(doc, pack)) {
  const r = inBoxOf(PROVIDERS, doc, box, { pack, corners });
  return { elements: r.elements, wires: r.wires, ports: r.ports, labels: r.labels };
}
