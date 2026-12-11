// BUF1: a plain buffer, derived on the fly from the pack's not_gate (the pack has none). No DOM.
//
// Same triangle, same pins A and Y, the bubble removed and the output lead run back to the triangle's tip. The result is
// added to the loaded pack as a type of its own, so it is placed, turned, mirrored, saved and exported like any element.
// Pinned pack files are never edited: when a pack release brings its own `buffer`, that one wins and this does nothing.

import { attr } from "../xml.js";

export const BUFFER = "buffer";
export const BUFFER_LABEL = "Buffer";

const NUM = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi;
const matrixOf = (n) => {
  const m = /^matrix\(([^)]*)\)$/.exec((attr(n, "transform") ?? "").trim());
  const v = m && m[1].split(/[\s,]+/).map(Number);
  return v && v.length === 6 ? v : [1, 0, 0, 1, 0, 0];
};
const setAttr = (n, k, v) => ({ ...n, attrs: [...n.attrs.filter(([a]) => a !== k), [k, v]] });
const num = (v) => String(Math.round(v * 1e5) / 1e5 + 0);

/** A path of the inverter's body is its bubble if it is drawn with curves (the triangle has only straight lines). */
const isBubble = (n) => n.tag === "path" && /[Cc]/.test(attr(n, "d") ?? "");

/**
 * The buffer's symbol, or null if `not` (the not_gate's {def, svg}) is not the shape expected.
 * `def` is the pack JSON, `svg` the parsed symbol; the pins keep their tips, so the buffer lands where an inverter does.
 */
export function deriveBuffer(not) {
  const { def, svg } = not;
  const body = svg.children.find((c) => c.tag === "g" && attr(c, "class") === "body");
  const leads = svg.children.find((c) => c.tag === "g" && attr(c, "class") === "leads");
  const outer = body?.children.find((c) => c.tag === "g" && c.children.some(isBubble));
  const bubble = outer?.children.find(isBubble);
  const lead = leads?.children.find((c) => attr(c, "data-pin") === "Y");
  if (!bubble || !lead || !def?.pins?.Y) return null;
  // the bubble's left edge is the triangle's tip: take it through the path's own transform and the group's, to module units
  const d = (attr(bubble, "d") ?? "").match(NUM).map(Number), xs = d.filter((_, i) => i % 2 === 0);
  const [pa, , , , pe] = matrixOf(bubble), [ga, , , , ge] = matrixOf(outer);
  const tip = (pa * Math.min(...xs) + pe) * ga + ge;
  const keep = outer.children.filter((c) => c !== bubble);
  const bodyNode = { ...body, children: body.children.map((c) => (c === outer ? { ...outer, children: keep } : c)) };
  const end = (attr(lead, "d") ?? "").match(NUM).map(Number)[2];
  const newLead = setAttr(lead, "d", `M ${num(tip)} 0 L ${num(end)} 0`);
  const out = { ...svg, children: svg.children.map((c) => (c === body ? bodyNode : c === leads ? { ...leads, children: leads.children.map((l) => (l === lead ? newLead : l)) } : c)) };
  const steps = def.grid_cm ? 0.5 / def.grid_cm : 2;   // grid steps per module
  const from = [Math.round(tip * steps * 100) / 100, 0];
  const pins = { ...def.pins, Y: { ...def.pins.Y, lead: { from, length: Math.round((def.pins.Y.tip[0] - from[0]) * 100) / 100 } } };
  const json = { ...structuredClone(def), type: BUFFER, description: "Buffer", pins, svg: { ...def.svg, file: `${BUFFER}.svg` } };
  return { def: json, svg: out };
}

/** Adds `buffer` to the loaded pack's tables when the pack has no such type. Returns true if it did. */
export function addBuffer({ index, defs, svgs, svgText }, writeXml) {
  if (defs.has(BUFFER) || !defs.has("not_gate")) return false;
  const made = deriveBuffer({ def: defs.get("not_gate"), svg: svgs.get("not_gate") });
  if (!made) return false;
  defs.set(BUFFER, made.def);
  svgs.set(BUFFER, made.svg);
  if (writeXml) svgText.set(BUFFER, writeXml(made.svg));
  const at = index.elements.findIndex((e) => e.type === "not_gate" && !Object.keys(e.variant ?? {}).length);
  index.elements.splice(at + 1, 0, { type: BUFFER, variant: {}, status: "approved", json: `${BUFFER}.json`, svg: `${BUFFER}.svg`, superseded_by: null, derived: true });
  return true;
}
