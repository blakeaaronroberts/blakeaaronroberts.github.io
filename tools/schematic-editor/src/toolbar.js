// The Schematic Editor's toolbar buttons (PERF2 step 2). A small module with no DOM and no app code, so a host
// (the Figure Editor) can paint its shell before the editor's 255 KB app.js loads. app.js imports from here.

import { ICONS } from "../../shared/src/icons.js";
import { TOP_ICONS } from "../../shared/src/editor/shell/top-rail.js";
import { tipKeys } from "./tour.js";

export const BUTTON = "btn btn-sm fe-btn";
/** A button for a command: an icon (named for assistive tech and in its tooltip) or, with no icon, its text. */
export const btn = (cmd, label, keys = "", extra = "", title = label) => {
  const icon = ICONS[cmd] ?? TOP_ICONS[cmd], art = icon ? `<svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${icon}</svg>` : label;
  // U1.4: the tooltip is drawn by the shared CSS from data-tip, not by the browser's title attribute
  const name = icon ? ` aria-label="${label}"` : /[A-Za-z]/.test(label) ? "" : ` aria-label="${title}"`;
  return `<button type="button" class="${BUTTON}" data-cmd="${cmd}"${name} data-tip="${tipKeys(title, keys)}"${keys ? ` aria-keyshortcuts="${keys}"` : ""}${extra}>${art}</button>`;
};

/**
 * The Schematic Editor's toolbar, as groups of buttons (R1). Its own page puts them in its toolbar; a host such as the
 * Figure Editor builds its own toolbar from them and adds its own. Every button carries data-cmd, so the editor handles it
 * wherever the host puts it, as long as it is inside the element the editor is mounted on.
 */
export function toolbarGroups() {
  return {
    tool: `${btn("select", "Select", "Escape", ' aria-pressed="true"')}${btn("wire", "Wire", "W", ' aria-pressed="false"')}${btn("port", "Port", "P", ' aria-pressed="false"')}${btn("label", "Label", "T", ' aria-pressed="false"')}${btn("solder", "Solder dot", "", ' aria-pressed="false"', "Connect crossing wires")}`,
    edit: `${btn("rotate", "Rotate", "R")}${btn("mirror", "Mirror", "M")}${btn("mirrorv", "Mirror vertically", "V")}${btn("delete", "Delete", "Delete")}`,
    clipboard: `${btn("copy", "Copy", "Control+C")}${btn("paste", "Paste", "Control+V")}`,
    view: `${btn("zoomout", "Zoom out", "-")}${btn("zoomin", "Zoom in", "+")}${btn("fit", "Fit", "F")}`,
    grid: `<span class="fe-seg">${btn("gridhalf", "Snap ½", "", ' aria-pressed="true"', "Snap parts to half a module")}${btn("gridfull", "Snap 1", "", ' aria-pressed="false"', "Snap parts to a whole module")}</span>`,
    file: `${btn("new", "New")}${btn("importsv", "Import SystemVerilog", "", "", "Import SystemVerilog: paste or open a .sv file")}`,
    // U1.5: Open, Save and Export sit at the right end; Export is the one filled button
    fileend: `${btn("openproject", "Open project…", "", "", "Open a project ZIP written by Download project")}${btn("save", "Save", "Control+S")}<button type="button" class="${BUTTON} fe-export" data-cmd="export" data-tip="Export the active view as SVG or PNG, or the circuit as SystemVerilog"><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${ICONS.export}</svg>Export</button>`,
    // U1.5: the stepper is one box, "Frame n/8"; the frame number stays an input so a frame can still be typed
    frames: `<span class="fe-stepper">${btn("frameprev", "◀", "", "", "Previous frame")}<span class="fe-stepword" aria-hidden="true">Frame</span><input class="fe-stepinput" type="number" min="0" step="1" aria-label="Go to frame" data-tip="Type a frame number and press Enter"><span class="fe-stepno label-mono"></span>${btn("framenext", "▶", "", "", "Next frame")}</span>`,
    frameexport: btn("navframes", "Export cycles", "", "", "Export each frame in the active workspace as SVG or PNG"),
    help: btn("help", "Keys", "?"),
    // U1.5: the figure's name with its autosave state, over the left column
    name: `<div class="fe-name"><span class="fe-name-title">Untitled figure</span><span class="fe-save"><i class="fe-dot" data-state="none" aria-hidden="true"></i><span class="fe-save-text">Not saved yet</span></span></div>`,
    // buttons that act on the Figure Editor's parts (the Timing Diagram, ZIP); a host that lends those parts adds them
    projectzip: `${btn("projectzip", "Download project", "", "", "Every figure as SVG and PNG, a LaTeX report, the SystemVerilog and the data, in one ZIP")}`,
    timingviews: "",   // TM4: the Timing Diagram fills this with its Diagram and Source tabs
    inputs: `<input type="file" class="fe-file" accept=".json,.svg,application/json,image/svg+xml" hidden><input type="file" class="fe-project-file" accept=".zip,application/zip" hidden><input type="file" class="fe-theme-file" accept=".json,application/json" hidden>`,
  };
}
