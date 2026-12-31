// Image size and place in the Markdown (SL2d1), and body fit. No DOM. Markdown stays the only source.
// Size is Marp's own `![w:300 h:200](src)`. Place is `x:40 y:-12` (slide px) beside it; the deck turns x and y into a shift.

const KEY = /(^|\s)(w|h|x|y):(-?\d+(?:\.\d+)?)(?:px)?(?=\s|$)/g;
const IMG = /!\[([^\]\n]*)\][([]/;

/** { w, h, x, y, rest } from an image's alt text; rest is the alt without those keywords. */
export function readAlt(alt) {
  const box = {};
  const rest = alt.replace(KEY, (m, sp, k, v) => { box[k] = Number(v); return sp; }).trim().replace(/\s+/g, " ");
  return { ...box, rest };
}

/** Alt text with the given box (null or undefined drops a key; x and y of 0 are dropped). */
export function writeAlt(alt, box) {
  const cur = { ...readAlt(alt), ...box }, r = (n) => Math.round(n);
  const parts = [];
  if (cur.w != null) parts.push(`w:${r(cur.w)}`);
  if (cur.h != null) parts.push(`h:${r(cur.h)}`);
  if (cur.x) parts.push(`x:${r(cur.x)}`);
  if (cur.y) parts.push(`y:${r(cur.y)}`);
  return [...parts, cur.rest].filter(Boolean).join(" ");
}

/** The text with the first image at or after `from` (up to `to`) given `box`. Same text if there is no image. */
export function setImageBox(text, from, to, box) {
  const seg = text.slice(from, to), m = IMG.exec(seg);
  if (!m) return text;
  const a = from + m.index + 2, b = a + m[1].length;
  return text.slice(0, a) + writeAlt(m[1], box) + text.slice(b);
}

/** The text with the first picture's alt words replaced; its size and place stay. */
export function setImageAlt(text, from, to, words) {
  const rest = String(words).replace(/[[\]\r\n]+/g, " ").replace(KEY, "$1").trim().replace(/\s+/g, " ");
  return setImageBox(text, from, to, { rest });
}

/** The first image's box between from and to, or null. */
export function imageBoxAt(text, from, to) {
  const m = IMG.exec(text.slice(from, to));
  return m ? readAlt(m[1]) : null;
}

/** New box from a handle drag. corner: "se" | "sw" | "ne" | "nw"; dx, dy in slide px; aspect kept; width at least 20. */
export function resizeBox(box, corner, dx, dy) {
  const w0 = box.w, h0 = box.h, sx = corner.includes("e") ? 1 : -1;
  const w = Math.max(20, Math.round(w0 + sx * dx)), h = Math.round(h0 * (w / w0));
  const out = { w };
  if (box.h != null && box.hFixed) out.h = h;
  // Dragging a west or north edge moves the opposite edge's anchor: shift by the growth.
  out.x = Math.round((box.x ?? 0) + (corner.includes("w") ? -(w - w0) : 0));
  out.y = Math.round((box.y ?? 0) + (corner.includes("n") ? -(h - h0) : 0));
  return out;
}

/** Scale (at most 1, at least min) that makes content of height `content` fit in `avail`. */
export function fitScale(content, avail, min = 0.5) {
  if (!(content > 0) || !(avail > 0) || content <= avail) return 1;
  return Math.max(min, Math.floor((avail / content) * 100) / 100);
}
