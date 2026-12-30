// Placement: where a tip goes, and writing it onto its element. No listeners.
const GAP = 8, EDGE = 8, LINE = 24;
/** Where a tip of `len` characters goes: below the control, above it when there is no room, always inside the window. */
export function tipPlace(rect, view, len) {
  const w = Math.min(320, Math.max(24, len * 6.6 + 16));
  const x = Math.min(Math.max(rect.left + rect.width / 2, EDGE + w / 2), Math.max(EDGE + w / 2, view.width - EDGE - w / 2));
  const below = rect.bottom + GAP, fits = below + LINE <= view.height - EDGE;
  return { x: Math.round(x), y: Math.round(fits ? below : Math.max(EDGE, rect.top - GAP - LINE)), above: !fits };
}
/** Write that place onto the element, where ui.css reads it. */
export function markTip(el, win) {
  const p = tipPlace(el.getBoundingClientRect(), { width: win.innerWidth, height: win.innerHeight }, (el.getAttribute("data-tip") || "").length);
  el.style.setProperty("--ui-tip-x", `${p.x}px`); el.style.setProperty("--ui-tip-y", `${p.y}px`); el.setAttribute("data-tip-at", "");
}
