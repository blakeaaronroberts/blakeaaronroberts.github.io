// The shared icon set (E2.2): 16-unit line drawings in currentColor, so the site's roles colour them. 1.5 px stroke, round
// caps and joins (set by the .ui-icon class in tools/shared/ui.css or the editor's .fe-icon), no fill except dots.
// The first group moved here from the Schematic Editor unchanged; the second is new for the shared controls.
// No DOM at import, so tests can read it.
//
//   ICONS            id -> the inner SVG markup (paths, circles, rects)
//   iconSvg(id, cls) a complete <svg> string for `id`, decorative (aria-hidden); throws on an unknown id

export const ICONS = {
  select: '<path d="M3 2l9 5-4 1.5L6.5 13z"/>',
  wire: '<path d="M2 12h5V5h7"/><circle cx="2" cy="12" r="1"/><circle cx="14" cy="5" r="1"/>',
  solder: '<path d="M2 8h12M8 2v12"/><circle cx="8" cy="8" r="2" fill="currentColor"/>',
  port: '<path d="M2 3h8l4 5-4 5H2z"/>',
  label: '<path d="M3 3h10M8 3v10"/>',
  rotate: '<path d="M13 8a5 5 0 1 1-1.5-3.5M13 2v3h-3"/>',
  mirror: '<path d="M8 2v12" stroke-dasharray="2 2"/><path d="M6 4L2 12h4zM10 4l4 8h-4z"/>',
  mirrorv: '<path d="M2 8h12" stroke-dasharray="2 2"/><path d="M4 6L12 2v4zM4 10l8 4v-4z"/>',
  delete: '<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.7 9h5.6l.7-9"/>',
  undo: '<path d="M5 3L2 6l3 3"/><path d="M2 6h7a4 4 0 0 1 0 8H6"/>',
  redo: '<path d="M11 3l3 3-3 3"/><path d="M14 6H7a4 4 0 0 0 0 8h3"/>',
  copy: '<rect x="5" y="5" width="8" height="9"/><path d="M3 11V2h8"/>',
  paste: '<path d="M5 3H3v11h10V3h-2"/><rect x="5" y="2" width="6" height="3"/>',
  zoomout: '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14M5 7h4"/>',
  zoomin: '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14M5 7h4M7 5v4"/>',
  fit: '<path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/>',
  new: '<path d="M4 2h5l3 3v9H4zM9 2v3h3"/>',
  open: '<path d="M2 4h4l1.5 2H14v7H2z"/>',
  importsv: '<path d="M3 2h7l3 3v9H3z"/><path d="M10 2v3h3M5.5 8.5L4 10l1.5 1.5M10.5 8.5L12 10l-1.5 1.5M8.7 8l-1.4 4"/>',
  save: '<path d="M8 2v8M5 7l3 3 3-3M3 13h10"/>',
  export: '<path d="M3 5v8h10V5M8 11V2M5 5l3-3 3 3"/>',
  projectzip: '<path d="M3 2h7l3 3v9H3z"/><path d="M10 2v3h3M8 6v1m0 1v1m0 1v1m0 1v1"/>',
  png: '<rect x="2" y="3" width="12" height="10"/><circle cx="6" cy="7" r="1"/><path d="M2 12l4-3 3 2 2-2 3 3"/>',
  navframes: '<rect x="2" y="3" width="9" height="10"/><path d="M5 6h3M5 9h3M12 5h2v9H5v-1"/>',
  help: '<circle cx="8" cy="8" r="6"/><path d="M6.4 6.1a1.7 1.7 0 1 1 2.8 1.3c-.8.6-1.2.9-1.2 1.8M8 11.6v.1"/>',
  // New for the shared controls
  play: '<path d="M5 3.5v9l7-4.5z"/>',
  pause: '<path d="M5.5 3.5v9M10.5 3.5v9"/>',
  step: '<path d="M4 3.5v9l6-4.5zM12.5 3.5v9"/>',
  back: '<path d="M12 3.5v9L6 8zM3.5 3.5v9"/>',
  reset: '<path d="M3.5 8a4.5 4.5 0 1 0 1.4-3.3M3.5 2.5v2.7h2.7"/>',
  more: '<path d="M3.5 8h.01M8 8h.01M12.5 8h.01" stroke-width="2.2"/>',
  info: '<path d="M8 7.2v4.3M8 4.6h.01"/><path d="M2.5 2.5h11v11h-11z"/>',
  book: '<path d="M3 3h4.5a1 1 0 0 1 .5 1v9a1 1 0 0 0-.5-1H3zM13 3H8.5a1 1 0 0 0-.5 1v9a1 1 0 0 1 .5-1H13z"/>',
  close: '<path d="M4 4l8 8M12 4l-8 8"/>',
  lock: '<path d="M4 7.5h8v6H4z"/><path d="M5.8 7.5V5.4a2.2 2.2 0 0 1 4.4 0v2.1"/>',
  unlock: '<path d="M4 7.5h8v6H4z"/><path d="M5.8 7.5V5.4a2.2 2.2 0 0 1 4.2-.9"/>',
  dockright: '<path d="M2.5 3h11v10h-11z"/><path d="M10 3v10M6 6.2L8 8l-2 1.8"/>',
  dockleft: '<path d="M2.5 3h11v10h-11z"/><path d="M6 3v10M10 6.2L8 8l2 1.8"/>',
  collapse: '<path d="M4 10l4-4 4 4"/>',
  chevron: '<path d="M6 3.5L10.5 8 6 12.5"/>',
  warning: '<path d="M8 2.5l6 11H2z"/><path d="M8 6.8v3M8 11.8h.01"/>',
  check: '<path d="M3.5 8.5l3 3 6-7"/>',
  plus: '<path d="M8 3v10M3 8h10"/>',
  minus: '<path d="M3 8h10"/>',
};

export function iconSvg(id, cls = "ui-icon") {
  if (!Object.hasOwn(ICONS, id)) throw new Error(`unknown icon "${id}"`);
  return `<svg class="${cls}" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${ICONS[id]}</svg>`;
}
