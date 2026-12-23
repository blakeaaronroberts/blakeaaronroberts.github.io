// RAIL1, BUG53: the side pane's layout as pure state (no DOM, Deno tests cover it). The wrench on the top rail slides the rail down; the pane
// a rail button opens is docked to the left or right edge, never floating (BUG53 removed the floating pane). The rail floats on the opposite side.
//
//   SIDES                          ["left", "right"]
//   DOCK_W                         288: the docked pane's width in px (the default float width is the same)
//   normalizeFloat(saved, { slide })   { slide, dock } from saved options; anything unknown dropped, an old floating, top or bottom pane docks left;
//                                  opts.slide: false closes an unset slide; the default is the rail shown, no pane open (DOCK1, DOCK2)
//   dockWidth(width)               the docked pane's width for an editor `width` px wide: DOCK_W, or the whole width when narrower
//   sheetRect(bounds)              phone: the full-width sheet
//   DEFAULT_DOCK                   "left": the tool sidebar's side when neither the saved layout nor the tool gives one (SHELLFIX)
//   DOCK_MIN_W                    120: the narrowest the docked pane is dragged; the widest is 70% of the editor
//   resizedWidth(start, dx, dock, width)   the pane's width after an edge drag of dx px (right dock: the grip is on its left edge)
export const SIDES = ["left", "right"], DOCK_W = 288, DEFAULT_DOCK = "left", DOCK_MIN_W = 120;

/** `opts.dock`: the tool's own side when it sets one; a saved side always wins over it. */
export function normalizeFloat(saved, opts = {}) {
  const dock = SIDES.includes(saved?.dock) ? saved.dock : SIDES.includes(opts.dock) ? opts.dock : DEFAULT_DOCK;
  const width = Number.isFinite(saved?.width) && saved.width >= DOCK_MIN_W ? Math.round(saved.width) : null;
  return {
    slide: typeof saved?.slide === "boolean" ? saved.slide : opts.slide !== false,
    dock,
    ...(width === null ? {} : { width }),
  };
}
export function resizedWidth(start, dx, dock, width) {
  const max = Math.max(DOCK_MIN_W, Math.floor(width * 0.7));
  const want = dock === "right" ? start - dx : start + dx;
  return Math.round(Math.min(max, Math.max(DOCK_MIN_W, want)));
}
export const dockWidth = (width) => Math.min(DOCK_W, width);
export const sheetRect = (b) => ({ x: 0, y: 0, w: b.w, h: b.h });

/** 16-unit icons the shared set lacks (stroke in currentColor). */
export const FLOAT_ICONS = {
  wrench: '<path d="M3 13l6-6M9.5 2.5a3 3 0 0 0 4 4l-1.5 1.5-4-4z"/>',
  docktop: '<path d="M2.5 3h11v10h-11z"/><path d="M2.5 6.5h11M6.2 5l1.8-1.5L9.8 5"/>',
  dockbottom: '<path d="M2.5 3h11v10h-11z"/><path d="M2.5 9.5h11M6.2 11l1.8 1.5L9.8 11"/>',
};
export const DOCK_NAMES = { left: "Dock left", right: "Dock right" };
