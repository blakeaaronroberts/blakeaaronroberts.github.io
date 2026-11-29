// The default spacing of imported SystemVerilog drawings (Blake, 2026-11-29). No DOM. The pinned importer lays a
// gate-level combinational body out as a logic array with long leads; runImport (svjob.js) lays such a body out again
// here, closer. Only positions, wires and junctions change: elements, ports and nets are the importer's. Bodies the
// importer lays out left to right (storage, or module blocks) are left as they are.
//
// In grid steps (the editor's dots): input rails 4 apart (more under long names), the first gate 7 right of the last
// rail and 4 below the ports, gate rows 7 apart (2-input gates), further vertical wires 2 apart, outputs just past the
// last gate. Every wire is written out in straight legs: each gate pin and output port has a row of its own and each
// net its own vertical, so two nets can cross but never run along each other.

import { PINS, halfHeight, pinTip } from "./sv/import/layout.mjs";

export const RAIL = 4;            // between neighbouring input rails, and from a rail to its inverted rail
export const TRACK = 2;           // between neighbouring vertical wires that run to gates further right
export const TO_GATE = 7;         // from the last vertical wire to the centre of the gates it feeds
const PORT_LEAD = 1;              // from the furthest output pin to the output ports
const STEPS_PER_EM = 2.53;        // a label's em at the default 18 pt

const isSource = (e) => e.type === "vdd" || e.type === "ground";
const isOutputPin = (e, pin) => pin === "Y" || (pin === "1" && isSource(e));

/** About how wide a port's label is drawn, in grid steps (from its name: capitals, then a smaller subscript). */
function labelWidth(name) {
  const [head = "", ...rest] = name.split("_").filter(Boolean);
  return (head.length * 0.75 + rest.join(",").length * 0.45) * STEPS_PER_EM;
}

/** Whether the importer drew this body as a logic array (inputs on top) out of parts this layout knows. */
function isArray(body) {
  const inputs = (body?.ports ?? []).filter((p) => p.dir === "in");
  return inputs.length > 0 && inputs.every((p) => p.side === "up") && Array.isArray(body.elements) && !!body.nets &&
    body.elements.every((e) => e.type !== "block" && e.type !== "d_flipflop" && e.type !== "d_latch" && PINS[e.type]);
}

function layoutArray(source) {
  const body = structuredClone(source);
  const byId = new Map(body.elements.map((e) => [e.id, e]));
  const netOf = new Map(Object.entries(body.nets).flatMap(([net, refs]) => refs.map((r) => [r, net])));
  const inputs = body.ports.filter((p) => p.dir === "in"), outputs = body.ports.filter((p) => p.dir === "out");
  const wires = [], junctions = [], reached = new Set();
  const wire = (from, to, via = []) => {
    const w = { id: `w${wires.length + 1}`, from, to, ...(via.length ? { via } : {}), route: Array(via.length + 1).fill("straight") };
    wires.push(w);
    return w.id;
  };
  const junctionCount = new Map();
  const junction = (net, on, at) => {
    const n = (junctionCount.get(net) ?? 0) + 1;
    junctionCount.set(net, n);
    junctions.push({ id: `j_${net}_${n}`, on, at });
    return `j_${net}_${n}`;
  };

  // Rails: each input, its inverse beside it when an inverter of it exists, then constants.
  const rails = new Map();        // net -> {x, y, from, readers: [{ref, y}]}
  const inverters = new Set();
  let x = 0, lastRail = 0;
  inputs.forEach((p, i) => {
    p.at = [x, 4];
    const net = netOf.get(p.id);
    let right = x;
    if (net !== undefined) {
      const rail = { x, from: p.id, readers: [] };
      rails.set(net, rail);
      const inv = body.elements.find((e) => e.type === "not_gate" && !inverters.has(e.id) && netOf.get(`${e.id}.A`) === net);
      if (inv) {
        inverters.add(inv.id);
        right = x + RAIL;
        inv.at = [right, -4];
        inv.rotation = 270;
        rail.readers.push({ ref: `${inv.id}.A`, y: 0 });
        const out = netOf.get(`${inv.id}.Y`);
        if (out !== undefined && !rails.has(out)) rails.set(out, { x: right, from: `${inv.id}.Y`, readers: [] });
      }
    }
    lastRail = right;
    const next = inputs[i + 1];
    const clear = next ? Math.ceil((labelWidth(p.id) + labelWidth(next.id)) / 2 + 0.5) : 0;   // labels side by side
    x = Math.max(right + RAIL, x + clear);
  });
  const constants = body.elements.filter(isSource);
  for (const e of constants) {
    e.at = [x, 1];
    if (e.type === "ground") e.rotation = 180; else delete e.rotation;
    const net = netOf.get(`${e.id}.1`);
    if (net !== undefined) rails.set(net, { x, from: `${e.id}.1`, readers: [] });
    lastRail = x;
    x += RAIL;
  }

  // Gates: one row each, one column per logic level, ordered as the importer's array has them (top first).
  const gates = body.elements.filter((e) => !inverters.has(e.id) && !isSource(e));
  const driverOf = new Map(gates.map((e) => [netOf.get(`${e.id}.Y`), e]).filter(([net]) => net !== undefined));
  const level = new Map();
  const levelOf = (e) => {
    if (!level.has(e.id)) {
      level.set(e.id, 1);         // a loop cannot happen in a combinational body; this only stops one
      const before = Object.keys(PINS[e.type]).filter((pin) => !isOutputPin(e, pin))
        .map((pin) => netOf.get(`${e.id}.${pin}`))
        .map((net) => driverOf.get(net) ?? byId.get(rails.get(net)?.from.split(".")[0]))
        .filter((d) => d && !isSource(d));
      level.set(e.id, 1 + Math.max(0, ...before.map(levelOf)));
    }
    return level.get(e.id);
  };
  gates.forEach(levelOf);
  const ordered = gates.map((e, i) => [e, i]).sort((a, b) => level.get(a[0].id) - level.get(b[0].id) || a[1] - b[1]).map(([e]) => e);
  const columns = [...new Set(ordered.map((e) => level.get(e.id)))];
  let rowTop = inverters.size ? -10 : constants.length ? -2 : 2;   // below the inverters and constants
  const centre = new Map();
  for (const e of ordered) {
    const h = halfHeight(e);
    centre.set(e.id, rowTop - h);
    rowTop -= 2 * h + 3;
  }

  // Who reads each net that is not a rail: gate inputs, and every output port after the first, which has a row below.
  const readers = new Map();      // net -> [{ref, y}]
  for (const e of ordered) {
    for (const pin of Object.keys(PINS[e.type])) {
      const ref = `${e.id}.${pin}`, net = netOf.get(ref);
      if (isOutputPin(e, pin) || net === undefined) continue;
      const entry = { ref, y: centre.get(e.id) + PINS[e.type][pin][1] };
      if (rails.has(net)) rails.get(net).readers.push(entry);
      else if (driverOf.has(net)) (readers.get(net) ?? readers.set(net, []).get(net)).push(entry);
    }
  }
  const direct = new Map();       // net -> the output port level with its gate
  let spare = rowTop - 1;
  const portY = new Map();
  for (const p of outputs) {
    const net = netOf.get(p.id);
    if (driverOf.has(net) && !direct.has(net)) { direct.set(net, p.id); portY.set(p.id, centre.get(driverOf.get(net).id)); continue; }
    portY.set(p.id, spare);
    if (rails.has(net)) rails.get(net).readers.push({ ref: p.id, y: spare });
    else if (driverOf.has(net)) (readers.get(net) ?? readers.set(net, []).get(net)).push({ ref: p.id, y: spare });
    spare -= 4;
  }

  // Columns, left to right; behind each, one vertical per net of that column that something below reads.
  const track = new Map();        // net -> x
  let cx = lastRail + TO_GATE, furthest = lastRail + TO_GATE - PORT_LEAD;
  for (const L of columns) {
    const here = ordered.filter((e) => level.get(e.id) === L);
    for (const e of here) e.at = [cx, centre.get(e.id)];
    for (const e of here) delete e.rotation;
    const tip = Math.max(...here.map((e) => pinTip(e, "Y")[0]));
    furthest = Math.max(furthest, tip);
    let last = null;
    for (const e of here) {
      const net = netOf.get(`${e.id}.Y`);
      if (!readers.has(net) || track.has(net)) continue;
      last = last === null ? tip + TRACK : last + TRACK;
      track.set(net, last);
    }
    cx = last === null ? tip + TO_GATE : last + TO_GATE;
    if (last !== null) furthest = Math.max(furthest, last);
  }
  for (const p of outputs) p.at = [furthest + PORT_LEAD, portY.get(p.id)], p.side = "right";

  // Wires.
  for (const [net, rail] of rails) {
    if (!rail.readers.length) continue;
    const id = wire(rail.from, [rail.x, Math.min(...rail.readers.map((r) => r.y))]);
    reached.add(rail.from);
    for (const r of rail.readers) { wire(junction(net, id, [rail.x, r.y]), r.ref); reached.add(r.ref); }
  }
  for (const [net, e] of driverOf) {
    const from = `${e.id}.Y`, y = centre.get(e.id), port = direct.get(net), list = readers.get(net) ?? [];
    const across = port === undefined ? null : wire(from, port);
    if (port !== undefined) { reached.add(from); reached.add(port); }
    if (!list.length) continue;
    const tx = track.get(net);
    // The vertical starts at the gate's pin, or, where an output port is level with the gate, from a junction on that wire.
    const start = across === null ? from : junction(net, across, [tx, y]);
    const corner = across === null ? [[tx, y]] : [];
    if (list.length === 1) wire(start, list[0].ref, [...corner, [tx, list[0].y]]);
    else {
      const id = wire(start, [tx, Math.min(...list.map((r) => r.y))], corner);
      for (const r of list) wire(junction(net, id, [tx, r.y]), r.ref);
    }
    reached.add(from);
    for (const r of list) reached.add(r.ref);
  }
  // Anything not drawn above (a net nothing drives) is left to the editor's router, as the importer does.
  for (const refs of Object.values(body.nets)) {
    const source = refs.find((r) => reached.has(r)) ?? refs[0];
    for (const r of refs) if (r !== source && !reached.has(r)) wires.push({ id: `w${wires.length + 1}`, from: source, to: r });
  }

  body.wires = wires;
  if (junctions.length) body.junctions = junctions; else delete body.junctions;
  return body;
}

/** An imported circuit with its logic arrays, in the top level and in modules, laid out at the default spacing. Not mutated. */
export function layoutSvCircuit(circuit) {
  if (!circuit || typeof circuit !== "object") return circuit;
  const one = (body) => (isArray(body) ? layoutArray(body) : body);
  const out = one(circuit);
  if (!out.modules) return out;
  return { ...out, modules: Object.fromEntries(Object.entries(out.modules).map(([name, body]) => [name, one(body)])) };
}
