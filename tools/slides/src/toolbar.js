// SLIDESFIX: the Slides toolbar: its groups as data for createShell, and the file commands' place in the shell's right group.
//   TOOLBAR                    the groups: View, Help, File
//   placeFileCommands(root)    call after shell.mountPanes, which has moved Undo, Redo, Open and Export into the right group
import { BUTTON } from "../../shared/src/editor/shell/html.js";
import { iconButton, slideIcon } from "./icons.js";
import { S } from "./strings.js";

/** The work area's three layouts: [id, name]. */
export const MODES = [["slides", S.modeSlides], ["source", S.modeSource], ["both", S.modeBoth]];

export const TOOLBAR = [
  // SLIDESFIX: icons only, named by their tooltips. The file commands join the shell's right group (placeFileCommands); the rest is centred.
  { label: S.groupView, html: `${iconButton('data-view aria-pressed="true"', S.slideView, "single")}<span class="slides-modes" role="group">${MODES.map(([id, name]) => iconButton(`data-mode="${id}" aria-pressed="false"`, name, id)).join("")}</span>${iconButton("data-prev", S.prevSlide, "prev")}<span class="slides-count" aria-live="polite">–</span>${iconButton("data-next", S.nextSlide, "next")}${iconButton("data-present", S.present, "present")}${iconButton("data-print disabled", S.print, "print")}` },
  { label: S.groupHelp, html: `<button type="button" class="${BUTTON}" data-cmd="help" data-tip="Keys. ?" aria-label="Keys">${slideIcon("keys")}</button>` },
  { label: S.groupFile, end: true, html: `${iconButton("data-open-deck", S.openDeck, "opendeck")}${iconButton("data-open-folder", S.openFolder, "openfolder")}${iconButton("data-save", S.saveMd, "savemd")}${iconButton("data-save-deck", S.saveDeck, "savedeck")}${iconButton("data-save-folder hidden", S.saveFolder, "savefolder")}<button type="button" class="${BUTTON} fe-export" data-cmd="exportWindow" data-tip="Export. Ctrl+Enter">Export</button>` },
];

/** The deck's own file commands go between the rail's Open and Export. The rail's Open reads Markdown, so it is named for that. */
export function placeFileCommands(root) {
  const q = (s) => root.querySelector(s), end = q(".fe-rail-ctl"), open = q('.fe-rail-ctl [data-cmd="open"]'), last = q('[data-cmd="exportWindow"]');
  open.setAttribute("aria-label", S.openMd); open.setAttribute("data-tip", S.openMd);
  for (const k of ["open-deck", "open-folder", "save", "save-deck", "save-folder"]) { const b = q(`[data-${k}]`); b.remove(); end.append(b); }
  last.remove(); end.append(last);
  q(`.fe-toolbar [aria-label="${S.groupFile}"]`).remove();
}
