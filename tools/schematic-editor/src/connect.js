// Connect what touches (SE1). No DOM.
//
// A wire end that lies on a pin tip, a port or a junction is anchored to it, so it follows when that part moves.
// A wire end that lies on another wire's run taps it: a T junction. A tap that would make a four-way junction is
// made unconnected (the solder-dot choice), so a crossing built from two ends does not join by itself; the user
// can solder it. A port or an element placed or moved with scope `{ ports, elements }` so that it lies on a wire's
// run is tapped onto that wire (editor data `port_taps`, `pin_taps`); one moved off it is released. Two pins, or a
// pin and a port, at the same point are already one net (doc.js netGraph). Wires that only cross join nothing.
// Pure: returns a new document, the same one when nothing changes.

import { pinOf } from "./geometry.js";
import { clone, endpoint, isPoint, junctionConnected, setJunctionConnected, tap, wireCorners } from "./doc.js";
import { junctionCounts } from "./junctions.js";
import { onPolyline } from "./router.js";

const same = (p, q) => p[0] === q[0] && p[1] === q[1];

/** Everything a wire end can anchor to, with the point it sits at: pins first, then ports, then junctions. */
function anchors(doc, pack) {
  const out = [];
  for (const el of doc.elements) {
    const def = pack.defFor(el);
    if (def) for (const name of Object.keys(def.pins)) out.push({ ref: `${el.id}.${name}`, at: pinOf(el, def, name).at });
  }
  for (const p of doc.ports) out.push({ ref: p.id, at: p.at });
  for (const j of doc.junctions) out.push({ ref: j.id, at: j.at });
  return out;
}

const setTap = (doc, group, key, wire) => {
  const taps = { ...(doc.groups?.[group] ?? {}) };
  if (wire === undefined) delete taps[key]; else taps[key] = wire;
  const groups = { ...(doc.groups ?? {}) };
  if (Object.keys(taps).length) groups[group] = taps; else delete groups[group];
  if (Object.keys(groups).length) doc.groups = groups; else delete doc.groups;
};

/** The wire a point lies on the run of (not at its ends, which anchor instead), or undefined. */
function runAt(doc, pack, at, skip = () => false) {
  for (const w of doc.wires) {
    if (skip(w)) continue;
    const c = wireCorners(doc, pack, w);
    if (c && !same(c[0], at) && !same(c.at(-1), at) && onPolyline(at, c)) return w.id;
  }
  return undefined;
}

/** Join the wire ends and pins that touch, inside `scope`, and add the junctions that makes. */
export function connectTouching(doc, pack, scope = {}) {
  const before = junctionCounts(doc), min = pack.theme.junction.min_wires;
  const next = clone(doc), spots = anchors(next, pack);
  for (const el of next.elements) {
    if (!scope.elements?.includes(el.id)) continue;
    const def = pack.defFor(el);
    for (const name of Object.keys(def?.pins ?? {})) {
      const ref = `${el.id}.${name}`, at = pinOf(el, def, name).at;
      setTap(next, "pin_taps", ref, runAt(next, pack, at, (w) => w.from === ref || w.to === ref));
    }
  }
  for (const p of next.ports) {
    if (scope.ports?.includes(p.id)) setTap(next, "port_taps", p.id, runAt(next, pack, p.at, (w) => w.from === p.id || w.to === p.id));
  }
  for (const w of next.wires) {
    for (const side of ["from", "to"]) {
      const end = w[side], other = w[side === "from" ? "to" : "from"];
      if (!isPoint(end)) continue;
      const spot = spots.find((s) => same(s.at, end));
      if (spot) {
        const o = isPoint(other) ? other : endpoint(next, pack, other)?.at;
        if (spot.ref === other || (o && same(o, end) && !w.via?.length)) continue;   // never a wire of no length
        w[side] = spot.ref;
        continue;
      }
      for (const v of next.wires) {
        if (v.id === w.id) continue;
        const c = wireCorners(next, pack, v);
        if (!c || !onPolyline(end, c)) continue;
        const ref = tap(next, pack, v.id, end);
        if (!isPoint(ref) && ref !== other) w[side] = ref;
        break;
      }
    }
  }
  let out = next;
  for (const [id, n] of junctionCounts(out)) {
    if (n >= min && (before.get(id) ?? 0) < min && junctionConnected(out, id)) out = setJunctionConnected(out, id, false);
  }
  return JSON.stringify(out) === JSON.stringify(doc) ? doc : out;
}
