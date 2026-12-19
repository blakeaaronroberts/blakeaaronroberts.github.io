// RAIL1, BUG53: the side pane's layout as pure state (no DOM, Deno tests cover it). The wrench on the top rail slides the rail down; the pane
// a rail button opens is docked to the left or right edge, never floating (BUG53 removed the floating pane). The rail floats on the opposite side.
//
//   SIDES                          ["left", "right"]
//   DOCK_W                         288: the docked pane's width in px (the default float width is the same)
//   normalizeFloat(saved, { slide })   { slide, dock } from saved options; anything unknown dropped, an old floating, top or bottom pane docks left;
//                                  opts.slide: false closes an unset slide; the default is the rail shown, no pane open (DOCK1, DOCK2)
//   dockWidth(width)               the docked pane's width for an editor `width` px wide: DOCK_W, or the whole width when narrower
//   sheetRect(bounds)              phone: the full-width sheet
export const SIDES = ["left", "right"], DOCK_W = 288;

export function normalizeFloat(saved, opts = {}) {
  return {
    slide: typeof saved?.slide === "boolean" ? saved.slide : opts.slide !== false,
    dock: SIDES.includes(saved?.dock) ? saved.dock : "left",
  };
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
