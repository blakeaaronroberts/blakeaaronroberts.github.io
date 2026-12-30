// SLIDESFIX: the Slides toolbar's icons that the shared set lacks (16-unit line drawings in currentColor, as in tools/shared/src/icons.js), and its icon button.
// No DOM at import, so tests can read it.
import { ICONS } from "../../shared/src/icons.js";
import { BUTTON, esc } from "../../shared/src/editor/shell/html.js";
import { TOP_ICONS } from "../../shared/src/editor/shell/top-rail.js";

export const SLIDE_ICONS = {
  opendeck: TOP_ICONS.openproject,
  openfolder: '<path d="M2 12V3h4l1.5 2H13v2"/><path d="M2 13l2-6h11l-2 6z"/>',
  savemd: ICONS.save,
  savedeck: ICONS.projectzip,
  savefolder: '<path d="M2 4h4l1.5 2H14v7H2z"/><path d="M8 7.5v4M6.2 9.8L8 11.5l1.8-1.7"/>',
  single: '<path d="M2 4h12v8H2z"/>',
  list: '<path d="M4 2h8v3H4zM4 6.5h8v3H4zM4 11h8v3H4z"/>',
  slides: '<path d="M2 3h12v8H2zM5 14h6M8 11v3"/>',
  source: '<path d="M3 4h10M3 7h7M3 10h10M3 13h5"/>',
  both: '<path d="M2 3h12v10H2zM8 3v10M4 6h2M4 8.5h2"/>',
  prev: TOP_ICONS.frameprev,
  next: TOP_ICONS.framenext,
  present: ICONS.play,
  print: '<path d="M5 6V2h6v4M5 11H2V6h12v5h-3M5 9h6v5H5z"/>',
  keys: ICONS.help,
};

export const slideIcon = (id) => `<svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${SLIDE_ICONS[id]}</svg>`;
/** A toolbar button that shows only its icon: the name is its tooltip and its accessible name. */
export const iconButton = (attrs, name, icon) => `<button type="button" class="${BUTTON}" ${attrs} aria-label="${esc(name)}" data-tip="${esc(name)}">${slideIcon(icon)}</button>`;
