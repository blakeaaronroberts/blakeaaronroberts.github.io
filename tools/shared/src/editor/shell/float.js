// RAIL1, BUG53: the side pane's layout as pure state (no DOM, Deno tests cover it). The wrench on the top rail slides the rail down; the pane
// a rail button opens is docked to the left or right edge, never floating (BUG53 removed the floating pane). The rail floats on the opposite side.
//
//   SIDES                          ["left", "right"]
//   DOCK_W                         288: the docked pane's width in px (the default float width is the same)
//   normalizeFloat(saved, { slide })   { slide, dock } from saved options; anything unknown dropped, an old floating, top or bottom pane docks left;
//                                  opts.slide: the tool's default for an unset slide
//   dockWidth(width)               the docked pane's width for an editor `width` px wide: DOCK_W, or the whole width when narrower
//   sheetRect(bounds)              phone: the full-width sheet
export const SIDES = ["left", "right"], DOCK_W = 288;

export function normalizeFloat(saved, opts = {}) {
  return {
    slide: typeof saved?.slide === "boolean" ? saved.slide : opts.slide === true,
    dock: SIDES.includes(saved?.dock) ? saved.dock : "left",
    pinned: typeof saved?.pinned === "boolean" ? saved.pinned : true,   // PIN1: pinned stays open; unpinned collapses when you click away
    collapsed: saved?.pinned === false && saved?.collapsed === true,   // PIN1: only an unpinned pane can be collapsed
  };
}
/** PIN1: pin or unpin; pinning expands the pane again. Returns the new { pinned, collapsed }. */
export const togglePin = (f) => (f.pinned ? { pinned: false, collapsed: f.collapsed } : { pinned: true, collapsed: false });
/** PIN1: collapse an unpinned pane (a pinned one stays), or expand it (from its rail icon). */
export const setCollapsed = (f, yes) => ({ pinned: f.pinned, collapsed: f.pinned ? false : !!yes });
/** PIN1: does a click away from the pane collapse it? Only an unpinned, open pane. */
export const collapsesOnAway = (f, open) => !f.pinned && !!open;
export const dockWidth = (width) => Math.min(DOCK_W, width);
export const sheetRect = (b) => ({ x: 0, y: 0, w: b.w, h: b.h });

/** 16-unit icons the shared set lacks (stroke in currentColor). */
export const FLOAT_ICONS = {
  pin: '<path d="M6 2.5h4M6.8 2.5v4L5 9h6L9.2 6.5v-4M8 9v4.5"/>',
  wrench: '<path d="M3 13l6-6M9.5 2.5a3 3 0 0 0 4 4l-1.5 1.5-4-4z"/>',
  docktop: '<path d="M2.5 3h11v10h-11z"/><path d="M2.5 6.5h11M6.2 5l1.8-1.5L9.8 5"/>',
  dockbottom: '<path d="M2.5 3h11v10h-11z"/><path d="M2.5 9.5h11M6.2 11l1.8 1.5L9.8 11"/>',
};
export const DOCK_NAMES = { left: "Dock left", right: "Dock right" };
