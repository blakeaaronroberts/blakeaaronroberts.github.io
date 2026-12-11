// Letters and digits inside a symbol stay upright (SE3). No DOM.
//
// The pack draws the text of a symbol (D, Q, CLK, the 0 and 1 of a multiplexer) as glyph runs: a <g> whose children are
// <use> of outlined glyphs. An element that is rotated or mirrored turns them with its drawing. This returns a copy of
// the symbol tree whose every run carries the opposite transform about its own centre, so that after the element's own
// transform (svgTransform: rotate(-r), after scale(-1 1) when mirrored) each run reads as an unturned one, kept where the
// turned symbol puts it. Null when nothing needs changing: an unturned element, or a symbol with no text.

import { attr } from "../xml.js";

const TURN = { 0: [1, 0], 90: [0, 1], 180: [-1, 0], 270: [0, -1] };   // cos and sin, exact

/** The 2 by 2 matrices are [a, b, c, d]: x' = a x + c y, y' = b x + d y (SVG's order). */
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3]];
const inv = (m) => { const det = m[0] * m[3] - m[1] * m[2]; return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det]; };

/** The element's own linear map, as svgTransform writes it. */
function elementLinear(rotation, mirror) {
  const [c, s] = TURN[rotation];
  const rot = [c, -s, s, c];                                  // rotate(-rotation)
  return mirror ? mul(rot, [-1, 0, 0, 1]) : rot;
}

const NUMBERS = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi;

/** A glyph's box in its own units, from the numbers of its outline path (control points included). */
function glyphBoxes(root) {
  const boxes = new Map();
  const walk = (n) => {
    const id = attr(n, "id");
    if (id) {
      const xs = [], ys = [];
      const collect = (m) => {
        if (m.tag === "path") { const v = (attr(m, "d") ?? "").match(NUMBERS)?.map(Number) ?? []; for (let i = 0; i + 1 < v.length; i += 2) { xs.push(v[i]); ys.push(v[i + 1]); } }
        m.children.forEach(collect);
      };
      collect(n);
      if (xs.length) boxes.set(id, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
    }
    n.children.forEach(walk);
  };
  walk(root);
  return boxes;
}

/** The linear part of a node's own transform, when it is a matrix(...) (all the pack's groups are); else the identity. */
function ownLinear(n) {
  const m = /^matrix\(([^)]*)\)$/.exec((attr(n, "transform") ?? "").trim());
  const v = m && m[1].split(/[\s,]+/).map(Number);
  return v && v.length === 6 && v.every(Number.isFinite) ? [v[0], v[1], v[2], v[3]] : [1, 0, 0, 1];
}

export function uprightSymbol(root, rotation = 0, mirror = false) {
  if (!rotation && !mirror) return null;
  const boxes = glyphBoxes(root), back = inv(elementLinear(rotation, mirror));
  let changed = false;
  const walk = (n, L) => {
    if (n.tag === "defs" || n.tag === "#text") return n;
    const here = mul(L, ownLinear(n));
    const uses = n.children.filter((c) => c.tag === "use");
    if (uses.length) {
      const xs = [], ys = [];
      for (const u of uses) {
        const b = boxes.get((attr(u, "xlink:href") ?? attr(u, "href") ?? "").replace(/^#/, ""));
        if (!b) continue;
        const x = +(attr(u, "x") ?? 0), y = +(attr(u, "y") ?? 0);
        xs.push(x + b[0], x + b[2]); ys.push(y + b[1], y + b[3]);
      }
      if (xs.length) {
        const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
        // T = L^-1 (element)^-1 L, about the run's centre, in the run's own frame (L is the groups above it)
        const T = mul(inv(L), mul(back, L));
        const e = cx - (T[0] * cx + T[2] * cy), f = cy - (T[1] * cx + T[3] * cy);
        const num = (v) => String(Math.round(v * 1e9) / 1e9 + 0);
        const was = attr(n, "transform");
        changed = true;
        return { ...n, attrs: [...n.attrs.filter(([k]) => k !== "transform"), ["transform", `matrix(${[...T, e, f].map(num).join(" ")})${was ? ` ${was}` : ""}`]] };
      }
    }
    return { ...n, children: n.children.map((c) => walk(c, here)) };
  };
  const out = walk(root, [1, 0, 0, 1]);
  return changed ? out : null;
}
