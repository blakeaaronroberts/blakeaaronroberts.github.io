// RAIL1: floating side panes as pure state (no DOM, Deno tests cover it). The wrench on the top rail slides the left rail down; the pane
// a rail button opens floats: movable, resizable, dockable left or right, closable, and lockable (a lock keeps its size and place).
//
//   PANE_MIN, DOCK_EDGE, STEP      240 x 160 minimum, 24 px snap zone, 8 px arrow step
//   normalizeFloat(saved, { slide })   { slide, dock, locked, rect } from saved options; anything unknown dropped; opts.slide: the tool's default for an unset slide
//   defaultRect(bounds)            the first place of a floating pane
//   clampRect(rect, bounds)        the rect kept inside bounds, at least PANE_MIN
//   moveRect(rect, dx, dy, bounds, locked)       moved; a locked pane stays
//   resizeRect(rect, dw, dh, bounds, locked)     resized from the corner; a locked pane stays
//   snapSide(rect, bounds)         "left" | "right" when the rect lies within DOCK_EDGE of that edge, else null
//   dockRect(side, bounds)         the rect a docked pane fills
//   keyAction(e)                   { dx, dy, dw, dh } for Alt+arrow (move) and Alt+Shift+arrow (resize), else null
//   sheetRect(bounds)              phone: the full-width sheet
export const PANE_MIN = { w: 96, h: 160 }, TILE_W = 96, DOCK_EDGE = 24, STEP = 8, SIDES = ["left", "right"];
const num = (v) => typeof v === "number" && Number.isFinite(v);

/**
 * `opts.slide`: what an unset `slide` becomes (false unless the tool chooses it; the Schematic Editor does). A saved true or false wins.
 * A saved dock of "top" or "bottom" (removed in BUG47) resets the rect to the default float rect: that rect was a full-width strip.
 */
export function normalizeFloat(saved, opts = {}) {
  const old = saved?.dock === "top" || saved?.dock === "bottom";
  const r = old ? null : saved?.rect, ok = r && num(r.x) && num(r.y) && num(r.w) && num(r.h);
  return {
    slide: typeof saved?.slide === "boolean" ? saved.slide : opts.slide === true,
    dock: SIDES.includes(saved?.dock) ? saved.dock : null,
    locked: saved?.locked === true,
    rect: ok ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.max(PANE_MIN.w, Math.round(r.w)), h: Math.max(PANE_MIN.h, Math.round(r.h)) } : null,
  };
}
export const defaultRect = (b) => clampRect({ x: 16, y: 16, w: Math.min(288, b.w), h: Math.round(b.h * 0.6) }, b);
export function clampRect(r, b) {
  const w = Math.min(Math.max(PANE_MIN.w, r.w), Math.max(PANE_MIN.w, b.w)), h = Math.min(Math.max(PANE_MIN.h, r.h), Math.max(PANE_MIN.h, b.h));
  return { x: Math.min(Math.max(0, r.x), Math.max(0, b.w - w)), y: Math.min(Math.max(0, r.y), Math.max(0, b.h - h)), w, h };
}
export const moveRect = (r, dx, dy, b, locked) => (locked ? { ...r } : clampRect({ ...r, x: r.x + dx, y: r.y + dy }, b));
export function resizeRect(r, dw, dh, b, locked) {
  if (locked) return { ...r };
  const w = Math.min(Math.max(PANE_MIN.w, r.w + dw), Math.max(PANE_MIN.w, b.w - r.x)), h = Math.min(Math.max(PANE_MIN.h, r.h + dh), Math.max(PANE_MIN.h, b.h - r.y));
  return { ...r, w, h };
}
export function snapSide(r, b) {
  if (r.x <= DOCK_EDGE) return "left";
  if (r.x + r.w >= b.w - DOCK_EDGE) return "right";
  return null;
}
export function dockRect(side, b) {
  const w = Math.min(Math.max(PANE_MIN.w, 288), b.w);
  if (side === "left") return { x: 0, y: 0, w, h: b.h };
  if (side === "right") return { x: b.w - w, y: 0, w, h: b.h };
  return null;
}
export function keyAction(e) {
  if (!e.altKey || e.ctrlKey || e.metaKey) return null;
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!d) return null;
  return e.shiftKey ? { dx: 0, dy: 0, dw: d[0] * STEP, dh: d[1] * STEP } : { dx: d[0] * STEP, dy: d[1] * STEP, dw: 0, dh: 0 };
}
export const sheetRect = (b) => ({ x: 0, y: 0, w: b.w, h: b.h });

/** 16-unit icons the shared set lacks (stroke in currentColor). */
export const FLOAT_ICONS = {
  wrench: '<path d="M3 13l6-6M9.5 2.5a3 3 0 0 0 4 4l-1.5 1.5-4-4z"/>',
  move: '<path d="M8 2v12M2 8h12M8 2L6 4M8 2l2 2M8 14l-2-2M8 14l2-2M2 8l2-2M2 8l2 2M14 8l-2-2M14 8l-2 2"/>',
  docktop: '<path d="M2.5 3h11v10h-11z"/><path d="M2.5 6.5h11M6.2 5l1.8-1.5L9.8 5"/>',
  dockbottom: '<path d="M2.5 3h11v10h-11z"/><path d="M2.5 9.5h11M6.2 11l1.8 1.5L9.8 11"/>',
  resize: '<path d="M13 6v7H6M13 13L7 7"/>',
};
export const DOCK_NAMES = { left: "Dock left", right: "Dock right", top: "Dock top", bottom: "Dock bottom" };
