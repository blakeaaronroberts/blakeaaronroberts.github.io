// The figure editor page: tools, pointer and keyboard handling, commands, save and load.
//
//   import { mount } from "./src/app.js";
//   mount(element, { pack: "./symbol-pack/", open: "examples/full-adder.json" });
//
// Every change to the figure goes through the pure functions in doc.js; this file
// only decides which one to call and records it for undo.

import { lifetime } from "../../shared/src/editor/lifetime.js";
import { dockPanes, forward, showPanes } from "./hosted.js";
import { LEVELS, loadPack, parsePrivateTheme } from "./pack.js";
import { levelRoles, warnings as levelWarnings, withLevelColour } from "./levelcolours.js";
import * as D from "./doc.js";
import { fitFor, layoutText, loadLayout, needsRefit, normalizeRail, railForOptions, resizeKey } from "./rail.js";
import { createShell } from "../../shared/src/editor/shell/index.js";
import { historyFor as railHistoryFor, railHistoryState } from "../../shared/src/editor/shell/rail-controls.js";
import { createSkeleton } from "../../shared/src/editor/shell/skeleton.js";
import { createHistory } from "../../shared/src/history.js";
import { drawing, exportSize, exportSvg, exportGridSvg, labelBoxes } from "./export.js";
import { hitTest, inBox } from "./hit.js";
import { choice, field, group, onFieldChange, pair, renderPane } from "../../shared/src/editor/pane.js";
import { labelStyleOf, packLabelPt, setLabelStyle, texNeeded } from "./labels.js";
import { typesetAll } from "./mathjax.js";
import { keyAction } from "../../shared/src/editor/keys.js";
import { setTheme, isDark } from "../../shared/src/theme.js";
import { createStore } from "../../shared/src/editor/store.js";
import { createTypesetQueue } from "../../shared/src/editor/typeset.js";
import { WHEEL_FACTOR } from "../../shared/src/editor/camera.js";
import { defineSelection } from "../../shared/src/editor/selection.js";
import { createGesture, exceeds, moveDelta, resizeDeltas } from "../../shared/src/editor/gesture.js";
import { boxDrag, createDrags, panDrag } from "../../shared/src/editor/drags.js";
import { exportName } from "./filenames.js";
import { commandForKey } from "./hotkeys.js";
import { applyEdit, editRequest, opensSelectionPane } from "./edit.js";
import { nearestOnPolyline, route, snapAngle } from "./router.js";
import { createView, thumbnail, blockThumbnail } from "./view.js";
import { junctionCounts } from "./junctions.js";
import { connectTouching } from "./connect.js";
import { BLOCK, formatPins, handlesOf, parsePins, SHAPES, geometryOf } from "./block.js";
import { PRESETS, presetById } from "./presets.js";
import { openSection, paletteSections, partName, toggled } from "./categories.js";
import { checkedBackdrop, circuitFromSvg, sanitizeSvg, MAX_SVG_BYTES } from "./svgimport.js";
import { pngOf as pngOfShared, pngOfPx as pngOfPxShared } from "../../shared/src/svg-png.js";
import { namedNetNames, parseTruthTable, truthTable } from "./demo.js";
import { functionsFromRows, rowsFromFunctions } from "./truthfn.js";
import { framesFromSignals, levelTagStyleOf, setCalculatedFrames, setLevelTagStyle, setWireLabelStyle, wireLabelStyleOf, setWireLabels, wireLabelOf, applyFrame, captureFrame, ensureFrameZero, frameTex, framesOf, moveFrame, numbered, recaptureFrame, removeFrame, renameFrame, targetsOf } from "./levelframes.js";
import { calculateSteps, drivenWireIds, logicModeOf, resolveLogic, setLogicMode } from "./simlevels.js";
import { convertHandLevels, handLevelsFromFrames, setHandLevel } from "./scenario.js";
import { migrateR1 } from "./migrate.js";
import { openableUrl } from "../../shared/src/openurl.js";
import { ICONS } from "../../shared/src/icons.js";
import { TOP_ICONS } from "../../shared/src/editor/shell/top-rail.js";
import { createSvPanel } from "./svpanel.js";
import { hydrateSelects, uiSelectHtml } from "../../shared/src/editor/ui-select.js";
// SEL2b: the layout list hides the combination layouts unless one is the current layout.
function layoutOptions(current) { return [["custom", "Custom (regions moved by hand)", true], ...Object.entries(SLIDE_LAYOUTS).filter(([k, v]) => !v.mix || k === current).map(([k, v]) => [k, v.name])]; }
import { namingLabel } from "../../shared/src/svlabels.js";
import { portsOf, sweep, vectorOfFrame } from "./sweep.js";
import * as N from "./names.js";
import { truthTableSvg } from "../../shared/src/logic/figures.js";
import { mapOf as kmapOf } from "../../shared/src/logic/kmapmap.js";
import { LATEX_KINDS as KMAP_LATEX_KINDS, kmapLatex } from "../../shared/src/logic/kmaplatex.js";
import { moduleFile, problemText, testbenchFile } from "./svexport.js";
import { canPlace, closeModule, instanceOf, instanceParams, openModule } from "./hierarchy.js";
import { EMPTY_STATUS, EXAMPLE_STATUS, startAction } from "./start.js";
import { createStartChooser } from "./startui.js";
import { AUTOSAVE_OFF, figureName, frameText, frameTotalText, gridText, saveText, tourText, zoomText } from "./bars.js";
import { DONE_TOAST, SKIP_TOAST, tipKeys, createTour, shouldStartTour, tourSteps } from "./tour.js";
import { createToast, createTourUi } from "./tourui.js";
import { startFrame } from "../../shared/src/frame.js";
import { startTips } from "../../shared/src/tips.js";
import { projectKeys, projectParts, projectZip } from "./projectfiles.js";
import { createExportWindow, rememberedAuthor } from "./export-dialog.js";
import { slideTiming, timingNames } from "./slideopts.js";
import { deckEntries, deckSourceName, slideDeck } from "./slidedeck.js";
import { readZip } from "../../shared/src/zip-read.js";
import { applyProjectIn, circuitChecker, reviewProject } from "./projectimport.js";
import { createProjectImport } from "./projectimport-ui.js";
import { createStatus } from "../../shared/src/editor/status.js";
import { createExports } from "../../shared/src/editor/exports.js";
import { mountOutputActions, outputFileName } from "../../shared/src/output-actions.js";
import { editableName } from "../../shared/src/shell.js";
import { resolveName } from "../../shared/src/projectname.js";
import { createFsmFollow, unbuiltNote } from "./fsmfollow.js";
import { sendToTiming, debouncedTiming } from "./sendtiming.js";

// Browser storage keys, set by mount() from options.storage (the tool's own prefix: "schematic-editor/" on its page,
// "figure-editor/" in the Figure Editor) and options.timingStorage (the Timing Diagram's, shared with its own page).
let AUTOSAVE, SAVES, OPTIONS, LAYOUT, THEME, TIMING_SOURCE, TIMING_SEND, TRUTH_TABLE;

// The parts a composite lends (R1): slide export, the Timing Diagram, ZIP export and the LaTeX truth table. On the Schematic
// Editor's own page they are absent: their sections and panes are hidden and these stay at their empty values.
let FORMATS = {}, KINDS = {}, SLIDE_LAYOUTS = {}, SPLITS = {}, MIX_KINDS = [], MIX_NAMES = {}, mixArrangements = () => [], mixId = () => "", mixOf = () => null;
let contentArea, defaultSlide, layoutThumb, nudgeRegion, slideOf = () => null, slideSize, slideSvg, splitsOf = () => ({}), withLayout, withSlide = (d) => d, withSplit;
let drawTiming, parseEdge, arrowLabelSizeOf, lineWidthOf, signalNameSizeOf, textSizeOf;
let zipStore, latexTable, parseTable;
let PARTS = { slide: false, timing: false, zip: false, latex: false, sim: false };
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  remove(k) { try { localStorage.removeItem(k); } catch { /* nothing to remove */ } },
};

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const snapStep = (p) => [Math.round(p[0]) || 0, Math.round(p[1]) || 0];
const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const frameKind = (what) => (what === "slide" ? "slide" : what === "timing" ? "timing" : "schematic");   // what the Export window's "frames of" choice holds, as a file-name kind
const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
const SEL = defineSelection(["elements", "wires", "ports", "labels"]);   // EC1.4: the shared selection over this tool's kinds
const none = SEL.none, total = SEL.total;

/** The keys, in one place: the "?" panel shows this table. */
export const KEYS = [
  ["W", "Wire tool: click to add corners; every leg is horizontal or vertical. Click a pin, junction or wire to finish; Enter ends the wire where it is; Backspace removes a corner"],
  ["D", "Diagonal legs on or off (off at the start): while on, the wire tool draws each leg straight at 45-degree steps (Alt for any angle)"],
  ["E", "Open the Elements pane"],
  ["P", "Port tool: click a point, a pin tip or a wire end to put an input or output port there"],
  ["T", "Label tool: click a point, then type the label (TeX such as $A_0$) in the panel and press Enter"],
  ["R", "Rotate the selected parts 90° counter-clockwise (or the part being placed)"],
  ["M", "Mirror the selected parts left to right, for elements the symbol pack marks mirrorable"],
  ["V", "Mirror the selected parts top to bottom (the same elements)"],
  ["Delete, Backspace", "Delete the selection"],
  ["0  1  X  Z", "Set the logic level the selected wires and elements are drawn at (low, high, unknown, floating)"],
  ["Selected wire", "The panel sets arrowheads (at either end or both) and a bus mark: a slash across the wire, with a label"],
  ["Ctrl+Z, Ctrl+Y", "Undo, redo (Ctrl+Shift+Z also redoes)"],
  ["Ctrl+C, Ctrl+V, Ctrl+A", "Copy, paste, select all"],
  ["Ctrl+S", "Save the figure as a .json file"],
  ["Ctrl+Enter", "In the Export window: export, from any field"],
  ["Export window: Up, Down", "Choose what to export; Tab walks the contents, options, files and buttons; Space ticks; Esc closes"],
  ["Arrow keys", "Move the selection (a grid step for parts, as the Grid control sets it; half a module for wires and labels); pan when nothing is selected"],
  ["Click a wire", "Select it (it is highlighted); Delete or Backspace removes it, Ctrl+Z brings it back"],
  ["Drag a wire", "Slide the run under the pointer sideways: the next runs stretch, the ends stay on their pins, one step at a time. One drag is one undo step"],
  ["Shift+click", "Add to or remove from the selection; while placing, keep placing"],
  ["Drag on empty canvas", "Box select"],
  ["Mouse wheel, + and −", "Zoom"],
  ["Space+drag, middle button+drag", "Pan"],
  ["F", "Fit the current view in the window"],
  ["Esc", "Cancel what you are doing, go back to Select, or clear the selection"],
  ["?", "Show or hide this list"],
];
/** WB2.1: in the Workbench (a host with module tabs) the Keys list adds these; the shell (figure-editor/src/index.js) handles them. */
export const MODULE_KEYS = [["Alt+PageDown", "Next module"], ["Alt+PageUp", "Previous module"], ["Ctrl+\\", "Split the workspace"], ["Ctrl+B", "Show or hide the side pane"]];

const BUTTON = "btn btn-sm fe-btn";
/** A button for a command: an icon (named for assistive tech and in its tooltip) or, with no icon, its text. */
const btn = (cmd, label, keys = "", extra = "", title = label) => {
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

export async function mount(root, options = {}) {
  const life = lifetime();   // what the editor registers on window, document and observers; destroy() gives it back
  const prefix = options.storage ?? "schematic-editor/", tprefix = options.timingStorage ?? `${prefix}timing-`;
  AUTOSAVE = `${prefix}autosave`; SAVES = `${prefix}saves`; OPTIONS = `${prefix}options`; LAYOUT = `${prefix}pane-layout`; THEME = `${prefix}private-theme`;
  TIMING_SOURCE = `${tprefix}source`; TIMING_SEND = `${tprefix}send`; TRUTH_TABLE = `${prefix}truth-table`;
  const parts = options.parts ?? {};
  PARTS = { slide: !!parts.slide, timing: !!parts.timing, zip: !!parts.zip, latex: !!parts.latex, func: !!parts.func, sv: !!parts.sv, sim: !!parts.sim, blocks: !!parts.blocks, interface: !!parts.interface, fsm: !!parts.fsm };
  if (parts.slide) ({ FORMATS, KINDS, LAYOUTS: SLIDE_LAYOUTS, SPLITS, MIX_KINDS, MIX_NAMES, mixArrangements, mixId, mixOf, contentArea, defaultSlide, layoutThumb, nudgeRegion, slideOf, slideSize, slideSvg, splitsOf, withLayout, withSlide, withSplit } = parts.slide);
  if (parts.timing) ({ drawTiming, parseEdge, arrowLabelSizeOf, lineWidthOf, signalNameSizeOf, textSizeOf } = parts.timing);
  if (parts.zip) ({ zipStore } = parts.zip);
  if (parts.latex) ({ latexTable, parseTable } = parts.latex);
  const modules = parts.modules ?? [];   // SHELL2.14: tools with a tab of their own (figure-editor/src/modules.js)
  const moduleKeys = modules.map((m) => m.key);
  const emit = options.emit ?? (() => {});
  if (options.migrate) migrateR1((k) => { try { return localStorage.getItem(k); } catch { return null; } }, (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } });
  const base = new URL(options.pack ?? "./symbol-pack/", document.baseURI);
  const say0 = (html) => { const s = options.host && root.querySelector(`[data-slot="status"]`); if (s) s.innerHTML = html; else root.innerHTML = html; };   // a host's shell is never wiped
  // U1.5: while the pack loads, the page shows a skeleton: a progress line and flat blocks where the toolbar and the left column will be
  const skeleton = createSkeleton(document, { message: "Loading the symbol pack…" });
  startTips();   // BUG46: [data-tip] tips are placed in the viewport, never clipped by a scrolling bar
  startFrame();   // --ui-top: the navbar's bottom edge, so the skeleton and the editor sit below it (shared/src/frame.js)
  if (options.host) root.append(skeleton); else root.replaceChildren(skeleton);
  let loaded;
  try {
    loaded = await loadPack(async (p) => {
      const r = await fetch(new URL(p, base));
      if (!r.ok) throw new Error(`${p}: HTTP ${r.status}`);
      return r.text();
    });
  } catch (e) {
    skeleton.remove();
    say0(`<p class="fe-status" role="alert">Could not load the symbol pack: ${esc(e.message)}</p>`);
    return null;
  }
  skeleton.remove();
  let pack = loaded;                                  // the active pack: the loaded one, or it drawn with a private theme

  // The editor's parts. On its own page it lays them out itself; embedded (options.host), the host has built the shell
  // (toolbar, section stack) and the editor fills the slots it finds: left, resizer, status (with dialogs), and each section.
  const tg = toolbarGroups();
  const paneDefs = [
    { title: "Elements", cls: "fe-palette fe-pane", views: ["figure"], html: `<div class="fe-cats"></div>` },
    { title: "Selection", cls: "fe-pane fe-selection-pane", views: ["figure"], html: `<section class="fe-props" aria-label="Selection"></section>` },
    { title: "Calculate", cls: "fe-pane fe-logic-mode", views: ["figure","timing","function","sv"], name: "fe-doc", html: `<label class="form-check"><input class="form-check-input" type="checkbox" name="fe-logic-calculation" checked> <span class="form-check-label">Calculate logic levels</span></label>
        <p class="fe-hint">Turn this off to clear calculated levels and set them manually. This choice is saved with the figure.</p>` },
    { title: "Export", cls: "fe-pane fe-export", views: ["figure"], name: "fe-doc", html: `<label class="form-label">Scale (%) <input class="form-control form-control-sm" type="number" name="fe-scale" min="10" max="1000" step="5"></label>
        <label class="form-label">Label size (pt) <input class="form-control form-control-sm" type="number" name="fe-labelpt" min="4" max="48" step="0.5"></label>
        <label class="form-check"><input class="form-check-input" type="checkbox" name="fe-tags"> <span class="form-check-label">Level tags (0, 1, X, Z)</span></label>
        <label class="form-label">Level tag size (pt) <input class="form-control form-control-sm" type="number" name="fe-tagpt" min="4" max="48" step="0.5"></label>
        <label class="form-check"><input class="form-check-input" type="checkbox" name="fe-tagcolour"> <span class="form-check-label">Match tag colour to logic level</span></label>
        <label class="form-check"><input class="form-check-input" type="checkbox" name="fe-netnames"> <span class="form-check-label">Show net names</span></label>
        <label class="form-check"><input class="form-check-input" type="checkbox" name="fe-exportdark"> <span class="form-check-label">Export in dark theme</span></label>
        <p class="fe-size" aria-live="polite"></p>` },
    { title: "Theme", cls: "fe-pane fe-theme", views: ["figure","timing","function","sv"], name: "fe-doc", html: `<label class="form-label">Canvas ${uiSelectHtml({ label: "Canvas", options: [["auto", "Auto (follows system)"], ["light", "Light"], ["dark", "Dark"]], attrs: { name: "fe-canvas" } })}</label>
        <p class="fe-theme-note"></p>
        <div class="fe-theme-buttons" role="group" aria-label="Theme">${btn("theme", "Private theme…")}${btn("themereset", "Default theme")}</div>
        <fieldset class="fe-levelcolours"><legend class="label-mono" data-tip="Colours are saved with the figure; defaults follow the theme.">Level colours</legend>
          <div class="fe-lc-head" aria-hidden="true"><span></span><span>Light</span><span>Dark</span><span></span></div>
          ${LEVELS.map((l) => `<div class="fe-lc-row" data-level="${l.value}"><span class="fe-lc-name">${l.value} <small>${l.name}</small></span><input type="color" data-mode="light" aria-label="Level ${l.value}, light canvas"><input type="color" data-mode="dark" aria-label="Level ${l.value}, dark canvas"><button type="button" class="${BUTTON}" data-lc-reset="${l.value}" aria-label="Level ${l.value} back to the theme default" data-tip="Back to the theme default">↺</button></div>`).join("")}
          <ul class="fe-lc-warnings" aria-live="polite"></ul>
          <div class="fe-theme-buttons">${btn("levelsreset", "Reset all to the defaults")}</div>
        </fieldset>` },
    { title: "Slide", cls: "fe-pane fe-slide-pane", views: [], name: "fe-doc", tip: "Configure slide size, layout, and regions. Drag regions in the slide view.", html: `<label class="form-check"><input class="form-check-input" type="checkbox" name="fe-slide-show"> <span class="form-check-label">Show the slide (instead of the canvas)</span></label>
        <label class="form-label">Slide size ${uiSelectHtml({ label: "Slide size", options: Object.entries(FORMATS).map(([k, v]) => [k, v.name]), attrs: { name: "fe-slide-format" } })}</label>
        <label class="form-label">Header and footer heights (cm) <span class="fe-pair"><input class="form-control form-control-sm" type="number" name="fe-slide-header" min="0" max="8" step="0.25" aria-label="Header height (cm)"><input class="form-control form-control-sm" type="number" name="fe-slide-footer" min="0" max="5" step="0.25" aria-label="Footer height (cm)"></span></label>
        <label class="form-label">Layout ${uiSelectHtml({ label: "Layout", options: layoutOptions(null), attrs: { name: "fe-slide-layout" } })}</label>
        <fieldset class="fe-slide-mix"><legend class="label-mono">Panes</legend>${MIX_KINDS.map((k) => `<label class="form-check"><input class="form-check-input" type="checkbox" data-mix-kind="${k}"> <span class="form-check-label">${MIX_NAMES[k]}</span></label>`).join("")}
          <label class="form-label">Arrangement ${uiSelectHtml({ label: "Arrangement", attrs: { name: "fe-slide-arrangement" } })}</label></fieldset>
        <fieldset class="fe-slide-outputs" data-outputs="table"><legend class="label-mono">Table columns</legend><div></div></fieldset>
        <fieldset class="fe-slide-outputs" data-outputs="kmap"><legend class="label-mono">K-maps for</legend><div></div></fieldset>
        <fieldset class="fe-splits"><legend class="label-mono">Dividers</legend>${Object.entries(SPLITS).map(([k, v]) => `<label class="form-label" data-split="${k}">${v.name} (%) <input class="form-control form-control-sm" type="number" min="${v.min}" max="${v.max}" step="1" name="fe-split-${k}" data-tip="${v.hint}"></label>`).join("")}<button type="button" class="${BUTTON}" data-cmd="splitsreset">Reset dividers to the layout's defaults</button></fieldset>
        <ul class="fe-slide-regions" aria-label="Regions"></ul>
        <div class="fe-theme-buttons" role="group" aria-label="Add a region">${btn("addschematic", "+ Schematic")}${btn("addtiming", "+ Timing")}${btn("addtruth", "+ Truth table")}${btn("addkmap", "+ K-map")}${btn("addtext", "+ Text")}</div>
        <label class="form-check"><input class="form-check-input" type="checkbox" name="fe-tmarker"> <span class="form-check-label">Mark the selected frame's step on the timing diagram</span></label>
        <label class="form-check"><input class="form-check-input" type="checkbox" name="fe-tcolour"> <span class="form-check-label">Colour the timing diagram like the nets (by level)</span></label>` },
    { tag: "div", cls: "fe-timing-controls", views: ["timing"], pane: "timing-controls", title: "Timing", html: "" },
    { title: "Node levels", cls: "fe-pane fe-node-levels", views: ["figure","timing"], html: `<p class="fe-hint">Levels apply to the selected cycle.</p><label class="form-label fe-nl-cycle-label">Cycle ${uiSelectHtml({ label: "Cycle being edited", attrs: { "data-nl-cycle": "" } })}</label>
        <div class="fe-node-level-list"></div>` },
    { title: "Frames", cls: "fe-pane fe-frames-pane", views: ["figure","timing","function","sv"], name: "fe-doc", tip: "Frame 0 holds initial levels; later frames correspond to timing steps.", html: `<div class="fe-theme-buttons" role="group" aria-label="Frames">${btn("framesfromtiming", "Fill from timing diagram")}${btn("framecapture", "Capture frame")}${btn("framerecapture", "Update selected")}</div>
        <ol class="fe-frame-list" aria-label="Frames"></ol>
        <div class="fe-theme-buttons" role="group" aria-label="Edit the selected frame">${btn("framerename", "Rename")}${btn("frameup", "Move up")}${btn("framedown", "Move down")}${btn("framedelete", "Delete")}</div>
        <label class="form-label">Export each frame as ${uiSelectHtml({ label: "Export each frame as", options: [["schematic", "Schematic"], ["timing", "Timing diagram"], ["slide", "Slide"]], value: "schematic", attrs: { name: "fe-frames-what" } })}</label>
        <div class="fe-theme-buttons" role="group" aria-label="Export cycles">${btn("framesexport", "Export cycles")}${btn("framesslide", "Export all on one slide")}</div>` },
    { title: "Backdrop", cls: "fe-pane fe-backdrop-pane", views: ["figure"], name: "fe-doc", html: `<div class="fe-theme-buttons">${btn("backdropopen", "Choose SVG or PNG…")}</div>
        <input type="file" class="fe-backdrop-file" accept=".svg,.png,image/svg+xml,image/png" hidden>
        <div class="fe-backdrop-controls" hidden>
          <label class="form-label">Opacity (%) <input class="form-control form-control-sm" type="number" name="fe-bd-opacity" min="0" max="100" step="5"></label>
          <label class="form-label">Scale (%) <input class="form-control form-control-sm" type="number" name="fe-bd-scale" min="5" max="2000" step="5"></label>
          <label class="form-label">Shift right, up (grid steps) <span class="fe-pair"><input class="form-control form-control-sm" type="number" name="fe-bd-x" step="1"><input class="form-control form-control-sm" type="number" name="fe-bd-y" step="1"></span></label>
          <div class="fe-theme-buttons">${btn("backdropremove", "Remove backdrop")}</div>
        </div>` },
    { title: "Warnings", cls: "fe-pane fe-warnings", html: `<ul></ul>` },
  ];
  const sectionHtml = {
    figure: `<div class="fe-stage">
        <svg class="fe-canvas" tabindex="0" role="application" aria-label="Figure canvas" xmlns="http://www.w3.org/2000/svg"></svg>
        <nav class="fe-hier" aria-label="Module level" hidden>${btn("closeblock", "Back", "", "", "Back to the level above")}<span class="fe-hier-path"></span></nav>
        <div class="fe-empty" hidden><h2>Empty figure</h2><p>${esc(EMPTY_STATUS.split(". Press")[0] + ".")}</p><p class="fe-empty-keys"><kbd>W</kbd> Wire <kbd>P</kbd> Port <kbd>T</kbd> Label <kbd>?</kbd> Keys</p></div>
      </div>`,
    timing: `<div class="fe-timing-body"></div>`,
    sim: `<div class="fe-simsec"></div>`,
    solver: `<div class="fe-modsec" data-mod="solver"></div>`,
    numbers: `<div class="fe-modsec" data-mod="numbers"></div>`,
    blocks: `<div class="fe-blocksec"></div>`,
    interface: `<div class="fe-ifsec"></div>`,
    fsm: `<div class="fe-fsmsec fe-modsec"></div>`,   // BUG30: laid out as a module section (its rail panes are docked in the host rail)
    spice: `<div class="fe-placeholder" data-placeholder="spice"></div>`,   // WB3.2: tabs with no tool yet (parts.placeholders names the ones a domain shows)
    waveforms: `<div class="fe-placeholder" data-placeholder="waveforms"></div>`,
    requirements: `<div class="fe-placeholder" data-placeholder="requirements"></div>`,
    document: `<div class="fe-placeholder" data-placeholder="document"></div>`,
    function: `<div class="fe-function"></div>`,
    sv: `<div class="fe-function fe-svsec"></div>`,
    // BUG24b: the Slide tab is the Slides tool (parts.modules, key "slide"); the built-in slide view and its section are gone
  };
  for (const key of moduleKeys) sectionHtml[key] = `<div class="fe-modsec" data-mod="${key}"></div>`;   // Requirements stops being a placeholder
  const keyRows = [...KEYS, ...(parts.tabs ? MODULE_KEYS : MODULE_KEYS.filter(([k]) => k === "Ctrl+B"))];
  // SHELL1.2: the page is the shared shell's: this tool lists its groups, panes, sections, status cells and keys
  const shell = createShell(root, {
    label: "Schematic Editor", openable: true,   // SHELL3: Open (the rail's) opens a file here
    groups: [{ raw: tg.name }, { label: "Tool", html: tg.tool }, { label: "Edit", html: tg.edit }, { label: "Clipboard", html: tg.clipboard }, { label: "View", html: tg.view }, { label: "Part snap: step for placing parts", html: tg.grid }, { label: "File", html: tg.file },
      { label: "Frames", role: "navigation", end: true, html: tg.frameexport + tg.frames }, { label: "Help", html: tg.help }, { label: "Open, save and export", html: tg.fileend }],
    inputs: tg.inputs,
    panes: paneDefs,
    sections: Object.entries(sectionHtml).filter(([name]) => options.host || name === "figure").map(([name, html]) => ({ name, html })),
    status: {
      leading: btn("tour", "Tour 0/0", "", "", "Replay the tour").replace(BUTTON, "fe-tourbtn"),
      cells: [{ cls: "fe-sb-match", hidden: true }, { cls: "fe-sb-grid", text: "Snap ½" }, { cls: "fe-sb-zoom", text: "100%" }, { cls: "fe-sb-frame", text: "No frames" }],
      keys: keyRows,
    },
  }, { host: !!options.host, life, embed: !!options.embed });

  hydrateSelects(root, document);   // SEL2b: every list in the panes is live before the code below reads it
  const $ = (s) => root.querySelector(s);
  const svg = $(".fe-canvas"), statusEl = $(".fe-status"), fileInput = $(".fe-file"), projectInput = $(".fe-project-file"), themeInput = $(".fe-theme-file");
  let nameEdit = null;   // NB2: the editable project name in the toolbar (set up below)
  const logicCalculationInput = $('[name="fe-logic-calculation"]'), propsEl = $(".fe-props"), selectionPane = $(".fe-selection-pane"), helpEl = shell.keys.el;
  const scaleInput = $('[name="fe-scale"]'), ptInput = $('[name="fe-labelpt"]'), tagPtInput = $('[name="fe-tagpt"]'), tagsInput = $('[name="fe-tags"]'), tagColourInput = $('[name="fe-tagcolour"]'), netNamesInput = $('[name="fe-netnames"]'), draftsInput = { checked: false }, canvasInput = $('[name="fe-canvas"]'), exportDarkInput = $('[name="fe-exportdark"]');
  // U1.5: zoom in the status bar; 100% is the opening view, 20 screen pixels to the module
  const view = createView(svg, loaded, { onCamera: (cam) => { const z = $(".fe-sb-zoom"); if (z) z.textContent = zoomText(cam.scale); } });

  // ---- state ---------------------------------------------------------------------------
  let doc = ensureFrameZero(D.newDoc());
  const history = createHistory({ encode: JSON.stringify, decode: JSON.parse });   // EC1.2: snapshots are frozen JSON strings
  // F22.2: while a module's inside is shown, `doc` is that module's body and `levels` holds the levels above it,
  // outermost first: {doc, past, future, name, instance, opened, cam, frame}. Save and autosave always write the whole file.
  const levels = [];
  let svPanel = null;
  let selection = none();
  let selectedJunction = null;
  let tool = "select";               // select | wire | port | label | place
  let placing = null;                // {type, rotation, params?}: params for a block
  let wiring = null;                 // {from: target, fromAt, via: [...]}
  let pendingLabel = null;           // {at, side}: a label waiting for its text
  let drag = null;
  const gest = createGesture({ history, getDoc: () => doc, setDoc: (d) => { doc = d; } });   // EC1.4: one drag is one history step
  let pointer = null;                // last pointer position, grid steps
  let hover = null, ghost = null, rubber = null, boxSel = null;
  let hoverWire = null;              // the wire under the pointer in Select, for a hover highlight and the resize cursor
  let diagonal = false;              // WIRE1: diagonal legs only while D has turned them on
  let clipboard = null, pasteCount = 0;
  let loadWarnings = [];
  let spaceHeld = false;
  let lastDrawing = null;
  let selectedFrame = 0;             // the frame chosen in the Frames list (level frames, F11.2)
  let timingTool = null, fitTimingWhenReady = false, refreshFramesWhenTimingReady = false;
  let linkedRenameDepth = -1;        // FX3: the length of the editor's undo stack just after a lane rename; the pane's Undo and Redo reach the net label only while that rename is the top step
  let settlingLinked = false;        // FX3: the circuit was just undone or redone for the pane; the pane's sync must not add a step or clear Redo
  let foldTimingSync = false;        // FX2: the frame sync that follows a lane rename joins the rename's undo step
  let loadingDesign = false, quietTiming = false, lastNamesKey = null;   // W3: a file is being opened; the host is setting the Timing Diagram itself
  const pendingTimingSteps = new Set();
  let refreshTruthPortList = () => {};
  let truthTableProjectChanged = () => {};
  let truthTableSnapshot = () => null;
  const framesWhat = $('[name="fe-frames-what"]');
  const typeset = new Map();         // TeX to parseTypeset's result (every label drawn is typeset once)

  const opt = { frame: null, scale: 1, labelPt: null, levelTags: false, levelTagPt: null, levelTagColour: false, netNames: true, timingMarker: true, timingColour: false, drafts: false, grid: 1, canvas: "auto", exportDark: false, ...(() => { try { return JSON.parse(store.get(OPTIONS) ?? "{}"); } catch { return {}; } })() };
  if (opt.grid !== 2) opt.grid = 1;   // snap for parts, in grid steps: 1 is half a module (default), 2 is a whole module
  if (!["auto", "light", "dark"].includes(opt.canvas)) opt.canvas = "auto";
  opt.exportDark = opt.exportDark === true;
  opt.netNames = opt.netNames !== false;
  opt.levelTagPt = Number.isFinite(+opt.levelTagPt) && +opt.levelTagPt >= 4 && +opt.levelTagPt <= 48 ? +opt.levelTagPt : 8;
  opt.levelTagColour = opt.levelTagColour === true;
  opt.drafts = false;   // draft elements are no longer offered
  delete opt.frame;   // the F10 frame option is replaced by the slide saved in the figure (F19)
  /** Snap a point (grid steps) to the part grid. Wires, ports and labels always snap to one step (half a module). */
  function snapPart(p) { const g = opt.grid; return [g * Math.round(p[0] / g) || 0, g * Math.round(p[1] / g) || 0]; }
  const saveOptions = () => { if (opt.rail) store.set(LAYOUT, layoutText(opt.rail.float)); return store.set(OPTIONS, JSON.stringify({ ...opt, rail: opt.rail ? railForOptions(opt.rail) : opt.rail })); };
  const editor = $(".fe");
  const paneWidth = (n, fallback) => Number.isFinite(Number(n)) ? Math.max(160, Math.min(480, Math.round(Number(n)))) : fallback;
  opt.leftPaneWidth = paneWidth(opt.leftPaneWidth, 160);   // BUG45: a new visitor starts at the minimum width
  function applyPaneWidths() {
    editor.style.setProperty("--fe-left-width", `${opt.leftPaneWidth}px`);
    for (const handle of root.querySelectorAll(".fe-resizer")) {
      handle.setAttribute("aria-valuemin", "160");
      handle.setAttribute("aria-valuemax", "480");
      handle.setAttribute("aria-valuenow", String(opt.leftPaneWidth));
    }
  }
  function resizePane(width) {
    opt.leftPaneWidth = paneWidth(width, opt.leftPaneWidth);
    applyPaneWidths();
  }
  applyPaneWidths();

  // ---- WB2.3: the Workbench's icon rail and flyout. The side column (.fe-left) is the flyout: it shows only the panes that are
  // open (a pane's open state is its <details open>, so every older piece of code that opens a pane still works), and the rail
  // has one button per pane the module in view lists. Pure state is in rail.js; this is the DOM. Not on the Schematic Editor's own page.
  const SHEET = !!parts.tabs;   // WB2.4: the Schematic Editor's own page has the rail too; a page with no tabs has no ⋯ sheet, so it keeps the rail on a phone
  const SLIDE_DEFAULT = { slide: true };   // SHELL4: a first session here starts with the wrench slid down; a saved choice wins
  const railFresh = !opt.rail;
  opt.rail = normalizeRail({ ...opt.rail, float: loadLayout(store.get(LAYOUT), opt.rail?.float, SLIDE_DEFAULT) }, SLIDE_DEFAULT);   // RAIL1b: the layout is its own saved part
  if (railFresh && !SHEET && fitFor(root.querySelector(".fe")?.clientWidth) === "narrow") opt.rail.open.figure = [];   // a first visit on a phone starts with the canvas clear
  const leftEl = shell.left;
  let shownNow = [], panesFor = null;   // the modules on screen, first one left or top; panesFor: those the panes follow
  const panesCtl = shell.mountPanes({
    rail: opt.rail, getView: () => opt.view, getShown: () => (shownNow.length ? shownNow : null), sheet: SHEET, save: saveOptions, selectionPane,
    onRefit: (wasPush, push) => { if (opt.view === "figure" && needsRefit(wasPush, push, view.isFitted())) view.refit(); },   // the canvas moved with the flyout: a view still at its fit is fitted again, once
  });
  const { railEl, railShow, openSelectionPane } = panesCtl;
  for (const handle of root.querySelectorAll(".fe-resizer")) {
    handle.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      handle.setPointerCapture(e.pointerId);
      const move = (event) => {
        const bounds = editor.getBoundingClientRect(), edge = railEl && !railEl.hidden ? railEl.offsetWidth : 0;
        resizePane(opt.rail?.dock === "right" && railEl ? bounds.right - event.clientX - edge : event.clientX - bounds.left - edge);
      };
      const done = () => {
        handle.removeEventListener("pointermove", move);
        handle.removeEventListener("pointerup", done);
        handle.removeEventListener("pointercancel", done);
        handle.removeEventListener("lostpointercapture", done);
        saveOptions();
      };
      handle.addEventListener("pointermove", move);
      handle.addEventListener("pointerup", done, { once: true });
      handle.addEventListener("pointercancel", done, { once: true });
      handle.addEventListener("lostpointercapture", done, { once: true });   // BUG1: a pointer lost to a tab switch or back navigation no longer leaves the resizer following the mouse
    });
    handle.addEventListener("keydown", (e) => {
      const width = resizeKey(e.key, opt.leftPaneWidth, railEl ? opt.rail.dock : "left");   // WB2.3: on the right dock the arrows are mirrored
      if (width !== null) {
        e.preventDefault();
        resizePane(width);
        saveOptions();
      }
    });
  }
  const placeholders = Array.isArray(parts.placeholders) ? parts.placeholders : [], placeholderKeys = placeholders.map((p) => p.key);
  const workspaceViews = ["figure", "timing", ...(PARTS.sim ? ["sim"] : []), ...(PARTS.func ? ["function"] : []), ...(PARTS.sv ? ["sv"] : []), ...(PARTS.blocks ? ["blocks"] : []), ...(PARTS.interface ? ["interface"] : []), ...(PARTS.fsm ? ["fsm"] : []), ...moduleKeys, ...placeholderKeys];
  const savedPanes = opt.workspacePanes && typeof opt.workspacePanes === "object" ? opt.workspacePanes : {};
  /**
   * WB2.1: the sections share one cell of the stack. The one in view (opt.view) is on screen, with at most one more beside it
   * (a layout preset), in rows sized by their shares. The rest stay laid out at full size but hidden and inert (data-off), so
   * each keeps its camera, scroll, caret and selection. A host with module tabs (parts.tabs, the Workbench) has its tabs follow.
   */
  function setWorkspacePanes(panes) {
    let values = workspaceViews.map((key) => Math.max(0, Number(panes[key]) || 0));
    if (!values.some(Boolean)) values = workspaceViews.map((key) => (key === "figure" ? 100 : 0));
    const sum = values.reduce((total, value) => total + value, 0);
    opt.workspacePanes = Object.fromEntries(workspaceViews.map((key, i) => [key, values[i] * 100 / sum]));
    const active = workspaceViews.includes(opt.view) ? opt.view : "figure";
    let shown = parts.tabs?.shownPair(opt.workspacePanes, workspaceViews, active) ?? [active];
    // WB2.2: two modules sit side by side (1024 px and up) or stacked, with a divider between; under 600 px one shows. The
    // shares stay as saved, so a window made wide again brings the pair back.
    const how = parts.tabs ? parts.tabs.orientationFor(editor.clientWidth || 1280, opt.splitChoice) : "single";
    if (how === "single") shown = shown.slice(0, 1);
    shownNow = shown;
    const pair = shown.length === 2, side = pair && how === "side";
    const ratio = pair ? parts.tabs.ratioOf(opt.workspacePanes, shown[0], shown[1]) : 50;
    const tracks = `minmax(0, ${ratio}fr) 6px minmax(0, ${100 - ratio}fr)`, one = "minmax(0, 1fr)";
    editor.style.setProperty("--fe-stack-cols", side ? tracks : one);
    editor.style.setProperty("--fe-stack-rows", pair && !side ? tracks : one);
    if (pair) editor.dataset.split = how; else delete editor.dataset.split;
    editor.dataset.splitChoice = opt.splitChoice || "auto";
    for (const sec of root.querySelectorAll(".fe-stack > .fe-sec")) {
      if (sec.closest(".fe-modsec")) continue;   // SHELL2.14: a module tool's own section
      const at = shown.indexOf(sec.dataset.sec), track = String(at * 2 + 1);
      sec.style.gridColumn = side && at >= 0 ? track : "1 / -1";
      sec.style.gridRow = !side && at >= 0 ? track : "1 / -1";
      sec.dataset.slot = String(at + 1);
      sec.toggleAttribute("data-off", at < 0);
      sec.inert = at < 0;
    }
    placeDivider(pair, side, ratio);
    for (const tab of root.querySelectorAll("[data-tab]")) {
      const on = tab.dataset.tab === active;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      tab.toggleAttribute("data-shown", !on && shown.includes(tab.dataset.tab));
    }
    if (panesFor !== null && panesFor !== shown.join()) followPanes();
  }
  /** The side panes and rail list every module on screen (both of a split view). */
  function followPanes() {
    panesFor = shownNow.join();
    showPanes(root, shownNow);
    railShow();
  }
  /** WB2.2: the divider between a pair (a separator: drag it, or arrows, Home and End); made once, in the stack. */
  let divider = null;
  function placeDivider(pair, side, ratio) {
    const stack = root.querySelector(".fe-stack");
    if (!parts.tabs || !stack) return;
    if (!divider) {
      divider = document.createElement("div");
      divider.className = "fe-divider"; divider.tabIndex = 0;
      divider.setAttribute("role", "separator");
      divider.setAttribute("aria-valuemin", String(parts.tabs.RATIO_MIN)); divider.setAttribute("aria-valuemax", String(parts.tabs.RATIO_MAX));
      stack.append(divider);
      const setRatio = (r) => {
        if (shownNow.length !== 2) return;
        setWorkspacePanes(Object.fromEntries(workspaceViews.map((k) => [k, k === shownNow[0] ? r : k === shownNow[1] ? 100 - r : 0])));
      };
      const settle = () => { saveOptions(); setTimeout(() => { window.dispatchEvent(new Event("resize")); timingTool?.render(); }, 50); };
      divider.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || shownNow.length !== 2) return;
        e.preventDefault(); divider.focus();
        divider.setPointerCapture(e.pointerId);
        divider.dataset.dragging = "";
        const move = (event) => {
          const box = stack.getBoundingClientRect(), side = editor.dataset.split === "side";
          setRatio(parts.tabs.clampRatio(side ? (event.clientX - box.left) * 100 / box.width : (event.clientY - box.top) * 100 / box.height));
        };
        const done = () => {
          delete divider.dataset.dragging;
          divider.removeEventListener("pointermove", move);
          settle();
        };
        divider.addEventListener("pointermove", move);
        divider.addEventListener("pointerup", done, { once: true });
        divider.addEventListener("pointercancel", done, { once: true });
      });
      divider.addEventListener("dblclick", () => { setRatio(50); settle(); });
      divider.addEventListener("keydown", (e) => {
        if (e.ctrlKey || e.altKey || e.metaKey) return;
        const next = parts.tabs.dividerKey(e.key, parts.tabs.ratioOf(opt.workspacePanes, shownNow[0], shownNow[1]), editor.dataset.split);
        if (next === null) return;
        e.preventDefault(); e.stopPropagation();   // the editor's arrow keys pan the canvas
        setRatio(next); settle();
      });
    }
    divider.hidden = !pair;
    if (!pair) return;
    divider.style.gridColumn = side ? "2" : "1 / -1";
    divider.style.gridRow = side ? "1 / -1" : "2";
    divider.setAttribute("aria-orientation", side ? "vertical" : "horizontal");
    divider.setAttribute("aria-valuenow", String(Math.round(ratio)));
    const name = (k) => root.querySelector(`[data-tab="${k}"]`)?.textContent.trim() ?? k;
    divider.setAttribute("aria-label", `Divider between ${name(shownNow[0])} and ${name(shownNow[1])}`);
  }
  setWorkspacePanes(savedPanes);
  // the Workbench changing width can change how a pair is laid out (side by side, stacked, one module)
  if (parts.tabs && typeof ResizeObserver !== "undefined") {
    let lastHow = null;
    life.observe(new ResizeObserver(() => {
      const how = parts.tabs.orientationFor(editor.clientWidth || 1280, opt.splitChoice);
      if (lastHow !== null && how !== lastHow) setWorkspacePanes(opt.workspacePanes);
      lastHow = how;
    }), editor);
  }
  const drawOpts = () => ({
    typeset, labelPt: opt.labelPt ?? undefined, levelTags: opt.levelTags,
    levelTagPt: opt.levelTagPt ?? undefined, levelTagColour: opt.levelTagColour,
    netNames: opt.netNames, scale: opt.scale,
    preserveLevels: true,
  });

  /** The status line. An error is bold and announced at once, and stays until the next message. */
  let lastLabelProblems = "";
  const statusLine = createStatus(statusEl, { title: true, alert: true, onSay: (m) => emit("status", m) });   // SCH2: the shared status line
  const status = (msg, error = false) => statusLine.say(msg, error);
  const statusNodesMarkup = (nodes) => nodes.map((node) =>
    `<${node.tag}${node.attrs.map(([key, value]) => ` ${key}="${esc(value)}"`).join("")}>${statusNodesMarkup(node.children)}</${node.tag}>`).join("");
  function statusWithNodes(names, detail) {
    const label = names.length === 1 ? "Node " : "Nodes ";
    status(`${label}${names.join(", ")} ${detail}`);
    const revision = statusLine.revision;
    const pairs = names.map((name) => {
      try { return [name, shownTex(name)]; } catch { return [name, null]; }
    });
    typesetAll(pairs.map(([, tex]) => tex).filter(Boolean), typeset).then(() => {
      if (revision !== statusLine.revision) return;
      const math = (name, tex) => {
        const parsed = tex && typeset.get(tex);
        if (!parsed?.ok) return esc(name);
        const x = parsed.left * 1000, y = -parsed.height * 1000;
        const width = parsed.width * 1000, height = (parsed.height + parsed.depth) * 1000;
        return `<svg role="img" aria-label="${esc(name)}" viewBox="${x} ${y} ${width} ${height}" width="${parsed.width}em" height="${parsed.height + parsed.depth}em" style="vertical-align:-${parsed.depth}em"><g color="currentColor">${statusNodesMarkup(parsed.nodes)}</g></svg>`;
      };
      statusEl.innerHTML = `${esc(label)}${pairs.map(([name, tex]) => math(name, tex)).join(", ")} ${esc(detail)}`;
    });
  }

  // ---- the private theme (kept in this browser only) ----------------------------------------
  let privateRoles = null;                             // a loaded private theme's roles, or null

  /**
   * The dark roles: every role the pack's theme has, read from the site's --fig-dark-<role> properties by
   * name (the editor holds no colour of its own). A role the page does not publish keeps the pack's colour.
   */
  function darkRoles() {
    const style = getComputedStyle(root), ctx = document.createElement("canvas").getContext("2d"), out = {};
    for (const name of Object.keys(loaded.baseTheme.roles)) {
      const raw = style.getPropertyValue(`--fig-dark-${name}`).trim();
      if (!raw) continue;
      if (!CSS.supports("color", raw)) continue;
      ctx.fillStyle = raw;                                  // the canvas parses any CSS colour and reads it back as #rrggbb
      if (/^#[0-9a-f]{6}$/i.test(ctx.fillStyle)) out[name] = ctx.fillStyle.toUpperCase();
    }
    return out;
  }
  /** The pack drawn for the light or dark canvas. A private theme, if loaded, overrides the dark roles. */
  function packFor(dark) {
    const roles = { ...(dark ? darkRoles() : {}), ...(privateRoles ?? {}), ...levelRoles(doc.style?.levels, dark) };   // the figure's own level colours (F17) win
    return Object.keys(roles).length ? loaded.withTheme(roles) : loaded;
  }
  /** Is the site showing its dark look? Read from the site's own role (the toggle swaps stylesheets), not the OS setting, which the toggle can override. */
  function siteIsDark() { return isDark({ doc: root.ownerDocument, win: root.ownerDocument.defaultView }); }   // BUG33: the body class, not tokens that lag a sheet swap
  const canvasIsDark = () => opt.canvas === "dark" || (opt.canvas === "auto" && siteIsDark());
  /** Rebuild the drawing pack for the canvas theme in force, and tell the CSS which plate to show. */
  let levelsKey = "";   // the figure's level colours as last applied to the canvas pack
  function applyLevels() {
    const key = JSON.stringify(doc.style?.levels ?? {});
    if (key !== levelsKey) { levelsKey = key; applyCanvas(); }
  }
  function applyCanvas() {
    const dark = canvasIsDark();
    pack = packFor(dark);
    setTheme({ site: siteIsDark(), canvas: dark }, { doc: root.ownerDocument });
    view.setSymbols(pack);
  }
  function applyTheme(text, announce) {
    privateRoles = parsePrivateTheme(text);
    applyCanvas();
    if (announce) store.set(THEME, text);
  }
  const savedTheme = store.get(THEME);
  if (savedTheme) { try { applyTheme(savedTheme, false); } catch { privateRoles = null; store.remove(THEME); } }
  applyCanvas();
  // The site's toggle and the OS setting both swap its stylesheets; follow them when the canvas is on Auto.
  let swapTimer = null;
  const onSheet = () => { clearTimeout(swapTimer); swapTimer = setTimeout(() => { if (opt.canvas === "auto") { applyCanvas(); render(); renderPalette(); timingTool?.render(); } }, 0); };
  life.on(document, "site-theme-loaded", onSheet);   // BUG32: the sheet finished loading after the flip
  life.observe(new MutationObserver(() => { clearTimeout(swapTimer); swapTimer = setTimeout(() => { if (opt.canvas === "auto") { applyCanvas(); render(); renderPalette(); timingTool?.render(); } }, 60); }), document.head, { subtree: true, attributes: true, attributeFilter: ["rel", "disabled", "href", "media"] });

  // ---- typesetting (MathJax, once per distinct label) -------------------------------------------
  const queueTypeset = createTypesetQueue({ needed: () => texNeeded(doc, pack, { levelTags: opt.levelTags }), cache: typeset, redraw: () => render() });

  // ---- rendering -------------------------------------------------------------------------
  function render() {
    applyLevels();
    lastDrawing = view.render({
      doc, pack, selection, selectedJunction, ghost, rubber, hover, hoverWire, box: boxSel,
      typeset, labelPt: opt.labelPt ?? undefined, levelTags: opt.levelTags,
      levelTagPt: opt.levelTagPt ?? undefined, levelTagColour: opt.levelTagColour, netNames: opt.netNames,
    });
    if (lastDrawing.pending.length) queueTypeset();
    if (supersededInUse().join() !== paletteUsed.join() || moduleKey() !== paletteModules) renderPalette();
    updateUI();
    syncTimingSelection();
    syncEmptyState();
  }

  // The "Empty figure" hint shows after that start choice, until the figure has anything in it.
  let emptyChosen = false;
  function syncEmptyState() {
    const el = $(".fe-empty"); if (!el) return;
    if (emptyChosen && (doc.elements.length || doc.wires.length || doc.ports.length || doc.labels?.length)) emptyChosen = false;
    el.hidden = !emptyChosen;
  }

  // HF1.2: a type the pack has replaced (full_adder, decoder2to4, mux2) shows in the palette only while an open figure uses it
  let paletteUsed = [], paletteModules = "";
  function moduleKey() { return `${insideModule() ?? ""}|${Object.keys(doc.modules ?? {}).join()}`; }
  const supersededInUse = () => { const cur = new Set(pack.types()); return [...new Set(doc.elements.map((e) => e.type))].filter((t) => !cur.has(t) && pack.allTypes().includes(t)).sort(); };
  function renderPalette() {
    const tile = (t) => {
      const draft = pack.statusOf(t) !== "approved", family = pack.parametersOf(t, doc.elements);
      return `<li><button type="button" class="fe-part${draft ? " is-draft" : ""}" data-type="${esc(t)}"${family.length ? ' aria-haspopup="dialog"' : ""} data-tip="${esc(pack.def(t).description)}${draft ? " (draft)" : ""}">${thumbnail(pack, t)}<span>${esc(partName(t))}</span>${family.length ? `<em class="fe-fam" aria-hidden="true">${esc(family.map((q) => (typeof q.default === "number" ? `${q.values[0]}–${q.values.at(-1)}` : q.values.join("/"))).join(" · "))}</em>` : ""}${draft ? '<em class="fe-draft">draft</em>' : ""}</button></li>`;
    };
    const preset = (p) => `<li><button type="button" class="fe-part" data-preset="${esc(p.id)}" data-tip="${esc(p.name)}: a block with these pins; size, shape, pins and labels can all be changed">${blockThumbnail(pack, p.params)}<span>${esc(p.name)}</span></button></li>`;
    paletteUsed = supersededInUse();
    paletteModules = moduleKey();
    // F22.2: the file's modules, each placed as a block (an instance); one that contains the module shown is not offered
    const inside = insideModule(), names = Object.keys(doc.modules ?? {});
    const moduleTile = (name) => {
      const ok = canPlace(doc.modules, name, inside);
      const tip = ok ? `${name}: a block for this module. Double-click a placed block to open it.` : name === inside ? "A module cannot contain itself." : `${name} contains ${inside}, so it cannot go inside it.`;
      return `<li><button type="button" class="fe-part" data-module="${esc(name)}"${ok ? "" : " disabled"} data-tip="${esc(tip)}">${blockThumbnail(pack, instanceParams(name, doc.modules[name]))}<span>${esc(name)}</span></button></li>`;
    };
    const sectionList = paletteSections(pack, paletteUsed);   // SE2: an accordion, every section closed until one is opened
    const shown = openSection(opt.cats, [...(names.length ? ["modules"] : []), ...sectionList.map((s) => s.id)]);
    const modulesHtml = names.length
      ? `<details class="fe-cat" name="fe-cats" data-cat="modules"${shown === "modules" ? " open" : ""}><summary class="fe-cat-head label-mono">Modules <span class="fe-count">${names.length}</span></summary><nav aria-label="Modules"><ul class="fe-blocks">${names.map(moduleTile).join("")}</ul></nav></details>`
      : "";
    $(".fe-palette .fe-cats").innerHTML = modulesHtml + sectionList.map((s) => {
      const open = shown === s.id;
      const items = s.presets ? PRESETS.map(preset) : s.types.map(tile);
      return `<details class="fe-cat" name="fe-cats" data-cat="${esc(s.id)}"${open ? " open" : ""}><summary class="fe-cat-head label-mono">${esc(s.title)} <span class="fe-count">${items.length}</span></summary><nav aria-label="${esc(s.title)}"><ul class="${s.presets ? "fe-blocks" : "fe-parts"}">${items.join("")}</ul></nav></details>`;
    }).join("");
  }
  // which sections are open is a per-viewer convenience, kept with the other options
  root.querySelector(".fe-palette").addEventListener("toggle", (e) => {
    const id = e.target.dataset?.cat;
    if (id) { opt.cats = toggled(opt.cats, id, e.target.open); saveOptions(); }
  }, true);

  // ---- families: a popover chooses the size or count before placing (F21.1) ----
  const PARAM_NAMES = { n: "Inputs or channels", k: "Select lines", bits: "Bits", addr_bits: "Address bits", data_bits: "Data bits", words: "Words", variant: "Variant" };
  let familyPop = null;
  function closeFamily() { familyPop?.remove(); familyPop = null; }
  function openFamily(tile, type, viaKeyboard) {
    closeFamily();
    const params = pack.parametersOf(type, doc.elements), pick = Object.fromEntries(params.map((q) => [q.name, q.default]));
    const chosenNow = () => Object.fromEntries(Object.entries(pick).filter(([k, v]) => v !== params.find((q) => q.name === k).default));
    const place = () => {
      const chosen = chosenNow();
      if (!pack.offers(type, chosen, doc.elements)) return;   // never a draft combination the figure does not already draw
      closeFamily();
      startPlacing(type, viaKeyboard, Object.keys(chosen).length ? chosen : null);
    };
    const pop = document.createElement("div");
    pop.className = "fe-popover"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", `${type}: choose a size`);
    pop.innerHTML = `<p class="label-mono">${esc(type)}</p>${params.map((q) => `<fieldset><legend>${esc(PARAM_NAMES[q.name] ?? q.name)}</legend><div class="fe-pop-values">${q.values.map((v) => `<button type="button" data-p="${esc(q.name)}" data-v="${v}" aria-pressed="${v === q.default}">${v}</button>`).join("")}</div></fieldset>`).join("")}${params.length > 1 ? `<button type="button" class="${BUTTON} fe-pop-place">Place</button>` : ""}<p class="fe-hint">Default: ${params.map((q) => q.default).join(", ")}. Esc closes.</p>`;
    pop.addEventListener("click", (e) => {
      const b = e.target.closest("[data-v]");
      if (b) {
        pick[b.dataset.p] = params.find((q) => q.name === b.dataset.p).values.find((v) => String(v) === b.dataset.v);   // a number or a word
        for (const x of pop.querySelectorAll(`[data-p="${b.dataset.p}"]`)) x.setAttribute("aria-pressed", String(x === b));
        if (params.length === 1) place();   // one choice: the click places
        else pop.querySelector(".fe-pop-place").disabled = !pack.offers(type, chosenNow(), doc.elements);
      }
      if (e.target.closest(".fe-pop-place")) place();
    });
    pop.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeFamily(); tile.focus(); } e.stopPropagation(); });
    const r = tile.getBoundingClientRect();
    pop.style.left = `${Math.min(r.left, window.innerWidth - 260)}px`; pop.style.top = `${r.bottom + 4}px`;
    document.body.append(pop);
    familyPop = pop;
    pop.querySelector('[aria-pressed="true"]')?.focus();
  }
  for (const t of ["click", "keyup", "pointerup"]) life.on(root, t, () => { if (opt.view !== "figure") syncRailHistory(); });   // BUG38: Timing's own edits
  life.on(document, "pointerdown", (e) => { if (familyPop && !familyPop.contains(e.target) && !e.target.closest(".fe-part")) closeFamily(); });

  // BUG38: the rail's Undo and Redo show the history the click goes to: Timing's own on its tab, the document's elsewhere
  // BUG40: the history for the rail on `view`: the document's on the schematic views, the tab's own elsewhere, none (buttons off) for a tab without one
  const docHistory = {
    undo() { const prev = history.undo(doc); if (prev) { const current = doc; doc = prev; prune(); changed("Undone.", current); } },
    redo() { const next = history.redo(doc); if (next) { const current = doc; doc = next; prune(); changed("Redone.", current); } },
    get canUndo() { return history.canUndo; }, get canRedo() { return history.canRedo; },
  };
  const tabHistories = () => { try { return { blocks: blocksSection, interface: ifSection, fsm: fsmSection, sim: simSection, requirements: moduleState.get("requirements")?.tool, docgen: moduleState.get("docgen")?.tool }; } catch { return {}; } };   // not yet declared early in start-up: none
  const historyFor = (view = opt.view) => railHistoryFor(view, { doc: docHistory, tabs: tabHistories() });
  function syncRailHistory() {
    const timing = opt.view === "timing" && root.querySelector('[data-do="undo"]');
    const on = (act) => root.querySelector(`[data-do="${act}"]`)?.getAttribute("aria-disabled") !== "true";
    const h = historyFor();
    const st = opt.view === "timing" ? railHistoryState(timing ? { canUndo: on("undo"), canRedo: on("redo") } : null, history) : { canUndo: !!h?.canUndo, canRedo: !!h?.canRedo };
    for (const [cmd, v] of [["undo", st.canUndo], ["redo", st.canRedo]]) { const b = root.querySelector(`[data-cmd="${cmd}"]`); if (b) b.disabled = !v; }
  }

  function updateUI() {
    logicCalculationInput.checked = logicModeOf(doc) === "calculated";
    renderNodeLevels();
    const has = total(selection) > 0;
    const set = (cmd, enabled) => { const b = root.querySelector(`[data-cmd="${cmd}"]`); if (b) b.disabled = !enabled;   /* a host may leave out any button */ };
    const mirrorable = (placing && pack.mirrorable(placing.type)) ||
      selection.elements.some((id) => pack.mirrorable(doc.elements.find((e) => e.id === id)?.type));
    set("rotate", placing || selection.elements.length);
    set("mirror", mirrorable);
    set("mirrorv", mirrorable);
    set("delete", has);
    set("copy", has);
    set("paste", !!clipboard);
    syncRailHistory();
    for (const t of ["select", "wire", "port", "label", "solder"]) root.querySelector(`[data-cmd="${t}"]`)?.setAttribute("aria-pressed", String(tool === t));
    root.querySelector(`[data-cmd="gridhalf"]`)?.setAttribute("aria-pressed", String(opt.grid === 1));
    root.querySelector(`[data-cmd="gridfull"]`)?.setAttribute("aria-pressed", String(opt.grid === 2));
    { const g = $(".fe-sb-grid"); if (g) g.textContent = gridText(opt.grid); }
    { const n = $(".fe-name-title"); if (n) { n.textContent = figureName(doc.title); nameEdit?.refreshLabel(); } }
    svg.dataset.tool = tool;
    { const bar = $(".fe-hier"); if (bar) { bar.hidden = !levels.length; bar.querySelector(".fe-hier-path").textContent = levels.length ? levelPath() : ""; } }

    renderProps();
    const warnings = [...loadWarnings, ...D.lint(doc, pack)];
    const labelProblems = lastDrawing ? lastDrawing.problems.filter((p) => !p.endsWith("not typeset yet")) : [];
    warnings.push(...labelProblems);
    // A label that cannot be drawn is left out of the drawing: say so in the status line, once per new set of problems.
    const labelKey = labelProblems.join("; ");
    if (labelKey !== lastLabelProblems) {
      lastLabelProblems = labelKey;
      if (labelProblems.length) status(`Not drawn: ${labelProblems.join("; ")}.`, true);
    }
    $(".fe-warnings ul").innerHTML = warnings.map((w) => `<li>${esc(w)}</li>`).join("");
    $(".fe-warnings").hidden = !warnings.length;
    if (lastDrawing) {
      const { widthCm, heightCm } = exportSize(lastDrawing, opt.scale);
      syncSlide(); renderFrames(); syncLevels();
      $(".fe-size").textContent = lastDrawing.box ? `File size: ${widthCm.toFixed(2)} × ${heightCm.toFixed(2)} cm${opt.scale === 1 ? " (real size)" : ""}` : "Nothing to export yet.";
    }
    $(".fe-theme-note").textContent = privateRoles
      ? "Private theme loaded. It is kept in this browser only and is never saved in a figure or sent anywhere."
      : `Default theme (${loaded.theme.theme}) from the symbol pack${root.dataset.canvas === "dark" ? ", with the dark canvas mapping" : ""}.`;
  }

  // ---- the properties panel ---------------------------------------------------------------
  const SIDE_OPTS = [["", "centred"], ["left", "left"], ["right", "right"], ["up", "above"], ["down", "below"]];
  const levelOpts = () => [["", "none"], ...LEVELS.map((l) => [l.value, `${l.value}: ${l.name}`, !pack.levelColour(l.value)])];
  const junctionIsFourWay = (id) => (junctionCounts(doc).get(id) ?? 0) >= pack.theme.junction.min_wires;

  const BLOCK_PIN_FIELDS = { blkLeft: "left", blkRight: "right", blkTop: "top", blkBottom: "bottom" };
  // Size and position rows for a group of labels; `styled` remembers which labels each row set drives.
  let styled = {};
  const styleFields = (which, keys, values) => {
    styled[which] = keys;
    for (const prop of ["size", "dx", "dy"]) {
      const all = new Set(keys.map((k) => labelStyleOf(doc, k)[prop] ?? (prop === "size" ? "" : 0)));
      values[`ls:${which}:${prop}`] = all.size === 1 ? String([...all][0]) : "";
    }
    return field("Size (pt)", `ls:${which}:size`, 'type="number" min="4" max="48" step="0.5" placeholder="default"', "Text size in points; empty uses the figure's size") +
      pair(field("X", `ls:${which}:dx`, 'type="number" min="-40" max="40" step="0.5"', "Move right, in grid steps (negative moves left)") +
        field("Y", `ls:${which}:dy`, 'type="number" min="-40" max="40" step="0.5"', "Move up, in grid steps (negative moves down)"));
  };
  const SIZE_TIP = 'data-tip="A side needs one more module than it has pins."';
  const PIN_TIP = 'data-tip="Comma-separated pin names; append an optional label after a colon."';
  const blockFields = (el, values) => {
    const g = geometryOf(el.params), pins = Object.keys(g.pins);
    return group("Block", choice("Shape", "blkShape", SHAPES.map((s) => [s, s])) +
        pair(field("Width", "blkW", `type="number" min="1" step="1" ${SIZE_TIP}`, "Width (modules)") + field("Height", "blkH", `type="number" min="1" step="1" ${SIZE_TIP}`, "Height (modules)"))) +
      group("Block text", field("Text", "blkLabel", "", "Text in the block (TeX or words)") + styleFields("block", [`block:${el.id}`], values)) +
      group("Pins", [["Left", "blkLeft"], ["Right", "blkRight"], ["Top", "blkTop"], ["Bottom", "blkBottom"]].map(([side, name]) => field(side, name, PIN_TIP, `Pins on the ${side.toLowerCase()}`)).join("")) +
      (pins.length ? group("Pin labels", styleFields("pins", pins.flatMap((n) => [`pin:${el.id}.${n}`, `pinname:${el.id}.${n}`]), values)) : "");
  };

  function propsModel() {
    const only = (list) => list.length === 1 && total(selection) === 1;
    const text = {}, values = {};
    const wires = selection.wires.map((id) => doc.wires.find((w) => w.id === id)).filter(Boolean);
    const els = selection.elements.map((id) => doc.elements.find((e) => e.id === id)).filter(Boolean);
    let html = "", key;
    styled = {};
    if (pendingLabel) {
      key = "pending";
      html = `<p>New label at [${pendingLabel.at.join(", ")}]</p>${field("Label text (TeX, such as $A_0$)", "pendingText", 'data-tip="Press Enter to add the label; Escape cancels."')}`;
    } else if (selectedJunction && junctionIsFourWay(selectedJunction)) {
      const j = doc.junctions.find((x) => x.id === selectedJunction);
      key = `junction:${selectedJunction}`;
      html = `<p><strong>Four-way junction</strong> at [${j.at.join(", ")}]</p>` +
        choice("Solder dot", "junctionConnected", [["true", "Present - connected"], ["false", "Absent - paths stay separate"]]) +
        "";
      values.junctionConnected = String(D.junctionConnected(doc, selectedJunction));
    } else if (only(selection.elements)) {
      const el = doc.elements.find((e) => e.id === selection.elements[0]);
      const def = el && pack.defFor(el);
      key = `el:${el?.id}`;
      html = `<p class="fe-ident" data-text="elDesc"></p><p class="fe-meta"><span data-tip="Position">⌖ <b data-text="elPos"></b></span><span data-tip="Rotation">⟳ <b data-text="elRot"></b></span><span data-tip="Mirror">⇋ <b data-text="elMirror"></b></span></p>` +
        group("Label", field("Text", "elLabel", "", "Label (TeX, such as $R_1$)") + (el ? styleFields("element", [`element:${el.id}`], values) : ""));
      if (el) {
        text.elDesc = `${el.id}: ${el.type}. ${def?.description ?? ""}`; text.elPos = el.at.join(", "); text.elRot = `${el.rotation ?? 0}°`;
        text.elMirror = pack.mirrorable(el.type) ? (el.mirror ? "on" : "off") : "n/a";
        values.elLabel = el.label ?? "";
        const g = el.type === BLOCK ? geometryOf(el.params) : null;
        const mod = instanceOf(el);
        if (mod) {   // F22.2: a module's block opens to show the module inside
          html += `<p class="fe-module-of">Instance of module <code data-text="elModule"></code></p>${doc.modules?.[mod] ? btn("openblock", "Open block", "", "", "Open the block to see the module inside (or double-click it)") : ""}`;
          text.elModule = doc.modules?.[mod] ? mod : `${mod} (not in this file)`;
        }
        if (g) {
          html += blockFields(el, values);
          Object.assign(values, { blkShape: g.params.shape, blkW: String(g.params.w), blkH: String(g.params.h), blkLabel: g.params.label });
          for (const [f, side] of Object.entries(BLOCK_PIN_FIELDS)) values[f] = formatPins(g.params.pins[side]);
        }
      }
    } else if (only(selection.ports)) {
      const p = doc.ports.find((x) => x.id === selection.ports[0]);
      key = `port:${p?.id}`;
      html = `<p><strong>Port</strong> at <span data-text="portPos"></span></p>${group("Port", field("Name", "portId", "", "Id (also the net's name)") + choice("Direction", "portDir", [["in", "input"], ["out", "output"]], "", "Direction"))}${group("Label", field("Text", "portLabel", "", "Label (TeX, such as $A_0$)") + choice("Side", "portSide", SIDE_OPTS, "", "Label side") + (p ? styleFields("port", [`port:${p.id}`], values) : ""))}`;
      if (p) { text.portPos = `[${p.at.join(", ")}]`; Object.assign(values, { portId: p.id, portDir: p.dir, portLabel: p.label ?? "", portSide: p.side ?? "" }); }
    } else if (only(selection.labels)) {
      const l = doc.labels[selection.labels[0]];
      key = `label:${selection.labels[0]}`;
      html = `<p><strong>Label</strong> at <span data-text="labelPos"></span></p>${group("Label", field("Text", "labelText", "", "Text (TeX, such as $A_0$)") + choice("Side", "labelSide", SIDE_OPTS) + (l ? styleFields("free", [`label:${selection.labels[0]}`], values) : ""))}`;
      if (l) { text.labelPos = `[${l.at.join(", ")}]`; Object.assign(values, { labelText: l.text, labelSide: l.side ?? "" }); }
    } else {
      key = `sel:${JSON.stringify(selection)}`;
      html = `<p data-text="summary"></p>`;
      text.summary = total(selection)
        ? `${count(selection.elements.length, "element")}, ${count(selection.wires.length, "wire")}, ${count(selection.ports.length, "port")} and ${count(selection.labels.length, "label")} selected`
        : `${count(doc.elements.length, "element")}, ${count(doc.wires.length, "wire")}, ${count(doc.ports.length, "port")}, ${count(doc.labels.length, "label")}`;
      if (wires.length === 1) {
        const end = (e) => (D.isPoint(e) ? `[${e.join(", ")}]` : e);
        html += `<dl><dt>Wire</dt><dd>${esc(wires[0].id)}: ${esc(end(wires[0].from))} to ${esc(end(wires[0].to))}</dd></dl>`;
      }
    }
    if (!pendingLabel && (wires.length || els.length)) {
      const levels = new Set([...wires, ...els].map((x) => x.level ?? ""));
      const one = levels.size === 1 ? [...levels][0] : null;
      const baseHtml = html;
      const netHtml = wires.length
        ? field("Name", "wireNet", "", "Net label: the signal name used by the timing diagram")
        : "";
      const levelTitle = wires.some((wire) => doc.groups?.logic_generated_levels?.[wire.id] === wire.level)
        ? 'data-tip="This gate-driven level is calculated from its input levels."'
        : "";
      const levelHtml = `<p class="fe-level" data-text="levelText"></p>${choice("Level", "level", levelOpts(), levelTitle, "Logic level")}`;
      let restHtml = "";
      key += "|level";
      const tagStyles = [...wires, ...els].map((item) => levelTagStyleOf(doc, item.id));
      const tagSides = new Set(tagStyles.map((style) => style.side ?? ""));
      const tagGaps = new Set(tagStyles.map((style) => style.gap ?? 0));
      const tagHtml = pair(choice("Tag side", "levelTagSide", [["", "automatic"], ["up", "above"], ["down", "below"], ["left", "left"], ["right", "right"]], "", "Level tag position") +
        field("Gap", "levelTagGap", 'type="number" min="-10" max="20" step="1"', "Level tag offset (extra grid steps from its anchor)"));
      let netPlaceHtml = "";
      values.levelTagSide = tagSides.size === 1 ? [...tagSides][0] : "";
      values.levelTagGap = tagGaps.size === 1 ? String([...tagGaps][0]) : "";
      if (wires.length) {
        const arrows = new Set(wires.map((w) => w.arrow ?? "none"));
        const buses = new Set(wires.map((w) => w.bus === undefined ? null : w.bus));
        const arrow = arrows.size === 1 ? [...arrows][0] : null;
        key += arrow === null ? "|mixed" : "";
        netPlaceHtml = pair(choice("Side", "wireNetSide", [["", "automatic (above or right)"], ["up", "above"], ["down", "below"], ["left", "left"], ["right", "right"]], "", "Net label position") +
          field("Gap", "wireNetGap", "", "Net label offset (extra grid steps away from the wire)"));
        restHtml += choice("Arrows", "wireArrow", [...(arrow === null ? [["", "mixed", true]] : []), ["none", "none"], ["end", "end"], ["start", "start"], ["both", "both"]], "", "Arrowheads") +
          `<label class="form-check"><input class="form-check-input" type="checkbox" data-field="wireBusEnabled" data-tip="Show a bus slash, even when the bus label is blank."> <span class="form-check-label">Bus</span></label>` +
          field("Bus text", "wireBus", "", "Bus label (optional): leave blank to show the bus slash without a label");
        values.wireBusEnabled = new Set(wires.map((w) => w.bus === undefined)).size > 1
          ? "mixed"
          : wires.every((w) => w.bus !== undefined);
        values.wireArrow = arrow ?? "";
        const nets = new Set(wires.map((w) => wireLabelOf(doc, w.id)));
        values.wireNet = nets.size === 1 ? [...nets][0] : "";
        const sides = new Set(wires.map((w) => wireLabelStyleOf(doc, w.id).side ?? "")), gaps = new Set(wires.map((w) => wireLabelStyleOf(doc, w.id).gap ?? 0));
        values.wireNetSide = sides.size === 1 ? [...sides][0] : "";
        values.wireNetGap = sides.size === 1 && gaps.size === 1 ? String([...gaps][0]) : "";
        values.wireBus = buses.size === 1 ? [...buses][0] ?? "" : "";
      }
      html = (wires.length ? group("Net label", netHtml + netPlaceHtml + styleFields("net", wires.map((w) => `net:${w.id}`), values)) : "") + baseHtml + (wires.length ? group("Wire", restHtml) + group("Bus label", styleFields("bus", wires.map((w) => `bus:${w.id}`), values)) : "") +
        group("Logic level", levelHtml + tagHtml) +
        group("Level tag", styleFields("tag", [...(wires.length ? D.connectedWireIds(doc, pack, wires.map((w) => w.id)) : []), ...els.map((e) => e.id)].map((id) => `tag:${id}`), values));
      text.levelText = one === null ? "Mixed levels" : "";
      values.level = one ?? "";
    }
    return { key, html, text, values };
  }

  const panel = { key: null };
  function renderProps() {
    panesCtl.selectionChanged(["elements", "wires", "ports", "labels"].reduce((n, k) => n + (selection[k]?.length ?? 0), 0));
    renderPane(propsEl, propsModel(), panel, { onRebuild: () => { if (opensSelectionPane(selection)) openSelectionPane(); } });
  }

  // The net label shows as you type (the other fields wait for Enter or leaving the field).
  propsEl.addEventListener("input", (e) => {
    if (e.target.dataset?.field !== "wireNet" || !selection.wires.length) return;
    commit(setWireLabels(doc, selection.wires, e.target.value.trim()), null);
  });

  onFieldChange(propsEl, (name, v, target) => {
    try {
      if (name.startsWith("ls:")) {
        const [, which, prop] = name.split(":");
        commit(setLabelStyle(doc, styled[which] ?? [], { [prop]: v }), "Label style changed.");
      } else if (name === "pendingText") {
        if (!v.trim() || !pendingLabel) return;
        const r = D.addLabel(doc, pendingLabel.at, v.trim(), pendingLabel.side);
        pendingLabel = null;
        commit(r.doc, "Added a label.");
        selection = { ...none(), labels: [r.index] };
        setTool("select");
      } else if (name === "elLabel") {
        commit(D.setElementLabel(doc, selection.elements[0], v.trim()), "Label changed.");
      } else if (name.startsWith("blk")) {
        const id = selection.elements[0], el = doc.elements.find((x) => x.id === id);
        const patch = {};
        if (name === "blkShape") patch.shape = v;
        else if (name === "blkW") patch.w = Number(v);
        else if (name === "blkH") patch.h = Number(v);
        else if (name === "blkLabel") patch.label = v.trim();
        else patch.pins = { ...geometryOf(el.params).params.pins, [BLOCK_PIN_FIELDS[name]]: parsePins(v) };
        const next = D.setBlockParams(doc, pack, id, patch);
        const got = next.elements.find((x) => x.id === id).params;
        commit(next, "Block changed.");
        const was = geometryOf(el.params).params;
        if ((patch.w && got.w > patch.w) || (patch.h && got.h > patch.h) || (patch.pins && (got.w > was.w || got.h > was.h))) status(`Block changed. The size was raised to ${got.w} by ${got.h} modules: the pins need the room.`);
      } else if (name.startsWith("port")) {
        const id = selection.ports[0];
        const field = { portId: "id", portDir: "dir", portLabel: "label", portSide: "side" }[name];
        commit(D.setPort(doc, pack, id, { [field]: v.trim() }), "Port changed.");
        if (name === "portId") selection = { ...selection, ports: [v.trim()] };
      } else if (name.startsWith("label")) {
        const field = { labelText: "text", labelSide: "side" }[name];
        if (name === "labelText" && !v.trim()) { status("A label needs some text; delete it to remove it."); return; }
        commit(D.setLabel(doc, selection.labels[0], { [field]: v.trim() }), "Label changed.");
      } else if (name === "junctionConnected") {
        const connected = v === "true";
        commit(D.setJunctionConnected(doc, selectedJunction, connected), connected ? "Solder dot added: the junction is connected." : "Solder dot removed: the crossing paths are separate.");
      } else if (name === "wireNetSide" || name === "wireNetGap") {
        commit(setWireLabelStyle(doc, selection.wires, name === "wireNetSide" ? { side: v } : { gap: v }), "Net label placement changed.");
      } else if (name === "levelTagSide" || name === "levelTagGap") {
        const ids = [...selection.wires, ...selection.elements];
        commit(setLevelTagStyle(doc, ids, name === "levelTagSide" ? { side: v } : { gap: v }), "Level tag placement changed.");
      } else if (name === "wireNet") {
        commit(setWireLabels(doc, selection.wires, v.trim()), v.trim() ? `Net label ${v.trim()} set.` : "Net label cleared.");
      } else if (name === "level") {
        setLevel(v === "" ? null : v);
      } else if (name === "wireArrow") {
        if (v) commit(D.setWireStyle(doc, selection.wires, { arrow: v }), v === "none" ? "Arrowheads removed." : "Arrowheads set.");
      } else if (name === "wireBus") {
        const enabled = propsEl.querySelector('[data-field="wireBusEnabled"]')?.checked;
        const label = v.trim();
        commit(D.setWireStyle(doc, selection.wires, { bus: enabled || label ? label : null }), enabled || label ? "Bus mark set." : "Bus mark removed.");
      } else if (name === "wireBusEnabled") {
        const label = propsEl.querySelector('[data-field="wireBus"]')?.value.trim() ?? "";
        commit(D.setWireStyle(doc, selection.wires, { bus: target.checked ? label : null }), target.checked ? "Bus mark set." : "Bus mark removed.");
      }
    } catch (err) { status(err.message); }
    render();
  });
  propsEl.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && pendingLabel) { e.preventDefault(); pendingLabel = null; setTool("select"); svg.focus(); status("Label cancelled."); return; }
    // Enter commits a text field (its change event fires as it loses focus) and Esc leaves it; either way the
    // canvas gets the keyboard back, so a hotkey (W, P, T, R, ...) works straight after typing a label.
    if ((e.key === "Enter" || e.key === "Escape") && e.target.matches("input[data-field]")) { e.preventDefault(); e.target.blur(); svg.focus(); }
  });

  // ---- editing ---------------------------------------------------------------------------
  let unsaved = false;   // edits not yet written to a .json file; autosave stays in this browser only
  // EC1.7 store: debounced 800 ms, flushed on pagehide and when hidden; a refused write is reported once. This tool's `store` wrapper reports a missing storage.
  const autosave = createStore({
    key: AUTOSAVE,
    storage: () => ({ getItem: (k) => store.get(k), setItem: (k, v) => { if (!store.set(k, v)) throw new Error("storage refused the write"); } }),
    onFail: () => status(AUTOSAVE_OFF, true),
    onWrite: (ok) => showSaveState(ok ? "saved" : "off"),
  });
  autosave.attach(window, document);
  /** The name block's autosave line. The text carries the state; the dot (filled, hollow or faint) only echoes it. */
  function showSaveState(state) {
    const dot = $(".fe-dot"), text = $(".fe-save-text"); if (!dot || !text) return;
    dot.dataset.state = state;
    text.textContent = saveText(state);
    if (state === "off") text.setAttribute("data-tip", AUTOSAVE_OFF); else text.removeAttribute("data-tip");
  }
  /** The timing pane follows the circuit immediately: its node buttons and frames update after each edit. */
  function internalNodesForWires(wireIds) {
    const selected = new Set(wireIds), nets = D.deriveNets(doc, pack);
    return Object.entries(nets).filter(([, refs]) => D.wiresForRefs(doc, pack, refs).some((id) => selected.has(id))).map(([name]) => name);
  }
  function timingNodesForSelection() {
    const selectedWires = new Set(selection.wires), selectedPorts = new Set(selection.ports);
    if (!selectedWires.size && !selectedPorts.size) return [];
    const nets = D.deriveNets(doc, pack);
    const internalNames = Object.entries(nets).filter(([, refs]) =>
      refs.some((ref) => selectedPorts.has(ref)) || D.wiresForRefs(doc, pack, refs).some((id) => selectedWires.has(id)))
      .map(([name]) => name);
    const timingNames = (timingTool?.value.signal ?? []).filter((signal) => typeof signal?.name === "string" && signal.name)
      .filter((signal) => {
        const targets = targetsOf(doc, nets, signal.name, pack);
        return targets.wires.some((id) => selectedWires.has(id)) || targets.elements.some((id) => selectedPorts.has(id));
      }).map((signal) => signal.name);
    return timingNames.length ? timingNames : internalNames;
  }
  function syncTimingSelection() {
    timingTool?.setSelectedNodes(timingNodesForSelection());
  }
  function followTiming() {
    if (!timingTool) return;
    timingTool.setCircuit(D.serialize(designDoc(), pack));
    timingTool.setFrame(selectedFrame > 0 ? selectedFrame - 1 : -1);
    syncTimingSelection();
  }

  function logicLevels(doc) {
    return JSON.stringify([...doc.wires, ...doc.elements].map((item) => [item.id, item.level ?? null]));
  }
  function changed(msg, previous = doc, { preserveLevels = false } = {}) {
    emit("change", { format: "circuit" });
    if (!preserveLevels) doc = ensureFrameZero(resolveLogic(doc, pack));
    refreshTruthPortList();
    if (previous.id !== doc.id) {
      truthTableProjectChanged();
      if (!loadingDesign) { const fresh = timingForDesign(doc, false); if (fresh) setTimingSource(fresh.timing); }   // W3: Undo or Redo back to another design
    }
    if (!preserveLevels && selectedFrame > 0 && logicLevels(previous) !== logicLevels(doc)) syncCircuitLevelsToTiming(selectedFrame - 1);
    followTiming();
    if (timingTool) { const k = namesKey(); if (k !== lastNamesKey) { lastNamesKey = k; timingTool.refreshNames(); } }   // W3: a label changed: every name again
    applyBackdrop();
    unsaved = true;
    render();
    followFunction();
    if (msg) status(msg);
    autosave.schedule(() => D.serialize(topDoc(), pack));
    queueTypeset();
  }

  function prune() {
    const els = new Set(doc.elements.map((e) => e.id)), ws = new Set(doc.wires.map((w) => w.id)), ps = new Set(doc.ports.map((p) => p.id));
    selection = SEL.prune(selection, { elements: (id) => els.has(id), wires: (id) => ws.has(id), ports: (id) => ps.has(id), labels: (i) => i < doc.labels.length });
    if (selectedJunction && (!doc.junctions.some((j) => j.id === selectedJunction) || !junctionIsFourWay(selectedJunction))) selectedJunction = null;
  }
  /** SE1: wire ends, ports and pins that touch are connected (connect.js). */
  const touch = (d, scope = {}) => connectTouching(d, pack, scope);
  /** SE3: mirror the selected elements left to right ("h") or top to bottom ("v"); one undo step. */
  function mirrorSelection(axis) {
    if (!selection.elements.length) return;
    const r = D.mirrorElements(doc, pack, selection.elements, axis);
    commit(touch(r.doc, selection), axis === "v" ? "Mirrored vertically." : "Mirrored.");
    if (r.refused.length) status(`Not mirrored: ${r.refused.join(", ")}. The symbol pack does not mark ${r.refused.length > 1 ? "them" : "it"} mirrorable.`);
  }


  /** Make `next` the document, recorded as one undo step. */
  function commit(next, msg, { preserveLevels = false } = {}) {
    next = ensureFrameZero(preserveLevels ? next : resolveLogic(next, pack));
    if (JSON.stringify(next) === JSON.stringify(doc)) return false;
    const previous = doc;
    history.push(doc);
    doc = next;
    prune();
    changed(msg, previous, { preserveLevels });
    return true;
  }

  // ---- hierarchy (F22.2): open a module's block to see and edit its inside; Back folds it into the file ----------
  function insideModule() { return levels.at(-1)?.name ?? null; }
  /** A level folded back into the one above it: untouched if nothing inside changed, so a look never rewrites a file. */
  function folded(entry, child) {
    if (D.serialize(child, pack) === entry.opened) return { doc: entry.doc, synced: [], changed: false };
    return { ...closeModule(entry.doc, child, entry.name, pack), changed: true };
  }
  /** The whole file: the level shown, folded into every level above it. */
  function topDoc() {
    let d = doc;
    for (let i = levels.length - 1; i >= 0; i--) d = folded(levels[i], d).doc;
    return d;
  }
  /** Where the canvas is in the hierarchy: "demo › add (adder) › bit_0_fa (full_adder)". */
  function levelPath() { return [levels[0]?.doc.id ?? doc.id, ...levels.map((l) => `${l.instance} (${l.name})`)].join(" › "); }
  function afterLevel(msg) {
    prune();
    renderPalette();
    refreshTruthPortList();
    followTiming();
    render();
    status(msg);
    queueTypeset();
  }
  function openBlock(id = selection.elements[0]) {
    const el = doc.elements.find((e) => e.id === id), name = instanceOf(el);
    if (!name) { status("Select a module's block to open it.", true); return; }
    let child;
    try { child = ensureFrameZero(resolveLogic(openModule(doc, name), pack)); }
    catch (e) { status(`Could not open ${id}: ${e.message}.`, true); return; }
    setTool("select");
    levels.push({ doc, history: history.stash(), name, instance: id, opened: D.serialize(child, pack), cam: { ...view.cam }, frame: selectedFrame });
    history.clear();   // Undo works inside the module; Back makes all of it one step above
    doc = child; selection = none(); selectedJunction = null; selectedFrame = 0;
    afterLevel(`Opened ${id}: the inside of module ${name}. Back returns to ${levels.at(-1).doc.id}.`);
    view.fit(lastDrawing?.box ?? null);
  }
  function closeBlock() {
    const entry = levels.pop();
    if (!entry) return;
    let r;
    try { r = folded(entry, doc); }
    catch (e) { levels.push(entry); status(`Could not go back: ${e.message}.`, true); return; }
    history.restore(entry.history);
    selectedFrame = entry.frame;
    const back = entry.doc.id;
    if (r.changed) {
      history.push(entry.doc);
      doc = r.doc;
      selection = { ...none(), elements: doc.elements.some((e) => e.id === entry.instance) ? [entry.instance] : [] };
      const pins = r.synced.length ? ` The pins of ${count(r.synced.length, "block")} now match the module's ports (${r.synced.map((s) => s.inside ? `${s.inside}.${s.id}` : s.id).join(", ")}).` : "";
      changed(`Back to ${back}. Module ${entry.name} changed; one Undo takes back every change made inside it.${pins}`, entry.doc);
      renderPalette();
    } else {
      doc = entry.doc;
      selection = { ...none(), elements: [entry.instance] };
      afterLevel(`Back to ${back}.`);
    }
    Object.assign(view.cam, entry.cam); view.applyCamera();
  }
  /** Back to the top level, keeping every change (before a new or opened file replaces the figure). */
  function exitToTop() { while (levels.length) closeBlock(); }
  function placeModule(name, viaKeyboard) {
    const inside = insideModule();
    if (!canPlace(doc.modules, name, inside)) { status(name === inside ? "A module cannot contain itself." : `${name} contains ${inside}, so it cannot go inside it.`, true); return; }
    startPlacing(BLOCK, viaKeyboard, instanceParams(name, doc.modules[name]));
  }

  function setTool(t) {
    tool = t;
    if (t !== "wire") { wiring = null; rubber = null; }
    if (t !== "place") { placing = null; ghost = null; }
    if (t !== "label") pendingLabel = null;
    hover = null;
    render();
  }

  function setLevel(level) {
    if (!selection.wires.length && !selection.elements.length) { status("Select one or more wires or elements first."); return; }
    if (level && !pack.levelColour(level)) { status(`This theme has no colour for level ${level}.`); return; }
    const name = LEVELS.find((l) => l.value === level)?.name;
    const wires = D.levelWireIds(doc, selection.wires, pack);
    const n = wires.length + selection.elements.length;
    const noun = selection.elements.length ? "item" : "wire";
    const driven = drivenWireIds(doc, pack), overridesOutput = wires.some((id) => driven.has(id));
    let next = setPortLevelsForWires(D.setLevel(doc, selection.wires, level, selection.elements, pack), wires, level);
    // A level set by hand on a driven net is recorded for the simulator (scenario initial or force, F24), not evaluated here.
    if (overridesOutput && selectedFrame >= 0) next = setHandLevel(next, pack, wires.filter((id) => driven.has(id)), selectedFrame, level || null);
    if (selectedFrame >= 0) next = recaptureFrame(next, selectedFrame, [...wires, ...selection.elements, ...next.ports.filter((port) => D.wiresForRefs(next, pack, [port.id]).some((id) => wires.includes(id))).map((port) => port.id)]);
    const message = level ? `Level ${level} (${name}) set on ${count(n, noun)}.` : "Level cleared.";
    commit(next, selectedFrame > 0 && logicModeOf(doc) === "calculated" ? `${message} Recalculate timing to update computed levels.` : message, { preserveLevels: overridesOutput }   /* an input recalculates what it drives (and changed() syncs a timing frame's new values to its step); an output set by hand is a manual override and is kept */);
    if (selectedFrame > 0 && level) syncEditedNodeToTiming(wires, [], level, selection.elements);
  }

  function setPortLevelsForWires(next, wires, level, extraPorts = []) {
    const portIds = new Set(extraPorts);
    for (const port of next.ports) if (D.wiresForRefs(next, pack, [port.id]).some((id) => wires.includes(id))) portIds.add(port.id);
    const groups = { ...(next.groups ?? {}) }, levels = { ...(groups.port_levels ?? {}) };
    for (const id of portIds) { if (level) levels[id] = level; else delete levels[id]; }
    if (Object.keys(levels).length) groups.port_levels = levels; else delete groups.port_levels;
    next.groups = groups;
    return next;
  }

  function syncEditedNodeToTiming(wires, ports, level, elements = []) {
    if (!timingTool) return;
    const nets = D.deriveNets(doc, pack), updates = {};
    for (const signal of timingTool.value.signal) {
      if (!signal?.name) continue;
      const target = targetsOf(doc, nets, signal.name, pack);
      if (target.wires.some((id) => wires.includes(id)) || target.ports.some((id) => ports.includes(id)) || target.elements.some((id) => elements.includes(id))) updates[signal.name] = level;
    }
    if (Object.keys(updates).length) timingTool.setSignalLevels(selectedFrame - 1, updates);
  }

  function nodeLevelRows() {
    const rows = [], nets = D.deriveNets(doc, pack), seen = new Set();
    for (const port of doc.ports) {
      const wires = D.levelWireIds(doc, D.wiresForRefs(doc, pack, [port.id]), pack);
      rows.push({ name: namingLabel(port) || port.id, show: port.label || port.id, wires, ports: [port.id] });
    }
    const named = [], unnamed = [];
    for (const wire of doc.wires) {
      if (seen.has(wire.id)) continue;
      const wires = D.levelWireIds(doc, [wire.id], pack);
      wires.forEach((id) => seen.add(id));
      const label = wires.map((id) => wireLabelOf(doc, id)).find(Boolean);
      const name = label || Object.entries(nets).find(([, refs]) => D.wiresForRefs(doc, pack, refs).some((id) => wires.includes(id)))?.[0] || `Unconnected ${wire.id}`;
      (label ? named : unnamed).push({ name, wires, ports: [] });
    }
    return [...rows, ...named, ...unnamed];
  }

  function renderNodeLevels() {
    if (!$(".fe-node-levels").open) return;
    const list = $(".fe-node-level-list");
    const rows = nodeLevelRows();
    list.innerHTML = rows.length ? rows.map((row, i) => {
      const values = [...new Set([...row.wires.map((id) => doc.wires.find((w) => w.id === id)?.level), ...row.ports.map((id) => doc.groups?.port_levels?.[id])].filter(Boolean))];
      const value = values.length === 1 ? values[0] : "";
      return `<label class="fe-node-level"><span data-node-name="${esc(row.name)}">${esc(row.show ?? row.name)}</span>${uiSelectHtml({ label: `Level for ${row.name}`, options: [["", "Unset"], ["0", "0"], ["1", "1"], ["X", "X"], ["Z", "Z"]], value, attrs: { "data-node-level": i } })}</label>`;
    }).join("") : `<p class="fe-hint">Add a port or wire to set its level.</p>`;
    hydrateSelects(list, document);
    const names = [...list.querySelectorAll("[data-node-name]")].map((el) => {
      try { return [el, shownTex(el.dataset.nodeName)]; } catch { return [el, null]; }
    });
    typesetAll(names.map(([, tex]) => tex).filter(Boolean), typeset).then(() => {
      for (const [el, tex] of names) {
        const ts = tex && typeset.get(tex);
        if (!el.isConnected || !ts?.ok) continue;
        el.innerHTML = `<svg role="img" aria-label="${esc(el.dataset.nodeName)}" viewBox="${ts.left * 1000} ${-ts.height * 1000} ${ts.width * 1000} ${(ts.height + ts.depth) * 1000}" width="${ts.width}em" height="${ts.height + ts.depth}em"><g color="currentColor">${statusNodesMarkup(ts.nodes)}</g></svg>`;
      }
    }).catch((error) => status(`Could not typeset node names: ${error.message}`, true));
  }
  $(".fe-node-levels").addEventListener("toggle", renderNodeLevels);
  $(".fe-node-level-list").addEventListener("change", (event) => {
    const select = event.target.closest("[data-node-level]");
    if (!select) return;
    const row = nodeLevelRows()[Number(select.dataset.nodeLevel)];
    if (!row) return status("The node is no longer available.", true);
    const level = select.value || null;
    let next = setPortLevelsForWires(D.setLevel(doc, row.wires, level, [], pack), row.wires, level, row.ports);
    if (selectedFrame >= 0) next = recaptureFrame(next, selectedFrame, [...row.wires, ...row.ports]);
    const message = `${row.name}: ${level ?? "unset"} in Frame ${selectedFrame}.`;
    commit(next, selectedFrame > 0 && logicModeOf(doc) === "calculated" ? `${message} Recalculate timing to update computed levels.` : message, { preserveLevels: true });
    if (selectedFrame > 0 && level) syncEditedNodeToTiming(row.wires, row.ports, level);
  });

  function setGrid(g) {
    opt.grid = g; saveOptions(); view.setGrid(g);
    ghost = null; updateUI();
    status(g === 1 ? "Parts snap to half a module." : "Parts snap to a whole module.");
  }

  function startPlacing(type, viaKeyboard, params = null) {
    if (viaKeyboard) {
      // No pointer: place at the middle of the view and select it, so arrow keys can move it.
      const c = view.cam, at = snapPart([c.cx * 2, -c.cy * 2]);
      const r = D.addElement(doc, pack, type, at, 0, params);
      commit(touch(r.doc, { elements: [r.id] }), `Placed ${r.id}. Arrow keys move it; R rotates.`);
      selection = { ...none(), elements: [r.id] };
      setTool("select");
      svg.focus();
      return;
    }
    setTool("place");
    placing = { type, rotation: 0, params };
    if (pointer) ghost = { type, at: snapPart(pointer), rotation: 0, params };
    status(`Placing ${type}: click to place (Shift keeps placing), R rotates, Esc cancels.`);
    render();
  }

  const boxes = () => (lastDrawing ? labelBoxes(lastDrawing) : []);
  const targets = (p) => hitTest(doc, pack, p, undefined, boxes());

  function endFor(t) {
    if (t.kind === "pin") return D.endpoint(doc, pack, t.ref);
    return { at: t.at, dir: null };
  }

  /** A point the pointer snaps to for a port or label: a pin tip, junction, port or wire if one is there, else the grid. */
  function snapPoint(p) {
    const h = targets(p).find((x) => ["pin", "junction", "port", "wire"].includes(x.kind) && x.at && !x.textOnly);
    return h ? h.at : snapStep(p);
  }

  function wireTarget(p, e = {}) {
    const h = targets(p).find((x) => ["pin", "junction", "port", "wire"].includes(x.kind) && !x.textOnly && (x.kind !== "wire" || x.tap));
    if (h) return h.kind === "pin" ? { kind: "pin", ref: h.ref, at: h.at } : h.kind === "wire" ? { kind: "wire", id: h.id, at: h.at } : { kind: h.kind, id: h.id, at: h.at };
    let at = snapStep(p);
    if (wiring && !diagonal) {
      const last = wiring.via.at(-1) ?? wiring.fromAt;
      at = Math.abs(at[0] - last[0]) >= Math.abs(at[1] - last[1]) ? [at[0], last[1]] : [last[0], at[1]];
    } else if (wiring && !e.altKey) {
      // A straight leg snaps to 45 degrees (annotations snap_degrees, editor data, can change it); Alt gives any angle.
      const snap = Number(doc.groups?.snap_degrees ?? 45);
      at = snapAngle(wiring.via.at(-1) ?? wiring.fromAt, at, snap);
    }
    return { kind: "point", at };
  }

  function wireClick(p, e) {
    const t = wireTarget(p, e);
    if (!wiring) {
      wiring = { from: t, fromAt: t.at, via: [], routes: [] };
      status(`Wire: click to add corners (${diagonal ? "diagonal legs on: 45-degree steps, Alt for any angle; D turns them off" : "horizontal and vertical; D turns diagonal legs on"}). Click a pin, junction or wire to finish; click twice or press Enter to end here; Esc cancels.`);
      updateRubber(p, e);
      return;
    }
    if (t.kind === "point") {
      if (same(t.at, wiring.via.at(-1) ?? wiring.fromAt)) return finishWire(t, e);
      wiring.via.push(t.at);
      wiring.routes.push(diagonal ? "straight" : "auto");
      updateRubber(p, e);
      return;
    }
    finishWire(t, e);
  }

  function finishWire(t, e = {}) {
    try {
      const via = [...wiring.via], routes = [...wiring.routes];
      if (t.kind === "point" && via.length && same(t.at, via.at(-1))) via.pop();
      else routes.push(diagonal ? "straight" : "auto");
      const r = D.addWire(doc, pack, wiring.from, t, via, routes);
      if (r.id) commit(touch(r.doc), `Added wire ${r.id}.`);
      else status("A wire needs some length.");
    } catch (e) {
      status(`Could not add the wire: ${e.message}`);
    }
    wiring = null; rubber = null;
    render();
  }

  function updateRubber(p, mods = {}) {
    if (!wiring) { rubber = null; return; }
    const t = wireTarget(p, { altKey: !!mods.altKey });
    rubber = route(endFor(wiring.from), endFor(t), wiring.via, null, [...wiring.routes, diagonal ? "straight" : "auto"]);
    hover = t.kind !== "point" ? t.at : null;
    render();
  }

  // The last press on the canvas, where the on-schematic text box opens.
  let pressedAt = [0, 0];
  svg.addEventListener("pointerdown", (e) => { pressedAt = [e.clientX, e.clientY]; }, true);
  /** A text box on the schematic: Enter or leaving it hands the text to `apply`, Escape drops it. */
  function typeOnCanvas(value, name, apply) {
    const input = document.createElement("input");
    input.className = "form-control form-control-sm fe-inline-label";
    input.value = value; input.spellcheck = false; input.placeholder = name; input.setAttribute("aria-label", name);
    input.style.left = `${pressedAt[0]}px`; input.style.top = `${pressedAt[1]}px`;
    let done = false;
    const finish = (keep) => {
      if (done) return;
      done = true;
      const v = input.value.trim();
      input.remove();
      if (keep && v !== value) { try { apply(v); } catch (err) { status(err.message); } render(); }
    };
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); finish(e.key === "Enter"); svg.focus(); }
    });
    input.addEventListener("blur", () => finish(true));
    (document.fullscreenElement ?? document.body).append(input);
    setTimeout(() => { input.focus(); input.select(); }, 0);
  }

  /** Where a dropped port goes: a connection under the pointer, else the nearest pin of the element under it. */
  function portPoint(p) {
    const hits = targets(p);
    const body = !hits.some((h) => ["pin", "junction", "port", "wire"].includes(h.kind) && h.at && !h.textOnly) && hits.find((h) => h.kind === "element");
    const el = body && doc.elements.find((e) => e.id === body.id);
    const pins = el ? Object.keys(pack.defFor(el).pins).map((n) => D.endpoint(doc, pack, `${el.id}.${n}`).at) : [];
    const far = (q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
    return pins.sort((a, b) => far(a) - far(b))[0] ?? snapPoint(p);
  }

  function portClick(p) {
    const hits = targets(p);
    const wire = hits.find((hit) => hit.kind === "wire" && hit.tap);
    const at = wire ? wire.at : portPoint(p);
    const side = D.exitSide(doc, pack, at);
    const dir = side === "right" ? "out" : "in";
    const nets = D.deriveNets(doc, pack);
    const netName = wire && Object.entries(nets).find(([, refs]) => D.wiresForRefs(doc, pack, refs).includes(wire.id))?.[0];
    const connectedWires = wire ? D.connectedWireIds(doc, pack, [wire.id]) : [];
    const label = connectedWires.map((id) => wireLabelOf(doc, id)).find(Boolean) ?? netName;
    const r = D.addPort(doc, pack, at, dir, wire?.id ?? null);
    const named = D.setPort(r.doc, pack, r.id, { side: side ?? (dir === "in" ? "left" : "right"), ...(label ? { label } : {}) });
    commit(touch(named, { ports: [r.id] }), `Placed port ${r.id}${label ? ` on net ${label}` : ""}.`);
    selection = { ...none(), ports: [r.id] };
    openSelectionPane();
    setTool("select");
    typeOnCanvas(label ?? "", "Port label", (v) => commit(D.setPort(doc, pack, r.id, { label: v }), "Port changed."));
  }

  function labelClick(p) {
    const hit = targets(p).find((target) => ["wire", "element", "port"].includes(target.kind));
    if (hit) {
      selection = { ...none(), [hit.kind === "wire" ? "wires" : hit.kind === "port" ? "ports" : "elements"]: [hit.id] };
      openSelectionPane();
      panel.key = null;
      setTool("select");
      render();
      if (hit.kind === "wire") typeOnCanvas(wireLabelOf(doc, hit.id), "Net label", (v) => commit(setWireLabels(doc, [hit.id], v), "Net label changed."));
      else if (hit.kind === "port") typeOnCanvas(doc.ports.find((x) => x.id === hit.id)?.label ?? "", "Port label", (v) => commit(D.setPort(doc, pack, hit.id, { label: v }), "Port changed."));
      else typeOnCanvas(doc.elements.find((x) => x.id === hit.id)?.label ?? "", "Element label", (v) => commit(D.setElementLabel(doc, hit.id, v), "Label changed."));
      return;
    }
    const at = snapPoint(p), side = D.exitSide(doc, pack, at);
    typeOnCanvas("", "Label", (v) => {
      const r = D.addLabel(doc, at, v, side);
      commit(r.doc, "Added a label.");
      selection = { ...none(), labels: [r.index] };
      setTool("select");
    });
  }

  function solderClick(p) {
    const hits = targets(p);
    const junction = hits.find((hit) => hit.kind === "junction" && junctionIsFourWay(hit.id));
    if (junction && !D.junctionConnected(doc, junction.id)) {
      commit(D.setJunctionConnected(doc, junction.id, true), "Solder dot added: the junction is connected.");
      return;
    }
    const at = snapStep(p);
    const ids = hits.filter((hit) => hit.kind === "wire" && hit.tap && same(hit.at, at)).map((hit) => hit.id);
    try { commit(D.connectWiresAt(doc, pack, at, ids), "Solder dot added: crossing wires are connected."); }
    catch (error) { status(error.message, true); }
  }

  // ---- commands ----------------------------------------------------------------------------
  let tourUi = null;
  // SHELL3: the rail's Undo and Redo act on the module in view; the Timing Diagram has its own history, driven through its Undo and Redo buttons
  const timingInView = () => opt.view === "timing" && !!root.querySelector('[data-do="undo"]');
  const pressTiming = (act) => { const b = root.querySelector(`[data-do="${act}"]`); if (b && b.getAttribute("aria-disabled") !== "true") b.click(); };
  const commands = {
    select: () => { setTool("select"); status("Select: click or drag a box; drag to move."); },
    /** NB1: E opens the Elements pane (the Schematic view's; the other views have none). */
    elements: () => {
      const pane = root.querySelector(".fe-palette");
      if (!pane || pane.hidden) { status("The Elements pane belongs to the Schematic view."); return; }
      pane.open = true;
      pane.scrollIntoView?.({ block: "nearest" });
      status("Elements: choose a part to place it.");
    },
    wire: () => { setTool("wire"); status(`Wire: click a pin, junction, wire or empty grid point to start; ${diagonal ? "diagonal legs are on (D turns them off)" : "legs are horizontal and vertical (D turns diagonal legs on)"}.`); },
    diagonal: () => {
      diagonal = !diagonal;
      status(diagonal ? "Diagonal legs on: the wire tool draws straight legs at 45-degree steps (Alt for any angle). D turns them off." : "Diagonal legs off: every leg is horizontal or vertical.");
      if (wiring && pointer) updateRubber(pointer);
    },
    port: () => { setTool("port"); status("Port: click a point, a pin tip or a wire end."); },
    label: () => { setTool("label"); status("Label: click where the label goes."); },
    solder: () => { setTool("solder"); status("Solder dot: click the crossing to connect its wires."); },
    rotate() {
      if (placing) { placing.rotation = (placing.rotation + 90) % 360; if (ghost) ghost.rotation = placing.rotation; render(); return; }
      if (selection.elements.length) commit(touch(D.rotateElements(doc, pack, selection.elements), selection), `Rotated ${selection.elements.join(", ")}.`);
    },
    mirror() { mirrorSelection("h"); },
    mirrorv() { mirrorSelection("v"); },
    delete() {
      if (!total(selection)) return;
      const n = total(selection);
      commit(D.deleteSelection(doc, pack, selection), `Deleted ${count(n, "item")}.`);
      selection = none();
      render();
    },
    undo() { if (timingInView()) { pressTiming("undo"); return; } historyFor()?.undo(); syncRailHistory(); },
    redo() { if (timingInView()) { pressTiming("redo"); return; } historyFor()?.redo(); syncRailHistory(); },
    copy() {
      if (!total(selection)) return;
      clipboard = D.extractFragment(doc, pack, selection);
      pasteCount = 0;
      status(`Copied ${count(clipboard.elements.length, "element")} and ${count(clipboard.wires.length, "wire")}.`);
      updateUI();
    },
    paste() {
      if (!clipboard) return;
      pasteCount++;
      const r = D.pasteFragment(doc, pack, clipboard, [4 * pasteCount, -4 * pasteCount]);
      commit(touch(r.doc, r.selection), "Pasted.");
      selection = r.selection;
      render();
    },
    selectAll() {
      selection = { elements: doc.elements.map((e) => e.id), wires: doc.wires.map((w) => w.id), ports: doc.ports.map((p) => p.id), labels: doc.labels.map((_, i) => i) };
      render();
    },
    gridhalf: () => setGrid(1),
    gridfull: () => setGrid(2),
    zoomin: () => view.zoomAt(1 / 1.25),
    zoomout: () => view.zoomAt(1.25),
    fit: () => {
      if (opt.view === "timing") {
        if (timingTool) timingTool.fit(); else fitTimingWhenReady = true;
      } else view.fit(lastDrawing?.box ?? null);
    },
    new() {   // clears the figure and the Timing Diagram together (the figure can be brought back with Undo; the diagram cannot)
      if (timingTool) timingTool.clear(); else { store.remove(TIMING_SOURCE); store.remove(TIMING_SEND); }
      exitToTop();
      selectedFrame = 0;
      commit(D.newDoc(), "New: the figure and the timing diagram are cleared (Undo brings the figure back)."); selection = none(); loadWarnings = []; view.fit(null); render(); },
    open: () => fileInput.click(),
    /** F22.1b: paste or open SystemVerilog, import it in a Worker, replace the figure after a confirm (one Undo). */
    importsv: () => { if (PARTS.sv) { setView("sv"); return; } svPanel ??= createSvPanel({ root, buttonClass: BUTTON, replace: (text) => load(text, true) }); svPanel.open(); },
    save() {
      const top = topDoc(), text = D.serialize(top, pack);   // inside a module too, the whole file is saved
      download(text, `${top.id}.json`, "application/json");
      unsaved = false;   // the file has been handed to the browser; the saved-list copy below is only a backup
      let saves = [];
      try { saves = JSON.parse(store.get(SAVES) ?? "[]"); } catch { saves = []; }
      saves.unshift({ id: top.id, saved: new Date().toISOString(), text });
      store.set(SAVES, JSON.stringify(saves.slice(0, 20)));
      status(`Saved ${top.id}.json.`);
    },
    /** F22.3: the whole file as a SystemVerilog module ("sv") or a testbench that steps through the frames ("tb"). */
    exportsv(kind = "sv") {
      let r;
      try { r = kind === "tb" ? testbenchFile(topDoc(), pack) : moduleFile(topDoc(), pack); } catch (e) { return status(`Not exported: ${e.message}`, true); }
      if (r.problems) {
        const more = r.problems.length - 1;
        return status(`Not exported: ${problemText(r.problems[0])}${more ? ` (and ${more} more)` : ""}.`, true);
      }
      download(r.text, r.name, "text/plain");
      status(kind === "tb" ? `Exported ${r.name}: ${r.steps} steps; it needs ${topDoc().id}.sv beside it.` : `Exported ${r.name}.`);
    },
    /** F22.2: open the selected module block, and go back up a level. */
    openblock: () => openBlock(),
    closeblock: () => closeBlock(),
    async export(format) {
      if (!format) return moduleCommand("exportWindow") || exportWin.open({ mode: "view" });
      if (format === "sv" || format === "tb") return commands.exportsv(format);
      if (format !== "svg" && format !== "png") return status("Choose SVG or PNG.", true);
      if (opt.view === "timing") {
        if (!timingTool) await mountTiming();
        return format === "svg" ? timingTool.exportSvg() : timingTool.exportPng();
      }
      try {
        const includeBackdrop = askBackdrop();
        const slide = opt.view === "slide", text = slide ? await slideNow({ includeBackdrop }) : await svgNow(false, doc, includeBackdrop);
        const name = exportName(doc.id, slide ? "slide" : "schematic", format);
        if (format === "svg") download(text, name, "image/svg+xml");
        else download(await pngOf(text), name, "image/png");
        status(`Exported ${name}.`);
      } catch (e) { status(e.message, true); }
    },
    /** Download project (Blake, 2026-11-29): now the Project target of the Export window (PX1.4); the ZIP is built when it is sent. */
    async projectzip() {
      if (!PARTS.zip) { status("ZIP export is part of the Workbench.", true); return; }
      exportWin.open({ mode: "view", target: "project" });
    },
    // PX1.3: Open project (the Workbench only).
    openproject: () => projectInput.click(),
    exportwindow: () => moduleCommand("exportWindow") || exportWin.open({ mode: "view" }),
    /** The Workbench's ⋯ menu: one Function or Hardware file straight to a download, as the old Export menu did. */
    exportfunction(item) {
      const r = textFiles(item);
      if (r.error) { status(r.error, true); return; }
      for (const f of r.files) download(f.text, f.name, "text/plain");
      status(`Exported ${r.files.map((f) => f.name).join(", ")}.`);
    },
    viewfigure: () => setView("figure"),
    viewtiming: () => setView("timing"),
    viewfunction: () => setView("function"),
    viewsv: () => setView("sv"),
    viewsim: () => setView("sim"),
    viewblocks: () => setView("blocks"),
    viewinterface: () => setView("interface"),
    viewfsm: () => setView("fsm"),
    viewspice: () => setView("spice"),
    viewwaveforms: () => setView("waveforms"),
    viewrequirements: () => setView("requirements"),
    viewdocument: () => setView("document"),
    viewslide: () => setView("slide"),
    viewsolver: () => setView("solver"),
    viewnumbers: () => setView("numbers"),
    // The two layout presets (Workbench): two sections open at once.
    layoutdraw: () => setLayout({ figure: 55, timing: 45 }),
    layoutanalyze: () => setLayout({ figure: 45, function: 55 }),
    layoutsimulate: () => setLayout({ figure: 50, sim: 50 }),
    // WB2.2: the Split menu. split toggles; openbeside takes the module's key; splitorient takes "auto", "side" or "stacked".
    split: () => (shownNow.length > 1 ? commands.closesplit() : commands.openbeside(opt.view === "figure" ? "timing" : "figure")),
    closesplit: () => setView(opt.view),
    openbeside(key) {
      if (!parts.tabs || !workspaceViews.includes(key) || key === opt.view) return;
      if (editor.clientWidth && parts.tabs.orientationFor(editor.clientWidth, opt.splitChoice) === "single") { status("There is room for one module at this width.", true); return; }
      const r = shownNow.length === 2 ? parts.tabs.ratioOf(opt.workspacePanes, shownNow[0], shownNow[1]) : 50;
      setLayout({ [opt.view]: r, [key]: 100 - r });
    },
    splitorient(choice) {
      opt.splitChoice = choice === "side" || choice === "stacked" ? choice : "auto";
      setWorkspacePanes(opt.workspacePanes); saveOptions();
      setTimeout(() => { window.dispatchEvent(new Event("resize")); timingTool?.render(); }, 50);
    },
    navframes() {
      if (!framesOf(doc).length) { status("No frames yet.", true); return; }
      framesWhat.value = opt.view === "timing" ? "timing" : opt.view === "slide" ? "slide" : "schematic";
      return commands.framesexport();
    },
    frameprev: () => stepFrame(-1),
    framenext: () => stepFrame(1),
    splitsreset() { const s = currentSlide(); if (s.layout in SLIDE_LAYOUTS) setSlide(withLayout(s, s.layout, { reset: true }), "Dividers back to the layout's defaults."); },
    addschematic: () => addRegion("schematic"),
    addtiming: () => addRegion("timing"),
    addtext: () => addRegion("text"),
    addtruth: () => addRegion("truth"),
    addkmap: () => addRegion("kmap"),
    levelsreset() { commit(D.setStyleLevels(doc, {}), "Level colours are back to the theme's defaults."); },
    framesfromtiming() { populateFromTiming(); },
    framecapture() {
      commit(captureFrame(doc), null);
      const frames = framesOf(doc);
      selectedFrame = frames.length - 1;
      status(`Captured "${frames[selectedFrame].name}" (frame ${selectedFrame}) from the current levels.`);
      renderFrames();
    },
    framerecapture() {
      if (!frameSelected() || selectedFrame === 0) return;
      commit(recaptureFrame(doc, selectedFrame), `Frame "${framesOf(doc)[selectedFrame].name}" now holds the current levels.`);
    },
    framerename() {
      if (!frameSelected() || selectedFrame === 0) return;
      const name = window.prompt("Name of this frame", framesOf(doc)[selectedFrame].name);
      if (name && name.trim()) commit(renameFrame(doc, selectedFrame, name), `Renamed to "${name.trim()}".`);
    },
    frameup() { if (selectedFrame > 1) moveSelected(-1); },
    framedown() { if (selectedFrame > 0) moveSelected(1); },
    framedelete() {
      if (!frameSelected() || selectedFrame === 0) return;
      commit(removeFrame(doc, selectedFrame), "Frame deleted.");
      selectedFrame = Math.min(selectedFrame, framesOf(doc).length - 1);
      renderFrames();
    },
    async framesexport(format) {
      if (!format) return exportWin.open({ mode: "frames" });
      if (format !== "svg" && format !== "png") return status("Choose SVG or PNG.", true);
      const frames = framesOf(doc);
      if (!frames.length) { status("There are no frames yet.", true); return; }
      const what = framesWhat.value;
      try {
        const includeBackdrop = what !== "timing" && askBackdrop();
        if (what === "timing" && !timingTool) await mountTiming();
        for (const [i, f] of frames.entries()) {
          const at = applyFrame(doc, f), nn = numbered(i, frames.length), name = exportName(doc.id, frameKind(what), format, nn);
          if (what === "timing") {
            await timingTool.exportFrame(i - 1, format, name);
          } else {
            const keepSel = selectedFrame; selectedFrame = i;
            let text;
            try { text = what === "slide" ? await slideNow({ frame: i, includeBackdrop }) : await svgNow(false, at, includeBackdrop); }
            finally { selectedFrame = keepSel; }
            const content = format === "svg" ? text : await pngOf(text);
            download(content, name, format === "svg" ? "image/svg+xml" : "image/png");
          }
          await new Promise((r) => setTimeout(r, 200));   // so the browser takes every download
        }
        status(`Exported ${frames.length} ${what === "timing" ? "timing diagrams" : what === "slide" ? "slides" : "schematics"} as ${format.toUpperCase()}.`);
      } catch (e) { status(e.message, true); }
    },
    async framesslide() {
      const frames = framesOf(doc);
      if (!frames.length) { status("There are no frames yet: set the levels and press Capture frame."); return; }
      try {
        const text = await gridNow(frames, askBackdrop());
        download(text, exportName(doc.id, "frames_slide", "svg"), "image/svg+xml");
        download(await pngOf(text), exportName(doc.id, "frames_slide", "png"), "image/png");
        status(`Exported ${exportName(doc.id, "frames_slide", "svg")} and .png: ${frames.length} frames on one slide, SVG and PNG.`);
      } catch (e) { status(e.message, true); }
    },
    help() { if (!moduleCommand("help")) shell.keys.toggle(); },
    tour() { if (!startUi?.isOpen) tourUi?.start(); },
    theme: () => themeInput.click(),
    themereset() {
      store.remove(THEME);
      privateRoles = null; applyCanvas();
      render();
      status("Back to the pack's default theme.");
    },
  };
  /** A PNG at 300 dpi of an SVG sized in px (96 per inch): the truth table and K-maps. */
  const pngOfPx = (text, scale) => pngOfPxShared(text, scale);   // M2.1: the code is in tools/shared/src/svg-png.js
  // ---- PX1.4: the Export window. Project (the ZIP of PX1.2), Figures, Hardware and Data in one window (export-dialog.js) ----
  const AUTHOR_KEY = `${prefix}report-author`;
  const xc = { art: null, timing: null, png: new Map(), zip: null, deck: null, values: {} };   // kept while the window is open
  const cached = (key, make) => { if (!xc.png.has(key)) xc.png.set(key, make()); return xc.png.get(key); };
  const today = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
  const textSize = (t) => new TextEncoder().encode(t).length;

  /** Every file of the project ZIP for this choice, as the ZIP would hold them. Returns the bytes, the names written and what was left out. */
  async function collectProject(values, include) {
    const R = parts.report, d = designDoc(), id = d.id, files = [], figures = [], tables = [], skipped = [], group = new Map();
    const add = (name, data, g) => { files.push({ name, data }); if (g) group.set(name, g); };
    const png = (svg) => cached(`svg:${svg}`, () => pngOf(svg)), pngPx = (svg) => cached(`px:${svg}`, () => pngOfPx(svg));
    const art = xc.art ??= await artifacts({ frame: -1 });
    if (include.circuit) {
      add("figures/circuit.svg", art.circuit, "circuit"); add("figures/circuit.png", await png(art.circuit), "circuit");
      figures.push({ file: "figures/circuit.png", caption: `Circuit of ${id}.` });
    }
    if (include.timing && timingTool) {
      const t = xc.timing ??= await timingTool.exportAssets();
      if (namesSignals(t.source)) {
        add("figures/timing.svg", t.svg, "timing"); add("figures/timing.png", t.png, "timing");
        figures.push({ file: "figures/timing.png", caption: `Timing diagram of ${id}.` });
      } else skipped.push("timing diagram");
    }
    if (include.truth && art.truthTable) {
      add("figures/truth-table.svg", art.truthTable, "truth"); add("figures/truth-table.png", await pngPx(art.truthTable), "truth");
      const { inputs, outputs, rows, tex } = art.design;
      tables.push({ caption: `Truth table of ${id}.`, latex: R.truthTableTex({ inputs: inputs.map((x) => tex[x]), outputs: outputs.map((x) => tex[x]), rows: rows.map((r) => [...inputs.map((x) => r.inputs[x]), ...outputs.map((x) => r.outputs[x])]) }) });
    }
    if (include.kmaps) for (const k of art.kmaps) {
      const f = `figures/kmap-${R.fileSafe(k.output)}`;
      add(`${f}.svg`, k.svg, "kmaps"); add(`${f}.png`, await pngPx(k.svg), "kmaps");
      figures.push({ file: `${f}.png`, captionTex: `K-map of $${art.design.tex[k.output]}$ in ${R.texEscape(id)}.`, width: "0.45\\linewidth" });
    }
    if (include.slide && PARTS.slide) {
      const s = await cached("slide", () => slideNow());
      add("figures/slide.svg", s, "slide"); add("figures/slide.png", await png(s), "slide");
      figures.push({ file: "figures/slide.png", caption: `Slide of ${id}.` });
    }
    if (include.code) {
      const m = moduleFile(d, pack), tb = testbenchFile(d, pack);
      if (m.text) add(`code/${m.name}`, m.text, "code"); else skipped.push("SystemVerilog");
      if (tb.text) add(`code/${tb.name}`, tb.text, "code"); else skipped.push("testbench");
    }
    if (include.data) {
      add(`data/${R.fileSafe(id)}.json`, D.serialize(d, pack), "data");
      if (timingTool) add("data/timing-diagram.json", timingTool.source, "data");
      if (art.design) {
        const { inputs, outputs, rows } = art.design, cols = [...inputs, ...outputs];
        add("data/truth-table.csv", [cols.join(","), ...rows.map((r) => cols.map((c) => r.inputs[c] ?? r.outputs[c]).join(","))].join("\n") + "\n", "data");
        // K-map LaTeX (TikZ): blank, filled, groups circled, and the final expression, one set per output.
        if (inputs.length >= 2 && inputs.length <= 4) for (const k of art.kmaps) {
          const m = kmapOf({ variables: inputs, outputs: [{ name: k.output, table: rows.map((r) => (r.outputs[k.output] === "0" || r.outputs[k.output] === "1" ? r.outputs[k.output] : "-")).join("") }] }, 0, "sop", 0);
          if (m.error) { skipped.push(`K-map LaTeX of ${k.output}`); continue; }
          for (const kind of KMAP_LATEX_KINDS) add(`data/kmap-${R.fileSafe(k.output)}-${kind.id}.${kind.id === "answer" ? "txt" : "tex"}`, kmapLatex(m, kind.id, k.output, art.design.tex[k.output]), "data");
        }
      }
    }
    add("report.tex", R.reportTex({ ...values, figures, tables }));
    // PX1.2: the ZIP is a project: these files plus project.json and the data files (circuit, timing, truth table, simulator, settings).
    const kept = projectParts({ store, keys: projectKeys({ prefix, tprefix, id }), given: { circuit: D.serialize(d, pack), timing: timingTool?.source, diagram: (blocksSection ?? ifSection)?.save("block-diagram"), fsm: fsmSection?.save("fsm") }, include: { settings: include.settings, history: include.history }, fsmFromStored: parts.fsm?.codec?.fromStored });
    const zip = await projectZip({ name: d.title?.trim() || id, files, parts: kept, author: values.author, date: values.date });
    const entries = (await readZip(zip.bytes)).files.map((e) => ({ path: e.name, size: e.data.length, data: e.data, group: group.get(e.name) }));
    return { zip, entries, skipped, fileName: `${R.fileSafe(id)}.zip` };
  }
  /** M2.7: the Slides deck of the Workbench's slide: the project ZIP with deck/deck.md and the sources the deck names. */
  async function collectDeck(s) {
    const d = designDoc(), id = d.id, art = xc.art ??= await artifacts({ frame: -1 }), frames = framesOf(doc).length;
    const source = deckSourceName(id), text = D.serialize(d, pack), wave = timingTool?.source;
    const timing = !!timingTool && namesSignals(wave);
    const deck = slideDeck({ source, slide: currentSlide(), frames, selected: selectedFrame, perFrame: s.values.slides === "frames", timing, truth: !!art.truthTable, kmaps: art.kmaps.map((k) => k.output) });
    const files = deckEntries({ markdown: deck.markdown, source, circuit: text, wavedrom: timing ? wave : null });
    const kept = projectParts({ store, keys: projectKeys({ prefix, tprefix, id }), given: { circuit: text, timing: timingTool?.source }, include: { settings: true, history: false }, fsmFromStored: parts.fsm?.codec?.fromStored });
    const zip = await projectZip({ name: d.title?.trim() || id, files, parts: kept });
    const entries = (await readZip(zip.bytes)).files.map((e) => ({ path: e.name, size: e.data.length }));
    return { zip, entries, notes: deck.notes, slides: deck.slides.length, fileName: `${parts.report.fileSafe(id)}-slides.zip` };
  }
  async function builtDeck(s) {
    const key = JSON.stringify(s);
    if (xc.deck?.key !== key) xc.deck = { key, built: collectDeck(s) };
    return xc.deck.built;
  }
  const projectChoice = (s) => {
    const v = s.values, on = (k) => s.items.includes(k);
    return {
      values: Object.fromEntries(["title", "author", "course", "date", "description"].map((k) => [k, String(v[k] ?? "").trim()])),
      include: { ...Object.fromEntries(["circuit", "timing", "truth", "kmaps", "slide", "code", "data"].map((k) => [k, on(k)])), settings: !!v.settings, history: !!v.history },
    };
  };
  async function builtProject(s) {
    const key = JSON.stringify(s);
    if (xc.zip?.key !== key) xc.zip = { key, built: collectProject(...Object.values(projectChoice(s))) };
    return xc.zip.built;
  }

  /** Files for the Hardware and Data targets: one item's files, or its reason for being unavailable. */
  function textFiles(item) {
    const d = topDoc();
    if (item === "sv" || item === "tb") {
      let r;
      try { r = item === "tb" ? testbenchFile(d, pack) : moduleFile(d, pack); } catch (e) { return { error: e.message }; }
      if (r.problems) return { error: `${problemText(r.problems[0])}${r.problems.length > 1 ? ` (and ${r.problems.length - 1} more)` : ""}` };
      return { files: [{ name: r.name, text: r.text }] };
    }
    const r = parts.func.exportFiles(item, D.serialize(designDoc(), pack), writtenFunction(), portNames());
    if (r.error) return { error: r.error };
    return { files: r.files.map((f) => ({ name: `${designDoc().id}-${f.file}`, text: f.text })) };
  }
  const HARDWARE = [["sv", "SystemVerilog"], ["tb", "Testbench"], ["forms-verilog", "Verilog assign", true], ["function-files", "Function file", true]];
  const DATA = [["table-markdown", "Markdown table"], ["table-latex", "LaTeX table"], ["forms-latex", "LaTeX equations"], ["table-csv", "CSV table"]];

  const frameNames = (fmt) => {
    const n = framesOf(doc).length, what = framesWhat.value;
    return Array.from({ length: n }, (_, i) => exportName(doc.id, frameKind(what), fmt, numbered(i, n)));
  };
  const viewName = (fmt) => opt.view === "timing" ? `timing-diagram.${fmt}` : exportName(doc.id, opt.view === "slide" ? "slide" : "schematic", fmt);
  let exportMode = "view";

  const exportWin = createExportWindow({
    root, buttonClass: BUTTON, status,
    provider: {
      targets: { project: !!PARTS.zip, data: !!PARTS.func, slides: !!PARTS.zip && !!PARTS.slide },
      begin(mode) { Object.assign(xc, { art: null, timing: null, png: new Map(), zip: null, deck: null, values: {} }); exportMode = mode; },
      describe(target) {
        if (target === "project") {
          const d = designDoc(), s = sweep(d, pack), n = portsOf(d).inputs.length, v = xc.values;
          const why = { truth: s.rows ? "" : s.error, kmaps: !s.rows ? s.error : n < 2 || n > 4 ? `A K-map shows 2 to 4 inputs; this design has ${n}.` : "", slide: PARTS.slide ? "" : "The Slide section is not on this page." };
          const stored = rememberedAuthor.load(store, AUTHOR_KEY);
          const items = [["circuit", "Circuit"], ["timing", "Timing diagram"], ["truth", "Truth table"], ["kmaps", "K-maps"], ["slide", "Slide"], ["code", "SystemVerilog"], ["data", "Data"]]
            .map(([id, label]) => ({ id, label, checked: true, disabled: !!why[id], why: why[id] }));
          return { items, options: [
            { kind: "text", name: "title", label: "Title", value: v.title ?? d.id },
            { kind: "text", name: "author", label: "Author", value: v.author ?? stored.author },
            { kind: "check", name: "remember", label: "Remember on this device", checked: v.remember ?? stored.remember },
            { kind: "text", name: "course", label: "Course", value: v.course ?? "" },
            { kind: "date", name: "date", label: "Date", value: v.date ?? today() },
            { kind: "area", name: "description", label: "Description", value: v.description ?? "" },
            { kind: "check", name: "settings", label: "Include layout and view settings", checked: v.settings ?? true },
            { kind: "check", name: "history", label: "Include earlier saves", checked: v.history ?? false },
          ] };
        }
        if (target === "figures") {
          const n = framesOf(doc).length, what = opt.view === "timing" ? "Timing diagram" : opt.view === "slide" ? "Slide" : "Schematic";
          const items = exportMode === "frames" ? [] : [{ id: "view", label: `This view (${what})`, checked: true }];
          items.push({ id: "frames", label: `All frames (${n})`, checked: exportMode === "frames" && n > 0, disabled: !n, why: n ? "" : "No frames yet." });
          return { items, options: [{ kind: "radio", name: "format", label: "Format", value: xc.values.format ?? "svg", choices: [{ value: "svg", label: "SVG" }, { value: "png", label: "PNG, 300 dpi" }] }] };
        }
        if (target === "slides") {
          const n = framesOf(doc).length;
          return { items: [], note: n ? "" : "No frames yet.", options: [{ kind: "radio", name: "slides", label: "Slides", value: xc.values.slides ?? "one", choices: [{ value: "one", label: "This slide" }, ...(n ? [{ value: "frames", label: `One slide per frame (${n})` }] : [])] }] };
        }
        const list = target === "hardware" ? HARDWARE.filter(([, , fn]) => !fn || PARTS.func) : DATA;
        return { items: list.map(([id, label], i) => { const r = textFiles(id); return { id, label, checked: i === 0 && !r.error, disabled: !!r.error, why: r.error ?? "" }; }), options: [] };
      },
      async files(target, s) {
        Object.assign(xc.values, s.values);
        if (target === "project") {
          if (!s.items.length) return { files: [] };
          const b = await builtProject(s);
          return { files: b.entries, note: b.skipped.length ? `Not included: ${b.skipped.join(", ")}.` : "" };
        }
        if (target === "slides") {
          const b = await builtDeck(s);
          return { files: b.entries, note: b.notes.length ? `Not carried: ${b.notes.join("; ")}.` : "" };
        }
        if (target === "figures") {
          const fmt = s.values.format ?? "svg", names = [...(s.items.includes("view") ? [viewName(fmt)] : []), ...(s.items.includes("frames") ? frameNames(fmt) : [])];
          return { files: names.map((path) => ({ path, size: 0 })) };
        }
        return { files: s.items.flatMap((id) => (textFiles(id).files ?? []).map((f) => ({ path: f.name, size: textSize(f.text), data: null }))) };
      },
      async run(target, s, progress) {
        if (target === "project") {
          progress("Writing the project...");
          const choice = projectChoice(s);
          rememberedAuthor.save(store, AUTHOR_KEY, choice.values.author, !!s.values.remember);
          const b = await builtProject(s);
          download(new Blob([b.zip.bytes], { type: "application/zip" }), b.fileName, "application/zip");
          return `Wrote ${b.fileName}, ${b.zip.names.length} files${b.skipped.length ? `; not included: ${b.skipped.join(", ")}` : ""}.`;
        }
        if (target === "slides") {
          progress("Writing the deck...");
          const b = await builtDeck(s);
          download(new Blob([b.zip.bytes], { type: "application/zip" }), b.fileName, "application/zip");
          return `Wrote ${b.fileName}, ${b.slides} slide${b.slides === 1 ? "" : "s"}${b.notes.length ? `; not carried: ${b.notes.join("; ")}` : ""}.`;
        }
        if (target === "figures") {
          const fmt = s.values.format ?? "svg";
          if (s.items.includes("view")) await commands.export(fmt);
          if (s.items.includes("frames")) await commands.framesexport(fmt);
          return null;
        }
        const written = [];
        for (const id of s.items) {
          const r = textFiles(id);
          if (r.error) throw new Error(`Not exported: ${r.error}.`);
          for (const f of r.files) { progress(f.name); download(f.text, f.name, "text/plain"); written.push(f.name); }
        }
        return `Exported ${written.join(", ")}.`;
      },
    },
  });

  /** What a timing region draws: the diagram the timing tool sent, in the given pack's roles, the marked step and the net colours as the options say. */
  const timingNameTex = (name) => { try { return shownTex(name); } catch { return null; } };
  function timingFor(pk, step = selectedFrame) {
    if (!PARTS.timing) return null;
    try {
      const sent = JSON.parse(store.get(TIMING_SEND) ?? "null");
      if (!sent?.source) return null;
      return slideTiming({ source: sent.source, pk, sizes: { parseEdge, textSizeOf, signalNameSizeOf, arrowLabelSizeOf, lineWidthOf }, typesetOf: (name) => { const tex = timingNameTex(name); return tex ? typeset.get(tex) : undefined; }, step, marker: opt.timingMarker, colour: opt.timingColour });
    } catch { return null; }
  }

  /** The schematic alone as the export options say; labels are typeset first. Throws if one cannot be drawn. */
  async function svgNow(_unused = false, at = doc, includeBackdrop = false) {
    await typesetAll(texNeeded(at, pack, { levelTags: opt.levelTags }), typeset);
    return exportSvg(at, packFor(opt.exportDark), { ...drawOpts(), includeBackdrop });   // light by default; dark only if asked
  }

  /** The slide (or one region of it, `only`) as an SVG file, in the export theme. `frame`: draw at that frame's levels, with its step marked. */
  async function slideNow({ only = null, frame = null, includeBackdrop = false } = {}) {
    const pk = packFor(opt.exportDark), s = currentSlide();
    const frames = framesOf(doc);
    const docs = [doc, ...frames.map((f) => applyFrame(doc, f))];
    const timing = timingFor(pk, frame ?? selectedFrame);
    const timingTex = timing ? timingNames(timing.source, parseEdge).map(timingNameTex).filter(Boolean) : [];
    await typesetAll([...new Set([...docs.flatMap((d) => texNeeded(d, pk, { levelTags: opt.levelTags })), ...timingTex])], typeset);
    const logic = s.regions.some((r) => r.kind === "truth" || r.kind === "kmap") ? await logicFiguresTypeset({ frame: frame ?? selectedFrame, pk, tableOutputs: s.tableOutputs, kmapOutputs: s.kmapOutputs }) : null;
    return slideSvg(doc, pk, s, { ...drawOpts(), only, frame, includeBackdrop, timing: timingFor(pk, frame ?? selectedFrame), logic });
  }

  /** The figure as a PNG at 300 dpi at its exported size (scale option included), on a transparent background. */
  async function pngNow() { return pngOf(await svgNow()); }

  const pngOf = (text) => pngOfShared(text);   // M2.1: the code is in tools/shared/src/svg-png.js

  const schematicOutputLabel = () => `${doc.id}-schematic${selectedFrame > 0 ? `-frame-${selectedFrame}` : ""}`;
  /** SCH2: Copy/Export for one figure through the shared createExports; SVG and PNG come from `makeSvg` (which typesets first), LaTeX and Markdown name the PNG. */
  const mountFigureExports = (output, name, makeSvg) => createExports({
    svg: () => makeSvg(),
    png: async () => pngOf(await makeSvg()),
    latex: () => `\\includegraphics{${outputFileName(name(), "png").replace(/\.png$/, "")}}`,
    markdown: () => `![${doc.id}](${outputFileName(name(), "png")})`,
  }, { ready: () => Promise.resolve(), doc: () => doc, name: () => doc.id, tool: "schematic-editor", cache: typeset }).mount(output, name);
  mountFigureExports(svg, schematicOutputLabel, () => svgNow(false, doc, false));


  // ---- level frames (F11.2) ---------------------------------------------------------------------------
  const frameSelected = () => { if (framesOf(doc)[selectedFrame]) return true; status("Select a frame in the list first."); return false; };
  function moveSelected(by) {
    if (!frameSelected() || selectedFrame === 0) return;
    const n = framesOf(doc).length, j = selectedFrame + by;
    if (j < 0 || j >= n) return;
    commit(moveFrame(doc, selectedFrame, by), null);
    selectedFrame = j;
    renderFrames();
  }
  function renderFrames() {
    const frames = framesOf(doc);
    if (selectedFrame >= frames.length) selectedFrame = frames.length - 1;
    const stepNo = $(".fe-stepno"); if (stepNo) stepNo.textContent = frameTotalText(frames.length);
    const sbFrame = $(".fe-sb-frame"); if (sbFrame) sbFrame.textContent = frameText(selectedFrame, frames.length);
    const stepIn = $(".fe-stepinput");
    if (stepIn) { stepIn.min = "0"; stepIn.max = String(Math.max(0, frames.length - 1)); stepIn.disabled = !frames.length;
    if (document.activeElement !== stepIn) stepIn.value = selectedFrame >= 0 ? String(selectedFrame) : ""; }
    { const b = $(`[data-cmd="frameprev"]`); if (b) b.disabled = selectedFrame <= 0; }
    { const b = $(`[data-cmd="framenext"]`); if (b) b.disabled = !frames.length || selectedFrame >= frames.length - 1; }
    { const b = $(`[data-cmd="navframes"]`); if (b) b.disabled = !frames.length; }
    { const b = $(`[data-cmd="framerecapture"]`); if (b) b.disabled = selectedFrame <= 0; }
    for (const c of ["framerename", "framedelete"]) { const b = $(`[data-cmd="${c}"]`); if (b) b.disabled = selectedFrame <= 0; }
    { const b = $(`[data-cmd="frameup"]`); if (b) b.disabled = selectedFrame <= 1; }
    { const b = $(`[data-cmd="framedown"]`); if (b) b.disabled = selectedFrame <= 0 || selectedFrame >= frames.length - 1; }
    const cycleSel = $("[data-nl-cycle]");   // TM7b: the Node levels pane shows which cycle is edited
    if (cycleSel) { cycleSel.options = frames.map((f, i) => [String(i), `${numbered(i, frames.length)} ${f.name}`]); cycleSel.disabled = !frames.length; if (frames.length) cycleSel.value = String(Math.max(0, selectedFrame)); }
    const ol = $(".fe-frame-list");
    ol.innerHTML = frames.length ? frames.map((f, i) => `<li><button type="button" class="fe-frame-item${i === selectedFrame ? " is-selected" : ""}" data-frame="${i}" aria-pressed="${i === selectedFrame}">${numbered(i, frames.length)} ${esc(f.name)}</button></li>`).join("") : `<li class="fe-hint">No frames yet.</li>`;
  }
  $(".fe-frame-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-frame]");
    if (!b) return;
    selectedFrame = +b.dataset.frame;
    render();
    const f = framesOf(doc)[selectedFrame];
    const message = selectedFrame === 0 ? "Showing Frame 0: set initial levels on the canvas." : `Showing frame "${f.name}": its levels are on the canvas.`;
    commit(applyFrame(doc, f), message, { preserveLevels: true });
    timingTool?.setFrame(selectedFrame > 0 ? selectedFrame - 1 : -1);
    renderFrames();
  });

  // ---- frames from the timing diagram: one frame per step, levels from the signals that match wires, ports or elements ----
  function circuitLevelsForTiming() {
    let sent = null;
    try { sent = JSON.parse(store.get(TIMING_SEND) ?? "null"); } catch { sent = null; }
    if (!Array.isArray(sent?.signals)) return {};
    const nets = D.deriveNets(doc, pack), updates = {};
    for (const signal of sent.signals) {
      if (typeof signal?.name !== "string") continue;
      const targets = targetsOf(doc, nets, signal.name, pack);
      const levels = new Set([
        ...targets.wires.map((id) => doc.wires.find((wire) => wire.id === id)?.level),
        ...targets.elements.map((id) => doc.elements.find((element) => element.id === id)?.level),
      ].filter((level) => ["0", "1", "X", "Z"].includes(level)));
      if (levels.size) updates[signal.name] = levels.size === 1 ? [...levels][0] : "X";
    }
    return updates;
  }
  function syncCircuitLevelsToTiming(step) {
    if (!Number.isInteger(step) || step < 0) return;
    if (!timingTool) { pendingTimingSteps.add(step); return; }
    const result = timingTool.setSignalLevels(step, circuitLevelsForTiming());
    if (result.updated) status(`Updated timing step ${step + 1} from the schematic logic levels.`);
    else status(result.error ?? "No matching timing signals to update.", true);
  }
  function populateFromTiming({ auto = false, quiet = false, clearWhenEmpty = false } = {}) {
    if (!PARTS.timing) return;
    let sent = null;
    try { sent = JSON.parse(store.get(TIMING_SEND) ?? "null"); } catch { sent = null; }
    if (!sent?.signals?.length && !clearWhenEmpty) {
      if (!auto) status("There is no timing diagram yet.");
      return;
    }
    const previousFrame = selectedFrame;
    const r = framesFromSignals(doc, D.deriveNets(doc, pack), sent?.signals ?? [], pack);
    // Automatic syncing never fills a figure from a diagram that names nothing in it (say a full-adder diagram and a lone block):
    // that would only add empty frames. Pressing Send, or a diagram that matches, still syncs.
    if (auto && (sent?.signals?.length ?? 0) > 0 && !r.matched.length) return;
    let synced = r.doc;
    if (auto) {   // frames captured past the diagram's last step stay until they are sent to timing; a resync must not wipe them
      const old = framesOf(doc), fresh = framesOf(synced);
      if (old.length > fresh.length) synced = { ...synced, groups: { ...(synced.groups ?? {}), frames: [...fresh, ...old.slice(fresh.length)] } };
    }
    const step = timingTool?.frame ?? -1;
    const last = framesOf(synced).length - 1;
    selectedFrame = step >= 0 ? Math.min(step + 1, last) : previousFrame < 0 ? -1 : Math.min(previousFrame, last);
    const frames = framesOf(synced);
    const next = selectedFrame >= 0 && frames[selectedFrame] ? applyFrame(synced, frames[selectedFrame]) : synced;
    commit(next, null, { preserveLevels: true });
    renderFrames();
    timingTool?.setFrame(selectedFrame > 0 ? selectedFrame - 1 : -1);
    if (!quiet) status(`Frame 0 and ${r.steps} timing steps are now synced. Drives: ${r.matched.join(", ") || "nothing"}.${r.unmatched.length ? ` No wire, port or element named: ${r.unmatched.join(", ")} (name a wire with its Net label).` : ""}`, !!r.steps && !r.matched.length);
  }
  function calculateTiming() {
    if (!timingTool) return status("Open the timing editor first.", true);
    if (logicModeOf(doc) !== "calculated") return status("Enable calculated logic levels before calculating timing.", true);
    const signals = timingTool.getSignals();
    if (!signals.length) return status("Add timing signals before calculating.", true);
    // Behaviour is circuit-model's simulator (simlevels.js). What it cannot calculate: a level that changes inside a step
    // (a fractional period or shift: each frame holds one level per step), and a calculated signal drawn with a period
    // or a shift (its calculated cells are its own wave characters).
    const inexact = signals.find((signal) => signal.exact === false);
    if (inexact) return status(`Cannot calculate with ${inexact.name}: with period ${inexact.period}, phase ${inexact.phase || 0} and delay ${inexact.delay || 0} its level changes inside a step, and a frame holds one level per step.`, true);
    const nets = D.deriveNets(doc, pack);
    // Timing-pane cells set by hand on a driven signal are forces in their frames (F24): record them from the frames.
    const synced = handLevelsFromFrames(framesFromSignals(doc, nets, signals, pack).doc, pack, 1);
    const driven = drivenWireIds(synced, pack);
    const shiftedOutput = signals.find((signal) => (signal.period !== 1 || signal.phase || signal.delay) && targetsOf(synced, nets, signal.name, pack).wires.some((id) => driven.has(id)));
    if (shiftedOutput) return status(`Cannot calculate ${shiftedOutput.name}: a calculated signal needs period 1 and zero phase and delay.`, true);
    const frames = framesOf(synced);
    let problem = null, results = [], forced = null;
    try {
      const levels = frames.map((frame) => ({ ...frame.levels }));   // inputs only count; hand-set driven levels are the scenario's (F24)
      const pulses = frames.slice(1).map((_, i) => signals.filter((signal) => signal.pulses[i]).flatMap((signal) => {
        const target = targetsOf(synced, nets, signal.name, pack);
        return [...target.wires, ...target.ports];
      }));
      const run = calculateSteps(synced, pack, levels, pulses);
      results = run.results; forced = run.forced;
      if (run.warnings.length) problem = `Feedback did not settle in ${run.warnings.length === 1 ? "one step" : `${run.warnings.length} steps`}; those outputs are X.`;
    } catch (error) {
      problem = `Calculation stopped: ${error.message}`;
    }
    if (results.length) {
      let next = setCalculatedFrames(synced, results, forced);
      const current = framesOf(next)[selectedFrame];
      if (current) next = applyFrame(next, current);
      commit(next, null, { preserveLevels: true });
      const rows = nodeLevelRows();
      const candidates = new Map(rows.filter((row) => !row.name.startsWith("Unconnected ")).map((row) => [row.name, [...row.wires, ...row.ports]]));
      for (const signal of signals) {
        const target = targetsOf(next, nets, signal.name, pack);
        candidates.set(signal.name, [...target.wires, ...target.ports]);
      }
      const updates = {};
      for (const [name, ids] of candidates) for (const [step, generated] of results.entries()) {
        const levels = [...new Set(ids.map((id) => generated[id]).filter(Boolean))];
        if (levels.length === 1) (updates[name] ??= {})[step] = levels[0];
      }
      if (Object.keys(updates).length) timingTool.setCalculatedLevels(updates);
      renderFrames();
    }
    status(problem ? `Calculated ${results.length} timing steps. ${problem}` : `Calculated ${results.length} timing steps.`, !!problem);
  }
  function selectTimingFrame(step) {
    if (!Number.isInteger(step) || step < 0) return;
    const index = step + 1, frame = framesOf(doc)[index];
    if (!frame) return;
    selectedFrame = index;
    commit(applyFrame(doc, frame), null, { preserveLevels: true });
    renderFrames();
  }
  life.on(window, "storage", (e) => {
    if (e.key === TIMING_SEND) populateFromTiming({ auto: true, quiet: true, clearWhenEmpty: true });
  });

  /** One slide with every frame as a small figure, labelled with its name. */
  async function gridNow(frames, includeBackdrop = false) {
    const pk = packFor(opt.exportDark), size = slideSize(currentSlide().format);
    await typesetAll([...texNeeded(doc, pk, { levelTags: opt.levelTags }), ...frames.map((f) => frameTex(f.name))], typeset);
    return exportGridSvg(doc, pk, frames.map((f) => ({ name: f.name, doc: applyFrame(doc, f) })), size, { ...drawOpts(), includeBackdrop });
  }

  function download(content, name, type) {
    const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ---- W3: one design. The Timing Diagram and the truth table show the circuit on the canvas (its top level) ----------
  function namesSignals(source) { return /["']?name["']?\s*:/.test(String(source ?? "")); }
  /** The circuit the Timing Diagram and the sweep read: the whole design, even while a module's block is open. */
  function designDoc() { return levels.length ? topDoc() : doc; }
  // ---- W3 (Blake, 2026-11-29): the label always supersedes the node name in what the user sees (names.js) -------------
  function signalLabelText(name) { return N.labelText(designDoc(), name, pack); }
  function shownTex(name) { return N.shownTex(designDoc(), name, pack); }
  const portNames = () => N.displayNames(designDoc(), pack);
  function namesKey() { return N.namesKey(designDoc()); }
  /** Save an edited label for a signal (empty: back to its port's label), as one undo step. */
  function setSignalLabel(name, text) {
    if (levels.length) { status("Go back to the top level to edit a signal's label.", true); return; }
    commit(N.withSignalLabel(doc, name, text), text ? `Label of ${name} set.` : `Label of ${name} cleared.`);
  }
  /** FX2: a timing lane that is a circuit node was renamed: rename the net's label here (one undo step), so there is one name. */
  function renameNode(from, to) {
    if (levels.length) return { error: "Go back to the top level to rename a net." };
    const r = N.renameNet(doc, pack, from, to);
    if (r.error) return { error: r.error };
    commit(r.doc, `Renamed the net ${from} to ${to}.`);
    foldTimingSync = true;   // the lane is renamed right after this returns; its sync is part of the same step
    queueMicrotask(() => { foldTimingSync = false; linkedRenameDepth = history.depth; });
    return { ok: true };
  }
  /** FX3: the pane's Undo or Redo of a lane rename also undoes or redoes the net label (one step, Blake 2026-12-04). */
  function linkedUndoRedo(redo) {
    if (levels.length) return false;
    if (redo ? !(history.depth === linkedRenameDepth - 1 && history.redoSize) : history.depth !== linkedRenameDepth) return false;
    settlingLinked = true;
    queueMicrotask(() => { settlingLinked = false; });
    commands[redo ? "redo" : "undo"]();
    return true;
  }
  /**
   * The diagram a design needs, or null to keep the one there: a diagram naming signals the circuit lacks (left over from
   * another design) is replaced, and so is an empty one when a file is opened or imported. The replacement steps through
   * every input row (sweep.js, the simulator) for a combinational circuit, else it is empty.
   */
  function timingForDesign(next, opened) {
    if (!PARTS.timing || !parts.timing?.fitsCircuit) return null;
    const source = timingTool ? timingTool.source : store.get(TIMING_SOURCE);
    if (namesSignals(source) ? parts.timing.fitsCircuit(source, D.serialize(next, pack)) : !opened) return null;
    const s = sweep(next, pack);
    if (s.rows) return s;
    return namesSignals(source) ? { timing: { signal: [] } } : null;
  }
  /** Give the Timing Diagram a new source without turning it back into frames (the frames came with the circuit). */
  function setTimingSource(timing) {
    const text = typeof timing === "string" ? timing : JSON.stringify(timing);
    if (!timingTool) { store.set(TIMING_SOURCE, text); store.remove(TIMING_SEND); return; }
    quietTiming = true;
    try { timingTool.source = text; } finally { quietTiming = false; }
    timingTool.setCircuit(D.serialize(designDoc(), pack));
    timingTool.setFrame(selectedFrame > 0 ? selectedFrame - 1 : -1);
  }

  /** Open a saved file. With `record`, it is an undo step; on start-up it is not. */
  function load(text, record = true) {
    const { doc: parsed, nets } = D.parse(text);
    let next = ensureFrameZero(resolveLogic(convertHandLevels(parsed, pack), pack));   // files from before F24: hand-set levels to scenario fields
    try { drawing(next, pack, { typeset }); D.lint(next, pack); } catch (e) { throw new Error(`the figure could not be drawn (${e.message})`); }   // a dry run: nothing changes if it fails
    loadWarnings = D.netsMatch(nets, D.deriveNets(next, pack)) ? [] :
      ["The file's nets did not match its drawing. Saving writes the nets the drawing makes."];
    // W3: the Timing Diagram follows the design opened; its frames come in the same undo step as the circuit
    const fresh = timingForDesign(next, record);
    if (fresh?.signals && framesOf(next).length <= 1) next = framesFromSignals(next, D.deriveNets(next, pack), fresh.signals, pack).doc;
    loadingDesign = true;
    try {
      if (record) { exitToTop(); selectedFrame = 0; commit(next, `Opened ${next.id}.`); }
      else { levels.length = 0; doc = next; history.clear(); timingTool?.setCircuit(D.serialize(doc, pack)); }
    } finally { loadingDesign = false; }
    if (fresh) setTimingSource(fresh.timing);
    renderPalette();
    applyBackdrop();
    refreshTruthPortList();
    unsaved = false;   // what was just opened matches a file
    selection = none();
    selectedJunction = null;
    render();
    followFunction();
    queueTypeset().then(() => view.fit(lastDrawing?.box ?? null));
    view.fit(lastDrawing?.box ?? null);
  }

  // ---- input -------------------------------------------------------------------------------
  root.addEventListener("click", (e) => {
    if (e.target.closest(".fe-modsec, .fe-mod-pane")) return;   // SHELL2.14: a module tool's own buttons
    const b = e.target.closest("[data-cmd]");
    if (b && commands[b.dataset.cmd]) commands[b.dataset.cmd]();
  });
  root.querySelector(".fe-palette").addEventListener("click", (e) => {
    const b = e.target.closest("[data-type]");
    if (b) { if (pack.parametersOf(b.dataset.type, doc.elements).length) openFamily(b, b.dataset.type, e.detail === 0); else startPlacing(b.dataset.type, e.detail === 0); return; }
    const mod = e.target.closest("[data-module]");
    if (mod) { placeModule(mod.dataset.module, e.detail === 0); return; }
    const pre = e.target.closest("[data-preset]");
    const preset = pre && presetById(pre.dataset.preset);
    if (preset) startPlacing(BLOCK, e.detail === 0, structuredClone(preset.params));
  });
  // ---- the Timing Diagram section (F18): the same module as before, mounted once ----------------------------
  const tpBody = $(".fe-timing-body");
  let destroyed = false;   // a mount that finishes after destroy() is a no-op
  async function mountTiming() {
    if (!PARTS.timing || destroyed) return;
    if (timingTool) return;
    const { mount } = parts.timing;   // the Timing Diagram tool, lent by the composite
    timingTool = await mount(tpBody, {
      docked: true, betaFeatures: true, storageKey: TIMING_SOURCE, sendKey: TIMING_SEND, editorKey: AUTOSAVE,
      controlsRoot: $(".fe-timing-controls"), viewTabsRoot: $("[data-tb=timingviews]"),
      mergeConnectedNodes: true, allowTexSignalNames: true,
      typesetSignalNames: async (names) => {
        const texByName = new Map(names.map((name) => [name, shownTex(name)]));
        await typesetAll([...new Set(texByName.values())], typeset);
        return new Map([...texByName].map(([name, tex]) => [name, typeset.get(tex)]));
      },
      texSignalName: (name) => shownTex(name),
      signalLabel: (name) => signalLabelText(name), onSignalLabel: (name, text) => setSignalLabel(name, text),
      onRenameNode: (from, to) => renameNode(from, to),
      onLinkedUndo: () => linkedUndoRedo(false), onLinkedRedo: () => linkedUndoRedo(true),
      onStatus: (m, err) => { if (opt.view === "timing") status(m, err); },
      onFrameChange: selectTimingFrame,
      onChange: () => {
        if (!quietTiming) {
          const steps = history.depth, fold = foldTimingSync, before = history.stash(), keep = settlingLinked ? before : null;
          foldTimingSync = false;
          populateFromTiming({ auto: true, quiet: true, clearWhenEmpty: true });
          if (keep) history.restore(keep);   // FX3: settling after a linked Undo or Redo is not a step
          if (fold && history.depth === steps + 1) history.restore(before);   // FX2: one Undo step for the rename and its frame sync
        }
        if (opt.slideView) syncSlide();
      },
    });
    if (destroyed) { timingTool?.destroy?.(); timingTool = null; return; }
    if (!$("[data-do=calculate-timing]")) {   // TM2: in the Logic pane, beside "Calculate logic levels"; shown in the Timing tab
      $(".fe-logic-mode").insertAdjacentHTML("beforeend", `<div class="fe-theme-buttons" data-views="timing"${shownNow.includes("timing") ? "" : " hidden"}><button type="button" class="btn btn-sm fe-btn" data-do="calculate-timing">Calculate timing from schematic</button></div>`);
      $("[data-do=calculate-timing]").addEventListener("click", calculateTiming);
    }
    timingTool.setCircuit(D.serialize(designDoc(), pack));
    timingTool.setFrame(selectedFrame > 0 ? selectedFrame - 1 : -1);
    syncTimingSelection();
    if (refreshFramesWhenTimingReady) {
      refreshFramesWhenTimingReady = false;
      populateFromTiming({ auto: true, quiet: true });
    }
    for (const step of pendingTimingSteps) syncCircuitLevelsToTiming(step);
    pendingTimingSteps.clear();
    if (fitTimingWhenReady) { fitTimingWhenReady = false; timingTool.fit(); }
    setupTruthTable();
    if (opt.slideView) syncSlide();
  }

  function setupTruthTable() {
    const pane = funcSection?.casesPane?.querySelector(".td-truth");   // TM4: the Function section's Cases tab
    if (!pane || !timingTool || pane.dataset.ready) return;
    pane.dataset.ready = "true";
    const inputNames = pane.querySelector("[data-truth-inputs]");
    const outputNames = pane.querySelector("[data-truth-outputs]");
    const tableInput = pane.querySelector("[data-truth-table]");
    const tableGrid = pane.querySelector("[data-truth-grid]");
    const tableMode = pane.querySelector("[data-truth-mode]");
    const latexOutput = pane.querySelector("[data-truth-latex]");
    const latexStatus = pane.querySelector("[data-truth-latex-status]");
    const portList = pane.querySelector("#td-truth-ports");
    const results = pane.querySelector(".td-truth-results");
    // W3: the fields and their suggestions show each net's label as plain text (C_out); what is typed, label or name,
    // is read back as the net's name (the table and its CSV keep the real names)
    const parseNames = (input) => input.value.split(/[,\s;]+/).filter(Boolean)
      .map((token) => realName(token));
    /** What the person sees is the label; the circuit is asked by name. */
    const realName = (token) => (tableMode.value === "circuit" ? N.nameFromPlain(doc, N.signalNames(doc, pack), token, pack) : token);
    const headingFor = (name) => (tableMode.value === "circuit" ? N.headingOf(doc, pack, name) : name);
    const plainNames = (names) => names.map(headingFor).join(", ");
    /** The CSV with its heading row in the circuit's names. */
    const realCsv = (text) => {
      const lines = String(text).trim().split(/\r?\n/);
      if (tableMode.value !== "circuit" || !lines[0]) return text;
      try { lines[0] = parseTable(lines[0])[0].map((n) => csvCell(realName(n))).join(lines[0].includes("\t") ? "\t" : ","); } catch { return text; }
      return lines.join("\n");
    };
    /** The LaTeX table, its headings drawn as the labels are. */
    const tableLatex = (text) => latexTable(text, tableMode.value === "circuit" ? parseTable(text)[0].map((n) => shownTex(realName(n))) : null);
    let tableActions = null;
    const truthLabel = () => `${doc.id}-truth-table`;
    const truthRows = () => {
      const table = tableGrid.querySelector("table");
      if (!table) return [];
      const headings = [...table.querySelectorAll("thead [data-table-name]")].map((th) => th.dataset.tableName);
      return [headings, ...[...table.querySelectorAll("tbody tr")].map((tr) => [...tr.querySelectorAll("input")].map((input) => input.value))];
    };
    const truthCsv = (rows) => rows.map((row) => row.map(csvCell).join(",")).join("\n");
    const truthMarkdown = (rows) => {
      if (!rows.length) throw new Error("The truth table is empty.");
      const cell = (value) => String(value).replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
      return `| ${rows[0].map(cell).join(" | ")} |\n| ${rows[0].map(() => "---").join(" | ")} |\n${rows.slice(1).map((row) => `| ${row.map(cell).join(" | ")} |`).join("\n")}`;
    };
    const truthTableSvg = async (rows) => {
      if (!rows.length || !rows[0].length) throw new Error("The truth table is empty.");
      const headerTex = rows[0].map((name) => shownTex(realName(name)));
      const bodyTex = rows.slice(1).flat().map((value) => String(value));
      await typesetAll([...new Set([...headerTex, ...bodyTex].filter(Boolean))], typeset);
      const cellW = 96, rowH = 34, width = rows[0].length * cellW, height = rows.length * rowH;
      const glyph = (tex, cx, cy) => {
        if (!tex) return "";
        const parsed = typeset.get(tex);
        if (!parsed?.ok) throw new Error(`Could not typeset table cell: ${parsed?.error ?? tex}`);
        const w = parsed.width * 18, h = (parsed.height + parsed.depth) * 18;
        return `<svg x="${cx - w / 2}" y="${cy - h / 2}" width="${w}px" height="${h}px" viewBox="${parsed.left * 1000} ${-parsed.height * 1000} ${parsed.width * 1000} ${(parsed.height + parsed.depth) * 1000}"><g color="currentColor">${statusNodesMarkup(parsed.nodes)}</g></svg>`;
      };
      const lines = Array.from({ length: rows.length + 1 }, (_, i) => `<path d="M0 ${i * rowH + .5}H${width}"/>`).join("");
      const headings = headerTex.map((tex, col) => glyph(tex, col * cellW + cellW / 2, rowH / 2)).join("");
      const body = rows.slice(1).map((row, r) => row.map((value, col) => glyph(String(value), col * cellW + cellW / 2, (r + 1.5) * rowH)).join("")).join("");
      return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Truth table" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" stroke="currentColor"><g stroke-width="1">${lines}</g><g fill="currentColor" stroke="none">${headings}${body}</g></svg>`;
    };
    const truthFormats = {
      latex: () => {
        const rows = truthRows();
        if (!rows.length) throw new Error("The truth table is empty.");
        const csv = truthCsv(rows);
        const headings = rows[0].map((name) => shownTex(realName(name)));
        return tableLatex(csv, headings);
      },
      markdown: () => truthMarkdown(truthRows()),
      svg: async () => truthTableSvg(truthRows()),
      png: async () => pngOfPx(await truthTableSvg(truthRows())),
    };
    const storageKey = () => `${TRUTH_TABLE}:${encodeURIComponent(doc.id)}`;
    let lastDefaultHeader = "";
    let lastDefaultInputs = "";
    let lastDefaultOutputs = "";
    // W3: the table fills itself from the circuit (sweep.js) until someone types in it or opens a saved copy
    let autoTable = true;
    // INT3: in the Workbench the grid is a view of the one function: it shows the written function (else the circuit's, below)
    // and an edited cell writes it back (writeGrid), so the Function section, the K-map and the circuit follow.
    const linked = () => PARTS.func && tableMode.value === "circuit";
    const autoFill = () => {
      if (!autoTable || tableMode.value !== "circuit") return;
      const written = linked() ? writtenFunction() : null;
      if (written?.length) {
        try {
          const rows = rowsFromFunctions(written, headingFor);
          inputNames.value = lastDefaultInputs = plainNames(written[0].variables);
          outputNames.value = lastDefaultOutputs = plainNames(written.map((f) => f.output ?? f.id));
          tableInput.value = rows.map((r) => r.map(csvCell).join(",")).join("\n");
          lastDefaultHeader = defaultHeader();
          refreshLatex(); renderTableGrid();
          return;
        } catch { /* a function the grid cannot show: the circuit's table below */ }
      }
      const inputs = parseNames(inputNames), outputs = parseNames(outputNames);
      const s = inputs.length && outputs.length ? sweep(doc, pack, { inputs, outputs }) : {};
      if (!s.rows) return;
      const columns = [...inputs, ...outputs];
      tableInput.value = [columns.map((c) => csvCell(headingFor(c))).join(","), ...s.rows.map((r) => columns.map((c) => r.inputs[c] ?? r.outputs[c]).map(csvCell).join(","))].join("\n");
      refreshLatex(); renderTableGrid();
    };
    const refreshPorts = () => {
      const inputs = doc.ports.filter((port) => port.dir === "in").map((port) => port.id);
      const outputs = N.signalNames(doc, pack).filter((name) => !inputs.includes(name));
      portList.innerHTML = N.signalNames(doc, pack).map((name) => {
        const port = doc.ports.find((item) => item.id === name);
        const kind = port?.dir === "in" ? "Input" : port?.dir === "out" ? "Output" : "Net";
        return `<option value="${esc(N.plainName(doc, name, pack))}">${kind}</option>`;
      }).join("");
      if (tableMode.value === "arbitrary") return;
      for (const [field, direction] of [[inputNames, "in"], [outputNames, "out"]]) {
        const available = direction === "in" ? inputs : outputs;
        const previousDefault = direction === "in" ? lastDefaultInputs : lastDefaultOutputs;
        const chosen = parseNames(field);
        if (!chosen.length || field.value.trim() === previousDefault || chosen.some((name) => !available.includes(name))) {
          field.value = plainNames(available);
        }
      }
      lastDefaultInputs = inputNames.value.trim();
      lastDefaultOutputs = outputNames.value.trim();
    };
    const validateInputs = (names) => {
      if (!names.length) throw new Error("Choose at least one input port.");
      if (new Set(names).size !== names.length) throw new Error("Choose each input port only once.");
      const available = new Set(doc.ports.filter((port) => port.dir === "in").map((port) => port.id));
      for (const name of names) if (!available.has(name)) throw new Error(`"${name}" is not an input port in this circuit.`);
    };
    const validateOutputs = (names) => {
      if (!names.length) throw new Error("Choose at least one output net.");
      if (new Set(names).size !== names.length) throw new Error("Choose each output net only once.");
      const available = new Set(namedNetNames(doc));
      for (const name of names) if (!available.has(name)) throw new Error(`"${name}" is not a named net in this circuit.`);
    };
    const csvCell = (value) => /[",\t\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
    const renderTableGrid = () => {
      let rows;
      try { rows = parseTable(tableInput.value); }
      catch { tableGrid.replaceChildren(); if (tableActions) tableActions.element.hidden = true; return; }
      tableGrid.innerHTML = `<table><thead><tr>${rows[0].map((name) => `<th scope="col" data-table-name="${esc(name)}">${esc(name)}</th>`).join("")}</tr></thead><tbody>${rows.slice(1).map((row, i) => `<tr>${row.map((value, j) => `<td><input class="form-control form-control-sm" data-table-row="${i + 1}" data-table-col="${j}" aria-label="Case ${i + 1}, ${esc(rows[0][j])}" value="${esc(value)}"></td>`).join("")}</tr>`).join("")}</tbody></table>`;
      const headings = [...tableGrid.querySelectorAll("[data-table-name]")];
      const pairs = headings.map((heading) => {
        try { return [heading, shownTex(realName(heading.dataset.tableName))]; } catch { return [heading, null]; }
      });
      typesetAll(pairs.map(([, tex]) => tex).filter(Boolean), typeset).then(() => {
        for (const [heading, tex] of pairs) {
          const parsed = tex && typeset.get(tex);
          if (!heading.isConnected || !parsed?.ok) continue;
          heading.innerHTML = `<svg role="img" aria-label="${esc(heading.dataset.tableName)}" viewBox="${parsed.left * 1000} ${-parsed.height * 1000} ${parsed.width * 1000} ${(parsed.height + parsed.depth) * 1000}" width="${parsed.width}em" height="${parsed.height + parsed.depth}em"><g color="currentColor">${statusNodesMarkup(parsed.nodes)}</g></svg>`;
        }
      }).catch((error) => { latexStatus.textContent = `Could not typeset table names: ${error.message}`; latexStatus.setAttribute("data-error", ""); });
      if (tableActions) tableActions.element.hidden = false;
      else tableActions = mountOutputActions(tableGrid, { label: truthLabel, formats: truthFormats });
    };
    const defaultHeader = () => [...new Set([...parseNames(inputNames), ...parseNames(outputNames)])].map((n) => csvCell(headingFor(n))).join(",");
    const refreshTableHeader = (force = false) => {
      const current = tableInput.value.trim();
      const lines = current.split(/\r?\n/);
      const next = defaultHeader();
      const replace = force || !current || (lines.length === 1 && current === lastDefaultHeader);
      lastDefaultHeader = next;
      if (replace) {
        tableInput.value = next;
        refreshLatex();
        renderTableGrid();
      }
    };
    const showResults = (result) => {
      const passed = result.checks.filter((item) => item.pass).length;
      const unresolved = result.checks.reduce((count, item) => count + item.outputs.filter((output) => output.unresolved).length, 0);
      results.removeAttribute("data-error");
      results.innerHTML = `<p>${passed} of ${result.checks.length} cases match the circuit.${unresolved ? ` ${unresolved} output(s) unresolved (X).` : ""}</p><ol>${result.checks.map((item) => {
        const detail = item.outputs.map((o) => ({ ...o, name: headingFor(o.name) })).map((output) => output.unresolved ? `${output.name}: UNRESOLVED (expected ${output.expected}, got X)` : output.pass ? `${output.name}: PASS` : `${output.name}: expected ${output.expected}, got ${output.actual}`).join("; ");
        return `<li data-pass="${item.pass}">Case ${item.case} (${Object.entries(item.inputs).map(([name, value]) => `${esc(headingFor(name))}=${value}`).join(", ")}): ${esc(detail)}</li>`;
      }).join("")}</ol>`;
    };
    const displayError = (error) => {
      results.dataset.error = "true";
      results.innerHTML = `<p data-error>${esc(error.message)}</p>`;
    };
    const buildLatex = () => {
      if (!tableInput.value.trim()) throw new Error("Enter a header row and truth-table cases.");
      return tableLatex(tableInput.value);
    };
    const refreshLatex = () => {
      if (!tableInput.value.trim()) {
        latexOutput.value = "";
        latexStatus.textContent = "";
        latexStatus.removeAttribute("data-error");
        return null;
      }
      try {
        latexOutput.value = buildLatex();
        latexStatus.textContent = "";
        latexStatus.removeAttribute("data-error");
        return latexOutput.value;
      } catch (error) {
        latexOutput.value = "";
        latexStatus.textContent = error.message;
        latexStatus.setAttribute("data-error", "");
        return null;
      }
    };
    const restoreProjectCopy = () => {
      tableInput.value = "";
      const saved = store.get(storageKey());
      if (!saved) { refreshTableHeader(true); refreshLatex(); autoTable = true; autoFill(); return; }
      try {
        if (saved.length > 100000) throw new Error("the saved copy is too large");
        const copy = JSON.parse(saved);
        if (copy?.schema !== "figure-editor-truth-table/1" || typeof copy.inputs !== "string" ||
            typeof copy.outputs !== "string" || typeof copy.csv !== "string") {
          throw new Error("the saved copy has an unsupported format");
        }
        inputNames.value = copy.inputs;
        outputNames.value = copy.outputs;
        tableMode.value = copy.mode === "arbitrary" ? "arbitrary" : "circuit";
        lastDefaultInputs = inputNames.value.trim();
        lastDefaultOutputs = outputNames.value.trim();
        lastDefaultHeader = defaultHeader();
        tableInput.value = copy.csv;
        refreshLatex();
        renderTableGrid();
        autoTable = false;
        latexStatus.textContent = "Loaded this project's saved copy.";
      } catch (error) {
        refreshTableHeader(true);
        refreshLatex();
        latexStatus.textContent = `Could not load the saved copy: ${error.message}`;
        latexStatus.setAttribute("data-error", "");
      }
    };
    const snapshot = () => {
      const csv = tableInput.value;
      if (!csv.trim()) return null;
      let latex = null, error = null;
      try { latex = tableLatex(csv); } catch (e) { error = e.message; }
      return { schema: "figure-editor-truth-table/1", mode: tableMode.value, inputs: inputNames.value, outputs: outputNames.value, csv, latex, ...(error ? { error } : {}) };
    };
    truthTableSnapshot = snapshot;
    refreshTruthPortList = () => { refreshPorts(); refreshTableHeader(); autoFill(); renderTableGrid(); };
    truthTableProjectChanged = () => { refreshPorts(); restoreProjectCopy(); };
    const applyResult = (result, message, showDiagram) => {
      timingTool.source = JSON.stringify(result.timing);
      selectedFrame = 0;
      commit({ ...doc, groups: { ...(doc.groups ?? {}), frames: result.frames } }, null);
      renderFrames();
      timingTool.setFrame(-1);
      status(message);
      if (showDiagram) timingTool.showView("diagram");
    };
    refreshPorts();
    restoreProjectCopy();
    tableMode.addEventListener("change", () => {
      autoTable = tableMode.value === "circuit";
      if (tableMode.value === "circuit") { lastDefaultInputs = ""; lastDefaultOutputs = ""; inputNames.value = ""; outputNames.value = ""; refreshPorts(); }
      refreshTableHeader(true);
      autoFill();
      results.replaceChildren();
    });
    for (const field of [inputNames, outputNames]) field.addEventListener("input", () => { refreshTableHeader(); autoFill(); });
    tableInput.addEventListener("input", () => { autoTable = false; refreshLatex(); renderTableGrid(); });
    /** INT3: the edited grid becomes the written function (the circuit builds itself if it still follows it). */
    const writeGrid = async () => {
      let r;
      try { r = functionsFromRows(parseTable(tableInput.value).map((row, i) => (i ? row : row.map(realName))), parseNames(inputNames).length); }
      catch (error) { displayError(error); return; }
      if (r.error) { displayError(new Error(r.error)); status(r.error, true); return; }
      const before = writtenFunction();
      if (before && parts.func.keyOf(before) === parts.func.keyOf(r.functions)) return;
      await mountFunction();
      if (funcSection) funcSection.write(r.functions); else setWrittenFunction(r.functions);
    };
    tableGrid.addEventListener("change", (event) => { if (linked() && event.target.closest("[data-table-row]")) writeGrid(); });
    tableGrid.addEventListener("input", (event) => {
      const input = event.target.closest("[data-table-row]");
      if (!input) return;
      if (linked()) {   // the cell is typed into the text now; the function is written when the cell is left
        try { const rows = parseTable(tableInput.value); rows[Number(input.dataset.tableRow)][Number(input.dataset.tableCol)] = input.value; tableInput.value = rows.map((row) => row.map(csvCell).join(",")).join("\n"); refreshLatex(); } catch (error) { displayError(error); }
        return;
      }
      autoTable = false;
      try {
        const rows = parseTable(tableInput.value);
        rows[Number(input.dataset.tableRow)][Number(input.dataset.tableCol)] = input.value;
        tableInput.value = rows.map((row) => row.map(csvCell).join(",")).join("\n");
        refreshLatex();
      } catch (error) { displayError(error); }
    });
    pane.addEventListener("click", (event) => {
      const action = event.target.closest("[data-truth-action]")?.dataset.truthAction;
      if (!action) return;
      try {
        if (action === "create" || (action === "generate" && tableMode.value === "arbitrary")) {
          const inputs = parseNames(inputNames), outputs = parseNames(outputNames);
          if (!inputs.length || !outputs.length || inputs.length > 6 || inputs.length + outputs.length > 32) throw new Error("Choose 1–6 inputs and at least one output, with at most 32 columns.");
          if (new Set([...inputs, ...outputs]).size !== inputs.length + outputs.length) throw new Error("Every input and output needs a unique name.");
          if (tableMode.value === "circuit") { validateInputs(inputs); validateOutputs(outputs); }
          const columns = [...inputs, ...outputs];
          tableInput.value = [columns.map((c) => csvCell(headingFor(c))).join(","), ...Array.from({ length: 2 ** inputs.length }, (_, i) =>
            columns.map((_, j) => action === "generate" && j < inputs.length ? String((i >> (inputs.length - 1 - j)) & 1) : "").join(","))].join("\n");
          autoTable = false;
          refreshLatex(); renderTableGrid();
          results.removeAttribute("data-error");
          results.textContent = `${2 ** inputs.length} cases ready to edit.`;
        } else if (action === "generate") {
          const inputs = parseNames(inputNames), outputs = parseNames(outputNames);
          validateInputs(inputs); validateOutputs(outputs);
          const generated = truthTable(doc, pack, inputs, outputs);
          const signals = new Map(generated.timing.signal.filter((signal) => signal.name).map((signal) => [signal.name, signal.wave]));
          const expand = (wave) => {
            let previous = "";
            return [...wave].map((value) => value === "." ? previous : (previous = value)).join("");
          };
          const waves = new Map([...signals].map(([name, wave]) => [name, expand(wave)]));
          const columns = [...inputs, ...outputs];
          tableInput.value = [columns.map((c) => csvCell(headingFor(c))).join(","),
            ...Array.from({ length: generated.frames.length }, (_, step) => columns.map((name) => {
              const value = waves.get(name)[step];
              return inputs.includes(name) ? value : value.toUpperCase();
            }).map(csvCell).join(",")),
          ].join("\n");
          refreshLatex();
          renderTableGrid();
          results.removeAttribute("data-error");
          results.innerHTML = `<p>Generated ${generated.frames.length} cases. Edit the table, then check it against the circuit.</p>`;
          autoTable = true;
          applyResult(generated, `Generated ${generated.frames.length} input cases.`, true);
        } else if (action === "check") {
          const checked = parseTruthTable(realCsv(tableInput.value), doc, pack);
          showResults(checked);
          const passed = checked.checks.filter((item) => item.pass).length;
          const unresolved = checked.checks.reduce((count, item) => count + item.outputs.filter((output) => output.unresolved).length, 0);
          applyResult(checked, `${passed} of ${checked.checks.length} truth-table cases match the circuit.${unresolved ? ` ${unresolved} output(s) unresolved (X).` : ""}`, false);
        } else if (action === "save-copy") {
          const latex = refreshLatex();
          if (!latex) throw new Error(latexStatus.textContent || "Enter a valid truth table before saving a copy.");
          const copy = JSON.stringify({ schema: "figure-editor-truth-table/1", mode: tableMode.value, inputs: inputNames.value, outputs: outputNames.value, csv: tableInput.value, latex });
          if (!store.set(storageKey(), copy)) throw new Error("Could not save the truth table copy in this browser (storage may be unavailable or full).");
          latexStatus.textContent = "Saved the table and LaTeX with this project in this browser.";
          status("Saved a truth-table copy with this project.");
        } else if (action === "export-copy") {
          const latex = refreshLatex();
          if (!latex) throw new Error(latexStatus.textContent || "Enter a valid truth table before exporting a copy.");
          download(new Blob([latex], { type: "application/x-tex" }), exportName(doc.id, "truth_table", "tex"), "application/x-tex");
          latexStatus.textContent = `Exported ${doc.id}-truth-table.tex.`;
          status(`Exported ${doc.id}-truth-table.tex.`);
        }
      } catch (error) { displayError(error); status(error.message, true); }
    });
  }
  // ---- the Function section: the host's side of parts.func ----------------------------------------------
  let funcSection = null, funcMounting = null, funcTimer = null, fitOnFigure = false;
  const writtenFunction = () => topDoc().groups?.function ?? null;
  /** Save a written function with the figure (null: the function follows the circuit again), as one undo step. */
  function setWrittenFunction(list) {
    if (levels.length) { status("Go back to the top level to change the function.", true); followFunction(); return; }
    const groups = { ...doc.groups };
    if (list) groups.function = list; else delete groups.function;
    commit({ ...doc, groups }, list ? "" : "The function follows the circuit.", { preserveLevels: true });
  }
  /** A circuit made by a section replaces this one as one undo step; the slide and a written function stay. */
  function replaceCircuit(next, written) {
    const slide = doc.groups?.slide;
    const kept = { ...(slide ? { slide } : {}), ...(written ? { function: written } : {}) };
    if (Object.keys(kept).length) next.groups = { ...next.groups, ...kept };
    load(D.serialize(next, pack), true);
    fitOnFigure = opt.view !== "figure";   // the canvas has no size while its section is closed
  }
  /** Replace the circuit with the one built from the function. */
  function buildFromFunction(text, list, names, said = "Built the circuit from the function.") {
    exitToTop();
    const next = D.parse(text).doc;
    // The new ports keep the labels the signals were shown with.
    next.ports = next.ports.map((p) => (names?.[p.id]?.label ? { ...p, label: names[p.id].label } : p));
    next.id = doc.id;
    if (doc.title !== undefined) next.title = doc.title;
    if (doc.style) next.style = doc.style;
    replaceCircuit(next, list);
    status(said);
  }
  // ---- the Block Diagram section (BD2): its own model, kept apart from the circuit. It autosaves under `${prefix}block-diagram/`
  // and rides in the project ZIP as diagram.json. ----
  let blocksSection = null, blocksMounting = null, ifSection = null, ifMounting = null, fsmSection = null, fsmMounting = null;
  // SHELL1.11: Block and Interface are two views of one diagram document: an edit in either is loaded into the other.
  let relaying = false;
  const relay = (from, to) => from.on("change", () => {
    if (relaying || !to) return;
    relaying = true;
    try { const text = from.save("block-diagram"); if (text !== to.save("block-diagram")) to.load("block-diagram", text); } catch { /* the other view keeps its copy */ }
    finally { relaying = false; }
  });
  const syncDiagram = () => {   // the Interface view takes the Block Diagram's current document
    if (!blocksSection || !ifSection) return;
    relaying = true;
    try { const text = blocksSection.save("block-diagram"); if (text !== ifSection.save("block-diagram")) ifSection.load("block-diagram", text); } finally { relaying = false; }
  };
  async function mountBlocks() {
    blocksMounting ??= (async () => { blocksSection = await parts.blocks.mount($(".fe-blocksec"), { embedded: true, links: !options.embed, storage: `${prefix}block-diagram/` }); relay(blocksSection, { save: (f) => ifSection?.save(f), load: (f, t) => ifSection?.load(f, t) }); })();
    try { await blocksMounting; if (ifSection) syncDiagram(); }
    catch (e) { blocksMounting = null; status(`Could not open the Block Diagram section: ${e.message}`, true); }
  }
  async function mountInterface() {   // SHELL1.11: the same storage key as the Block Diagram, so a fresh page starts from one document
    ifMounting ??= (async () => { ifSection = await parts.interface.mount($(".fe-ifsec"), { embedded: true, links: !options.embed, storage: `${prefix}block-diagram/` }); relay(ifSection, { save: (f) => blocksSection?.save(f), load: (f, t) => blocksSection?.load(f, t) }); })();
    try { await ifMounting; syncDiagram(); }
    catch (e) { ifMounting = null; status(`Could not open the Interface section: ${e.message}`, true); }
  }
  // BUG28b: the FSM tab follows the circuit until it is edited by hand (as the Function section does). A circuit that is not a
  // state machine leaves the FSM as it is, silently.
  const fsmFollow = createFsmFollow({
    read: () => (parts.fsm?.fromCircuit ? parts.fsm.fromCircuit(D.serialize(designDoc(), pack)) : { error: "" }),
    load: (text) => { fsmLoading = true; try { return fsmSection.load("fsm", text); } finally { fsmLoading = false; } },
  });
  let fsmLoading = false, fsmWired = false, fsmPushTimer = null;
  // BUG35: a machine edit builds the circuit (parts.fsm.toCircuit) as one undo step; the Function, SystemVerilog, Simulator and
  // Timing sections then follow the circuit as they do for any edit. A machine that cannot be built leaves the circuit alone.
  function fsmNote(text) {
    const sec = $(".fe-fsmsec");
    let el = sec.querySelector(".fe-fsm-note");
    if (!el && !text) return;
    if (!el) { el = document.createElement("p"); el.className = "fe-fsm-note"; el.setAttribute("role", "status"); sec.prepend(el); }
    el.textContent = text; el.hidden = !text;
  }
  function pushFsm() {
    fsmFollow.markEdited();
    clearTimeout(fsmPushTimer);
    fsmPushTimer = setTimeout(() => {
      if (destroyed || !fsmSection || !parts.fsm?.toCircuit) return;
      const r = parts.fsm.toCircuit(fsmSection.save("fsm"), { id: topDoc().id, title: topDoc().title });
      if (r.error) { fsmNote(unbuiltNote(r.error)); return; }   // BUG35b: unbuildable (incomplete, JK/T/SR, async reset...): circuit left alone, the tab says why
      let next;
      try { next = D.parse(r.text).doc; } catch (e) { fsmNote(unbuiltNote(e.message)); return; }
      fsmNote("");
      exitToTop();
      next.id = doc.id;
      if (doc.title !== undefined) next.title = doc.title;
      if (doc.style) next.style = doc.style;
      replaceCircuit(next, null);
      fsmFollow.pushed();
    }, 250);
  }
  async function populateFsm() {
    if (!PARTS.fsm || fsmFollow.edited) return;
    await mountFsm();
    if (!fsmSection) return;
    if (!fsmWired) { fsmWired = true; fsmSection.on("change", () => { if (!fsmLoading) pushFsm(); }); }
    fsmFollow.update();
  }
  async function mountFsm() {
    fsmMounting ??= (async () => { fsmSection = await parts.fsm.mount($(".fe-fsmsec"), { embedded: true, links: !options.embed, storage: `${prefix}fsm-editor/` }); if (!destroyed) dock("fsm", [...$(".fe-fsmsec").querySelectorAll(".fe-pane")], true); })();   // BUG30: the FSM Editor rail panes go to the host rail, as the Block Diagram ones do
    try { await fsmMounting; }
    catch (e) { fsmMounting = null; status(`Could not open the FSM section: ${e.message}`, true); }
  }
  // ---- the Simulator section: the host's side of parts.sim (the one circuit, handed over after each edit) ----
  let simSection = null, simMounting = null, simScenarioUrl = options.openScenario ?? null;
  const simToTiming = debouncedTiming({ mountTiming: async () => { await mountTiming(); return timingTool; }, say: status });   // BUG28b: automatic, quiet, debounced
  async function mountSim() {
    simMounting ??= (async () => { simSection = await parts.sim.mount($(".fe-simsec"), { embedded: true, links: !options.embed, storage: `${prefix}simulator/`, dock: "host", sendToTiming: (text) => simToTiming.push(text) }); if (!destroyed) dock("sim", (simSection.panes?.() ?? []).map((p) => p.element), false); })();
    try {
      await simMounting; simSection.load("circuit", D.serialize(designDoc(), pack));
      // An opened example brings its scenario (?open=sim-examples/<id>): loaded once, after its circuit.
      if (simScenarioUrl) {
        const checked = openableUrl(simScenarioUrl, document.baseURI, location.origin);
        simScenarioUrl = null;
        if (!checked.error) { const r = await fetch(checked.url, { credentials: "omit", redirect: "error" }); if (r.ok) simSection.load("scenario", await r.text()); }
      }
    }
    catch (e) { simMounting = null; status(`Could not open the Simulator section: ${e.message}`, true); }
  }
  // ---- SHELL2.14: the module tabs (parts.modules): each tool mounts whole in its section; its panes go to the flyout ----
  const moduleState = new Map();   // key -> { element, tool, panes, ready }
  function dock(key, panes, borrow) {
    const docked = dockPanes($(".fe-left"), key, panes, { adopt: panesCtl.adopt, borrow });
    for (const p of docked) p.hidden = !shownNow.includes(key);
    if (shownNow.includes(key)) railShow();
    return docked;
  }
  async function mountModule(key) {
    const spec = modules.find((m) => m.key === key);
    if (!spec) return;
    let at = moduleState.get(key);
    if (!at) {
      moduleState.set(key, (at = { element: document.createElement("div"), tool: null, panes: [] }));
      at.element.className = "fe-mod";
      $(`.fe-modsec[data-mod="${key}"]`).append(at.element);
      at.ready = (async () => {
        await typesetAll(["x"], typeset);   // the editor's MathJax loads first; the modules then use it
        const made = await spec.mount(at.element, { embedded: true, links: !options.embed, storage: `${prefix}${spec.store}/` });
        if (destroyed) { made.destroy(); return; }
        at.tool = made;
        made.on?.("change", () => followModules(key));   // BUG35b: tabs that read this one's saved work follow it (spec.follows)
        at.panes = dock(key, typeof made.panes === "function" ? made.panes() : made.panes, true);
      })();
    }
    try { await at.ready; }
    catch (e) {
      at.element.remove(); moduleState.delete(key);
      status(`Could not open this tab: ${e.message}`, true);
      return;
    }
    // BUG26: a module that wants the Workbench's circuit (and timing) gets it each time its tab is shown
    await feedModule(key);
  }
  /** BUG35b: after a module's change, a moment later (its own save comes first), each mounted tab that follows it re-reads. */
  const followTimers = new Map();
  function followModules(from) {
    for (const m of modules) {
      if (!m.follows?.includes(from)) continue;
      clearTimeout(followTimers.get(m.key));
      followTimers.set(m.key, setTimeout(() => { if (!destroyed) try { moduleState.get(m.key)?.tool?.follow?.(); } catch (e) { status(`Could not update ${m.key}: ${e.message}`, true); } }, 1000));   // after the shared autosave (800 ms)
    }
  }
  /** BUG35b: the same feed, also after every circuit change while the module is mounted (followFunction), shown or not. */
  async function feedModule(key) {
    const spec = modules.find((m) => m.key === key), at = moduleState.get(key);
    if (!spec?.feed || !at?.tool) return;
    try { await spec.feed(at.tool, { name: designDoc().id, circuit: D.serialize(designDoc(), pack), timing: (() => { try { return localStorage.getItem(TIMING_SOURCE); } catch { return null; } })() }); }
    catch (e) { status(`Could not pass the circuit on: ${e.message}`, true); }
  }
  /** One Export and one Keys button: on a module tab they press the module's own. False elsewhere. */
  function moduleCommand(cmd) {
    if (!moduleKeys.includes(opt.view)) return false;
    const at = moduleState.get(opt.view);
    if (!forward(at?.element, cmd) && cmd === "exportWindow") status("This tab has nothing to export.");
    return true;
  }
  // ---- the SystemVerilog section: the host's side of parts.sv -------------------------------------------
  let svSection = null, svMounting = null;
  function fileOf(make) {
    try { return make(topDoc(), pack); } catch (e) { return { problems: [{ where: topDoc().id, message: e.message }] }; }
  }
  async function mountSv() {
    svMounting ??= (async () => {
      svSection = await parts.sv.mount($(".fe-svsec"), {
        module: () => fileOf(moduleFile), testbench: () => fileOf(testbenchFile),
        load: (circuit) => {
          const { doc: next } = D.parse(JSON.stringify(circuit));
          exitToTop();
          // A written function stays only if it is about the circuit that comes in; else the new one is followed.
          const written = writtenFunction(), stays = !!written && !!parts.func?.writtenFits(D.serialize(next, pack), written, N.displayNames(next, pack));
          replaceCircuit(next, stays ? written : null);
          status(`Imported ${next.id}. Undo (Ctrl+Z) brings the figure back.${written && !stays ? " The function follows the circuit." : ""}`);
        },
      });
    })();
    try { await svMounting; svSection.refresh(); }
    catch (e) { svMounting = null; status(`Could not open the SystemVerilog section: ${e.message}`, true); }
  }
  /** After any change, a moment later: the status bar's match line (for a written function) and the open section. */
  function followFunction() {
    if (!PARTS.func && !PARTS.sv && !PARTS.sim && !PARTS.fsm && !modules.some((m) => m.feed)) return;
    clearTimeout(funcTimer);
    funcTimer = setTimeout(() => {
      if (opt.workspacePanes.sv > 0) svSection?.refresh();
      if (opt.workspacePanes.sim > 0) simSection?.load("circuit", D.serialize(designDoc(), pack));
      const chip = $(".fe-sb-match"), written = PARTS.func ? writtenFunction() : null;
      if (chip) {
        chip.hidden = !written;
        if (written) { const m = parts.func.matchOf(D.serialize(designDoc(), pack), written, portNames()); chip.textContent = m.text; chip.dataset.state = m.state; }
      }
      if (opt.workspacePanes.function > 0) funcSection?.refresh();
      if (fsmSection || opt.workspacePanes.fsm > 0) populateFsm();
      for (const m of modules) if (m.feed && moduleState.get(m.key)?.tool) feedModule(m.key);   // BUG35b: a mounted Slide follows the circuit even when its tab is not shown
    }, 150);
  }
  async function mountFunction() {
    funcMounting ??= (async () => {
      await typesetAll(["x"], typeset);   // the editor's MathJax loads first; the logic modules then use it
      funcSection = await parts.func.mount($(".fe-function"), {
        circuit: () => D.serialize(designDoc(), pack), written: writtenFunction, names: portNames,
        write: setWrittenFunction, build: buildFromFunction, status,
      });
    })();
    try { await funcMounting; funcSection.refresh(); if (PARTS.timing) { await mountTiming(); setupTruthTable(); } }
    catch (e) { funcMounting = null; status(`Could not open the Function section: ${e.message}`, true); }
  }
  /**
   * The workspaces are sections of one stack (WB2.1: one per tab in the Workbench): the one in view takes the whole stack, the
   * others are put away with their state kept (setWorkspacePanes). The side panes follow: each pane lists the workspaces it
   * belongs to (data-views).
   */
  function setView(v) {
    v = parts.tabs?.tabKey(v) ?? v;   // BUG11: an old Truth table or K-map link or saved tab opens Function Lab
    if (!workspaceViews.includes(v)) v = "figure";
    opt.view = v; opt.slideView = false;   // BUG24b: no built-in slide view any more
    root.dataset.workspace = v;
    panesFor = null;
    if (parts.tabs) for (const g of root.querySelectorAll(".fe-toolbar [data-tb]")) g.hidden = !parts.tabs.toolbarShows(g.dataset.tb, v);   // WB2.4: the toolbar follows the tab
    setWorkspacePanes(Object.fromEntries(workspaceViews.map((key) => [key, key === v ? 100 : 0])));
    followPanes();
    saveOptions();
    if (v === "figure" || v === "slide") {
      if (timingTool) populateFromTiming({ auto: true, quiet: true });
      else refreshFramesWhenTimingReady = true;
    }
    if (v === "timing" && timingTool) {
      timingTool.setFrame(selectedFrame > 0 ? selectedFrame - 1 : -1);
      syncTimingSelection();
    }
    mountTiming(); syncSlide();
    if (v === "function") mountFunction();
    if (v === "sv") mountSv();
    if (v === "sim") mountSim();
    if (v === "blocks") mountBlocks();
    if (v === "interface") mountInterface();
    if (v === "fsm") populateFsm();
    mountModule(v);
    const holder = placeholders.find((p) => p.key === v);   // WB3.2: a plain panel: the tool's name and one sentence; no editor, no storage
    if (holder) { const el = $(`.fe-placeholder[data-placeholder="${v}"]`); if (el && !el.firstChild) el.innerHTML = `<h2>${esc(holder.name)}</h2><p>${esc(holder.text)}</p>`; }
    syncRailHistory();   // BUG38
    if (v === "figure" && fitOnFigure) { fitOnFigure = false; setTimeout(() => view.fit(lastDrawing?.box ?? null), 300); }   // after the section has opened
  }
  /** Open two sections at the given shares (WB2.1: never more, D1); the first is the one in view (its tab and side panes). */
  function setLayout(shares) {
    if (Object.keys(shares).some((v) => !workspaceViews.includes(v))) return;
    shares = Object.fromEntries(Object.entries(shares).slice(0, 2));
    setView(Object.keys(shares)[0]);
    setWorkspacePanes(Object.fromEntries(workspaceViews.map((key) => [key, shares[key] ?? 0])));
    saveOptions();
    if ("function" in shares) mountFunction();
    if ("sv" in shares) mountSv();
    if ("sim" in shares) mountSim();
    if ("blocks" in shares) mountBlocks();
    if ("interface" in shares) mountInterface();
    if ("fsm" in shares) populateFsm();
    for (const key of Object.keys(shares)) mountModule(key);
    setTimeout(() => {   // after the sections have taken their sizes
      window.dispatchEvent(new Event("resize"));
      timingTool?.render();
      view.fit(lastDrawing?.box ?? null);
    }, 350);
  }
  /** Step through the frames from the toolbar: the canvas shows that frame's levels, the timing diagram marks its step. */
  function goToFrame(n) {
    const frames = framesOf(doc);
    if (!frames.length || !Number.isFinite(n)) return;
    selectedFrame = Math.max(0, Math.min(frames.length - 1, Math.round(n)));
    const message = selectedFrame === 0 ? "Frame 0: initial levels." : `Frame ${selectedFrame} of ${frames.length - 1}: ${frames[selectedFrame].name}`;
    commit(applyFrame(doc, frames[selectedFrame]), message, { preserveLevels: true });
    timingTool?.setFrame(selectedFrame > 0 ? selectedFrame - 1 : -1);
    renderFrames();
  }
  $(".fe-stepinput")?.addEventListener("change", (e) => goToFrame(Number(e.target.value)));
  $("[data-nl-cycle]")?.addEventListener("change", (e) => goToFrame(Number(e.target.value)));
  $(".fe-stepinput")?.addEventListener("keydown", (e) => { if (e.key === "Enter") goToFrame(Number(e.target.value)); e.stopPropagation(); });
  function stepFrame(by) {
    const frames = framesOf(doc);
    if (!frames.length) return;
    goToFrame((selectedFrame < 0 ? (by > 0 ? -1 : frames.length) : selectedFrame) + by);
  }

  // ---- level colours (F17) ----------------------------------------------------------------------------
  const lcRows = [...root.querySelectorAll(".fe-lc-row")], lcWarn = $(".fe-lc-warnings");
  /** The colour a level has on a canvas now: the figure's choice, or the theme's default for that canvas. */
  function levelNow(level, dark) {
    const l = LEVELS.find((x) => x.value === level), chosen = doc.style?.levels?.[level]?.[dark ? "dark" : "light"];
    return chosen ?? (dark ? darkRoles()[l.role] : null) ?? loaded.baseTheme.roles[l.role] ?? "#000000";
  }
  function syncLevels() {
    for (const row of lcRows) {
      const level = row.dataset.level, mine = doc.style?.levels?.[level] ?? {};
      for (const inp of row.querySelectorAll("input")) {
        if (document.activeElement !== inp) inp.value = levelNow(level, inp.dataset.mode === "dark").toLowerCase();
        inp.classList.toggle("is-custom", !!mine[inp.dataset.mode]);
      }
      row.querySelector("button").disabled = !Object.keys(mine).length;
    }
    $('[data-cmd="levelsreset"]').disabled = !Object.keys(doc.style?.levels ?? {}).length;
    const msgs = [];
    for (const dark of [false, true]) {
      const bg = dark ? (darkRoles().background ?? loaded.baseTheme.roles.background) : loaded.baseTheme.roles.background;
      const colours = Object.fromEntries(LEVELS.map((l) => [l.value, levelNow(l.value, dark)]));
      for (const w of levelWarnings(colours, bg)) msgs.push(`${dark ? "Dark" : "Light"} canvas: ${w}`);
    }
    lcWarn.innerHTML = msgs.map((m) => `<li>${esc(m)}</li>`).join("");
  }
  for (const row of lcRows) {
    row.addEventListener("change", (e) => {
      const inp = e.target.closest("input"); if (!inp) return;
      commit(D.setStyleLevels(doc, withLevelColour(doc.style?.levels, row.dataset.level, inp.dataset.mode, inp.value)), `Level ${row.dataset.level}: ${inp.dataset.mode} colour set.`);
    });
    row.querySelector("button").addEventListener("click", () => commit(D.setStyleLevels(doc, Object.fromEntries(Object.entries(doc.style?.levels ?? {}).filter(([k]) => k !== row.dataset.level))), `Level ${row.dataset.level} is back on the theme default.`));
  }

  // ---- the slide (F19) ----
  const slideEls = { show: $('[name="fe-slide-show"]'), format: $('[name="fe-slide-format"]'), header: $('[name="fe-slide-header"]'), footer: $('[name="fe-slide-footer"]'), layout: $('[name="fe-slide-layout"]') };
  const regionsEl = $(".fe-slide-regions"), slideView = $(".fe-slideview"), slideBar = $(".fe-slidebar");
  if (slideView) {
    const slideOutputLabel = () => `${doc.id}-slide${selectedFrame > 0 ? `-frame-${selectedFrame}` : ""}`;
    mountFigureExports(slideView, slideOutputLabel, () => slideNow({ frame: selectedFrame > 0 ? selectedFrame : null }));
  }
  opt.slideView = false;   // BUG24b: an old saved "show the slide" is dropped
  let slideDraft = null;      // the slide while a region is being dragged (committed on release)
  let regionsKey = "";
  function currentSlide() { return slideDraft ?? slideOf(doc) ?? defaultSlide(); }
  function setSlide(next, msg) { commit(withSlide(doc, next), msg); }
  function addRegion(kind) {
    const s = currentSlide(), a = contentArea(s);
    let n = s.regions.length + 1; while (s.regions.some((r) => r.id === `r${n}`)) n++;
    setSlide({ ...s, layout: "custom", regions: [...s.regions, { id: `r${n}`, kind, label: KINDS[kind], x: a.x, y: a.y, w: Math.min(16, a.w), h: Math.min(10, a.h) }] }, `Added a ${KINDS[kind].toLowerCase()} region. Drag it into place in the slide view.`);
  }
  function syncSlide() {
    if (!PARTS.slide) return;
    const s = currentSlide(), frames = framesOf(doc);
    slideEls.show.checked = opt.slideView;
    slideEls.layout.options = layoutOptions(s.layout);
    slideEls.format.value = s.format; slideEls.layout.value = s.layout;
    const sp = splitsOf(s);   // a divider is editable only when the layout uses it
    for (const k of Object.keys(SPLITS)) {
      const row = $(`[data-split="${k}"]`), inp = row.querySelector("input");
      row.hidden = !(k in sp);
      if (document.activeElement !== inp) inp.value = k in sp ? String(Math.round(sp[k])) : "";
    }
    // W3: the panes and arrangement of a combination layout, and which outputs the table and the K-maps show
    const mix = mixOf(s.layout), kinds = mix?.kinds ?? [];
    for (const box of root.querySelectorAll("[data-mix-kind]")) box.checked = kinds.includes(box.dataset.mixKind);
    const arrSel = $('[name="fe-slide-arrangement"]');
    arrSel.options = mixArrangements(kinds).map(([k, v]) => [k, v]); arrSel.value = mix?.arrangement ?? (mixArrangements(kinds)[0]?.[0] ?? "");
    arrSel.disabled = kinds.length < 2;
    const outs = portsOf(designDoc()).outputs;
    for (const fs of root.querySelectorAll("[data-outputs]")) {
      const key = fs.dataset.outputs === "table" ? "tableOutputs" : "kmapOutputs", on = s[key] ?? outs;
      fs.hidden = !s.regions.some((r) => r.kind === (fs.dataset.outputs === "table" ? "truth" : "kmap"));
      const want = outs.map((o) => `${o}:${on.includes(o)}`).join();
      if (fs.dataset.shown !== want) {
        fs.dataset.shown = want;
        fs.querySelector("div").innerHTML = outs.map((o) => `<label class="form-check"><input class="form-check-input" type="checkbox" data-output="${esc(o)}"${on.includes(o) ? " checked" : ""}> <span class="form-check-label" data-node-name="${esc(o)}">${esc(o)}</span></label>`).join("");
        const pairs = [...fs.querySelectorAll("[data-node-name]")].map((el) => [el, shownTex(el.dataset.nodeName)]);
        typesetAll(pairs.map(([, t]) => t), typeset).then(() => { for (const [el, t] of pairs) { const g = typeset.get(t); if (g?.ok && el.isConnected) el.innerHTML = `<svg role="img" aria-label="${esc(el.dataset.nodeName)}" viewBox="${g.left * 1000} ${-g.height * 1000} ${g.width * 1000} ${(g.height + g.depth) * 1000}" width="${g.width}em" height="${g.height + g.depth}em" style="vertical-align:-${g.depth}em"><g color="currentColor">${statusNodesMarkup(g.nodes)}</g></svg>`; } });
      }
    }
    if (document.activeElement !== slideEls.header) slideEls.header.value = String(s.headerCm);
    if (document.activeElement !== slideEls.footer) slideEls.footer.value = String(s.footerCm);
    const key = JSON.stringify([s.regions.map((r) => [r.id, r.kind, r.label, r.frame]), frames.length]);
    if (key !== regionsKey && !regionsEl.contains(document.activeElement)) {
      regionsKey = key;
      regionsEl.innerHTML = s.regions.map((r) => `<li class="fe-region" data-r="${esc(r.id)}">
        <input class="form-control form-control-sm" data-f="label" value="${esc(r.label)}" aria-label="Label of region ${esc(r.id)}">
        ${uiSelectHtml({ label: "Kind", options: Object.entries(KINDS), value: r.kind, attrs: { "data-f": "kind" } })}
        ${r.kind === "schematic" ? uiSelectHtml({ label: "Levels shown", options: [["", "Levels: as on the canvas"], ...frames.map((f, i) => [String(i), `Levels: ${numbered(i, frames.length)} ${f.name}`])], value: r.frame === undefined || r.frame === null ? "" : String(r.frame), attrs: { "data-f": "frame" } }) : ""}
        <span class="fe-theme-buttons">${r.kind === "text" ? "" : `<button type="button" class="${BUTTON}" data-part="svg">SVG</button><button type="button" class="${BUTTON}" data-part="png">PNG</button>`}<button type="button" class="${BUTTON}" data-part="del" aria-label="Delete region ${esc(r.id)}">Delete</button></span>
      </li>`).join("") || `<li class="fe-hint">No regions: pick a layout or add one.</li>`;
      hydrateSelects(regionsEl, document);
    }
    if (opt.slideView) renderSlideView();
  }
  /** The slide view: the slide as it will export (with the header, footer and text boxes shown), and each region's outline and resize handle. */
  function renderSlideView() {
    if (!PARTS.slide) return;
    const s = currentSlide(), { w, h } = slideSize(s.format), roles = pack.theme.roles;
    let body;
    try {
      const logic = s.regions.some((r) => r.kind === "truth" || r.kind === "kmap") ? logicFigures({ pk: pack, tableOutputs: s.tableOutputs, kmapOutputs: s.kmapOutputs }) : null;
      if (logic?.tex.some((t) => !typeset.has(t))) typesetAll(logic.tex, typeset).then(() => { if (opt.slideView) renderSlideView(); });
      const text = slideSvg(doc, pack, s, { ...drawOpts(), preview: true, timing: timingFor(pack), logic });
      body = text.slice(text.indexOf(">", text.indexOf("<svg")) + 1, text.lastIndexOf("</svg>")).replace(/<title>[\s\S]*?<\/title>/, "");
    } catch { body = ""; queueTypeset(); }
    const lw = 0.08, k = 0.9;
    const outlines = s.regions.map((r) => `<g data-region="${esc(r.id)}" style="cursor:move">
      <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${roles.accent}" fill-opacity="0.001" stroke="${roles.accent}" stroke-width="${lw}" stroke-dasharray="0.4 0.25"/>
      <text x="${r.x + 0.3}" y="${r.y + 0.3 + k}" font-size="${k}" font-family="var(--bs-font-monospace)" fill="${roles.accent}">${esc(r.label)}</text>
      <rect data-handle="1" x="${r.x + r.w - 1}" y="${r.y + r.h - 1}" width="1" height="1" fill="${roles.accent}" style="cursor:nwse-resize"/>
    </g>`).join("");
    slideBar.innerHTML = `<span class="label-mono">Layout</span>${Object.entries(SLIDE_LAYOUTS).filter(([k, v]) => !v.mix || k === s.layout).map(([k, v]) => `<button type="button" class="fe-layout" data-layout="${k}" aria-pressed="${s.layout === k}" data-tip="${esc(v.name)}">${layoutThumb(k, s, roles)}<span>${esc(v.name)}</span></button>`).join("")}`;
    slideView.setAttribute("viewBox", `-1 -1 ${w + 2} ${h + 2}`);
    slideView.innerHTML = `<rect x="0" y="0" width="${w}" height="${h}" fill="none" stroke="${roles.accent}" stroke-width="${lw * 1.5}"/>${body}${outlines}`;
  }
  slideView?.addEventListener("pointerdown", (e) => {
    const g = e.target.closest("[data-region]");
    if (!g) return;
    const id = g.dataset.region, resize = !!e.target.closest("[data-handle]"), base = currentSlide();
    const at = (ev) => { const p = slideView.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(slideView.getScreenCTM().inverse()); };
    const p0 = at(e);
    slideView.setPointerCapture(e.pointerId);
    const move = (ev) => {
      const p = at(ev), dx = Math.round(p.x - p0.x), dy = Math.round(p.y - p0.y);
      slideDraft = nudgeRegion(base, id, resize ? { dw: dx, dh: dy } : { dx, dy });
      renderSlideView();
    };
    const up = () => {
      slideView.removeEventListener("pointermove", move);
      const next = slideDraft; slideDraft = null;
      if (next && JSON.stringify(next) !== JSON.stringify(base)) setSlide(next, resize ? "Region resized." : "Region moved.");
      else syncSlide();
    };
    slideView.addEventListener("pointermove", move);
    slideView.addEventListener("pointerup", up, { once: true });
  });
  slideBar?.addEventListener("click", (e) => { const b = e.target.closest("[data-layout]"); if (b) setSlide(withLayout(currentSlide(), b.dataset.layout, { reset: true }), `Layout: ${SLIDE_LAYOUTS[b.dataset.layout].name}.`); });
  for (const k of Object.keys(SPLITS)) $(`[name="fe-split-${k}"]`).addEventListener("change", (e) => {
    const s = currentSlide();
    if (!(s.layout in SLIDE_LAYOUTS)) return status("Pick a layout first: dividers belong to a layout.");
    setSlide(withSplit(s, k, Number(e.target.value)), `${SPLITS[k].name} set.`);
  });
  slideEls.show.addEventListener("change", () => { opt.slideView = slideEls.show.checked; saveOptions(); syncSlide(); });
  slideEls.format.addEventListener("change", () => setSlide(withLayout({ ...currentSlide(), format: slideEls.format.value }, currentSlide().layout === "custom" ? "over" : currentSlide().layout), "Slide size changed; the layout was fitted again."));
  for (const k of ["header", "footer"]) slideEls[k].addEventListener("change", () => {
    const s = { ...currentSlide(), [`${k}Cm`]: Number(slideEls[k].value) || 0 };
    setSlide(s.layout === "custom" ? s : withLayout(s, s.layout), `${k === "header" ? "Header" : "Footer"} height changed.`);
  });
  slideEls.layout.addEventListener("change", () => setSlide(withLayout(currentSlide(), slideEls.layout.value, { reset: true }), `Layout: ${SLIDE_LAYOUTS[slideEls.layout.value].name}.`));
  // W3: panes and arrangement pick one of the combination layouts; the output lists say what the table and K-maps show
  const mixChanged = () => {
    const kinds = [...root.querySelectorAll("[data-mix-kind]:checked")].map((b) => b.dataset.mixKind);
    if (!kinds.length) return syncSlide();
    const want = $('[name="fe-slide-arrangement"]').value, arr = mixArrangements(kinds).some(([k]) => k === want) ? want : "side";
    const id = mixId(kinds, arr);
    setSlide(withLayout(currentSlide(), id, { reset: true }), `Layout: ${SLIDE_LAYOUTS[id].name}.`);
  };
  for (const box of root.querySelectorAll("[data-mix-kind]")) box.addEventListener("change", mixChanged);
  $('[name="fe-slide-arrangement"]').addEventListener("change", mixChanged);
  for (const fs of root.querySelectorAll("[data-outputs]")) fs.addEventListener("change", () => {
    const key = fs.dataset.outputs === "table" ? "tableOutputs" : "kmapOutputs";
    const chosen = [...fs.querySelectorAll("[data-output]:checked")].map((b) => b.dataset.output);
    setSlide({ ...currentSlide(), [key]: chosen }, fs.dataset.outputs === "table" ? "Table columns set." : "K-maps set.");
  });
  regionsEl.addEventListener("change", (e) => {
    const li = e.target.closest("[data-r]"), f = e.target.dataset.f;
    if (!li || !f) return;
    const s = currentSlide(), v = e.target.value;
    const regions = s.regions.map((r) => {
      if (r.id !== li.dataset.r) return r;
      const n = { ...r };
      if (f === "label") n.label = v.trim() || KINDS[r.kind];
      if (f === "kind") { n.kind = v; delete n.frame; }
      if (f === "frame") { if (v === "") delete n.frame; else n.frame = Number(v); }
      return n;
    });
    setSlide({ ...s, layout: f === "label" || f === "frame" ? s.layout : "custom", regions }, "Region changed.");
  });
  regionsEl.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-part]"), li = e.target.closest("[data-r]");
    if (!b || !li) return;
    const id = li.dataset.r, s = currentSlide();
    if (b.dataset.part === "del") { setSlide({ ...s, layout: "custom", regions: s.regions.filter((r) => r.id !== id) }, "Region deleted."); return; }
    try {
      const text = await slideNow({ only: id, includeBackdrop: askBackdrop() }), name = `${doc.id}_slide_${id}`;
      if (b.dataset.part === "svg") download(text, `${name}.svg`, "image/svg+xml"); else download(await pngOf(text), `${name}.png`, "image/png");
      status(`Exported ${name}.${b.dataset.part} at the region's size.`);
    } catch (err) { status(err.message, true); }
  });
  syncSlide();
  scaleInput.value = String(Math.round(opt.scale * 100));
  scaleInput.addEventListener("change", () => {
    const v = +scaleInput.value;
    if (v >= 10 && v <= 1000) { opt.scale = v / 100; saveOptions(); }
    scaleInput.value = String(Math.round(opt.scale * 100));
    updateUI();
  });
  ptInput.value = String(opt.labelPt ?? packLabelPt(pack));
  ptInput.addEventListener("change", () => {
    const v = +ptInput.value;
    opt.labelPt = v >= 4 && v <= 48 && v !== packLabelPt(pack) ? v : null;
    saveOptions();
    ptInput.value = String(opt.labelPt ?? packLabelPt(pack));
    tagPtInput.value = String(opt.levelTagPt);
    render();
  });
  tagPtInput.value = String(opt.levelTagPt);
  tagPtInput.addEventListener("change", () => {
    const v = +tagPtInput.value;
    opt.levelTagPt = v >= 4 && v <= 48 ? v : 8;
    saveOptions();
    tagPtInput.value = String(opt.levelTagPt);
    render();
  });
  tagColourInput.checked = opt.levelTagColour;
  tagColourInput.addEventListener("change", () => { opt.levelTagColour = tagColourInput.checked; saveOptions(); render(); });
  canvasInput.value = opt.canvas;
  canvasInput.addEventListener("change", () => { opt.canvas = canvasInput.value; saveOptions(); applyCanvas(); render(); status(`Canvas: ${canvasInput.options.find(([v]) => v === canvasInput.value)?.[1]}.`); });
  exportDarkInput.checked = opt.exportDark;
  exportDarkInput.addEventListener("change", () => { opt.exportDark = exportDarkInput.checked; saveOptions(); status(opt.exportDark ? "SVG and PNG exports will use the dark theme." : "SVG and PNG exports will use the default light theme."); });
  for (const [n, k] of [["fe-tmarker", "timingMarker"], ["fe-tcolour", "timingColour"]]) {
    const box = $(`[name="${n}"]`); box.checked = !!opt[k];
    box.addEventListener("change", () => { opt[k] = box.checked; saveOptions(); render(); });
  }
  tagsInput.checked = !!opt.levelTags;
  tagsInput.addEventListener("change", () => { opt.levelTags = tagsInput.checked; saveOptions(); render(); queueTypeset(); });
  netNamesInput.checked = opt.netNames;
  netNamesInput.addEventListener("change", () => { opt.netNames = netNamesInput.checked; saveOptions(); render(); });
  // ---- backdrop to trace over -------------------------------------------------------------
  const bdOpacity = $('[name="fe-bd-opacity"]'), bdScale = $('[name="fe-bd-scale"]'), bdX = $('[name="fe-bd-x"]'), bdY = $('[name="fe-bd-y"]');
  const backdropInput = $(".fe-backdrop-file");
  function askBackdrop() {
    return !!doc.groups?.backdrop && window.confirm("Include the backdrop in this export?");
  }
  function applyBackdrop() {
    const backdrop = doc.groups?.backdrop;
    if (!backdrop) { view.setBackdrop(null); $(".fe-backdrop-controls").hidden = true; return; }
    const w = backdrop.width * backdrop.scale, h = backdrop.height * backdrop.scale;
    view.setBackdrop({ href: backdrop.href, x: backdrop.cx - w / 2, y: backdrop.cy - h / 2, width: w, height: h, opacity: backdrop.opacity });
    $(".fe-backdrop-controls").hidden = false;
    bdOpacity.value = String(Math.round(backdrop.opacity * 100)); bdScale.value = String(Math.round(backdrop.scale * 100));
    bdX.value = String(Math.round(backdrop.cx * 2)); bdY.value = String(Math.round(-backdrop.cy * 2));
  }
  function importBackdrop(text, name) {
    const r = sanitizeSvg(text);
    setBackdrop({ href: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(r.svg)}`, width: r.width, height: r.height, cx: view.cam.cx, cy: view.cam.cy, scale: 1, opacity: 0.5 }, `Loaded ${name} as a backdrop.`);
    $(".fe-backdrop-pane").open = true;
  }
  function setBackdrop(value, message) {
    const groups = { ...(doc.groups ?? {}) };
    if (value) groups.backdrop = checkedBackdrop(value); else delete groups.backdrop;
    commit({ ...D.clone(doc), groups }, message, { preserveLevels: true });
  }
  commands.backdropopen = () => backdropInput.click();
  commands.backdropremove = () => setBackdrop(null, "Backdrop removed.");
  bdOpacity.addEventListener("change", () => { if (doc.groups?.backdrop && bdOpacity.value !== "") setBackdrop({ ...doc.groups.backdrop, opacity: Math.min(1, Math.max(0, +bdOpacity.value / 100)) }, "Backdrop opacity changed."); });
  bdScale.addEventListener("change", () => { if (doc.groups?.backdrop && +bdScale.value >= 5) setBackdrop({ ...doc.groups.backdrop, scale: Math.min(20, +bdScale.value / 100) }, "Backdrop scale changed."); else applyBackdrop(); });
  for (const input of [bdX, bdY]) input.addEventListener("change", () => { if (doc.groups?.backdrop) setBackdrop({ ...doc.groups.backdrop, cx: (+bdX.value || 0) / 2, cy: -(+bdY.value || 0) / 2 }, "Backdrop position changed."); });
  backdropInput.addEventListener("change", async () => {
    const f = backdropInput.files[0]; backdropInput.value = "";
    if (!f) return;
    try {
      if (f.size > MAX_SVG_BYTES) throw new Error("image exceeds the 5 MB limit");
      if (/\.svg$/i.test(f.name) || f.type === "image/svg+xml") importBackdrop(await f.text(), f.name);
      else if (/\.png$/i.test(f.name) || f.type === "image/png") {
        const href = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error("could not read the PNG"));
          reader.readAsDataURL(new Blob([f], { type: "image/png" }));
        });
        const img = new Image(); img.src = href; await img.decode();
        if (img.naturalWidth > 16000 || img.naturalHeight > 16000) throw new Error("PNG dimensions exceed 16000 pixels");
        setBackdrop({ href, width: img.naturalWidth * 2.54 / 96 / 0.5, height: img.naturalHeight * 2.54 / 96 / 0.5, cx: view.cam.cx, cy: view.cam.cy, scale: 1, opacity: 0.5 }, `Loaded ${f.name} as a backdrop.`);
      } else throw new Error("choose an SVG or PNG image");
    } catch (error) { status(`Could not load backdrop: ${error.message}`, true); }
  });

  fileInput.addEventListener("change", () => {
    const f = fileInput.files[0];
    fileInput.value = "";
    if (f) { startUi?.close(); openFile(f); }
  });
  async function openFile(f) {
    const isSvg = /\.svg$/i.test(f.name) || f.type === "image/svg+xml";
    const limit = isSvg ? MAX_SVG_BYTES * 6 : MAX_SVG_BYTES * 5;
    if (f.size > limit) { status(`Could not open ${f.name}: it is ${(f.size / 1e6).toFixed(1)} MB, over the ${limit / 1e6} MB limit. The figure on the canvas is unchanged.`, true); return; }
    try {
      const text = await f.text();
      if (isSvg || /^\s*<(\?xml|svg)/.test(text)) {
        const circuit = circuitFromSvg(text);
        if (circuit) { load(circuit); status(`Opened ${doc.id} from the circuit inside ${f.name}.`); }
        else importBackdrop(text, f.name);
      } else load(text);
    } catch (e) { status(`Could not open ${f.name}: ${e.message}. The figure on the canvas is unchanged.`, true); }
  }
  // ---- PX1.3: Open project (the Workbench). Review in a window, then stage the chosen parts; storage is all-or-nothing (projectimport.js).
  const projectImport = PARTS.zip ? (() => {
    const keysFor = (id) => projectKeys({ prefix, tprefix, id });
    const liveDoc = () => { const d = topDoc(); return d.elements.length || d.wires.length ? D.serialize(d, pack) : null; };
    const currentParts = () => {
      const k = keysFor(designDoc().id);
      const get = (key) => { try { return store.get(key); } catch { return null; } };
      return { circuit: liveDoc(), timing: timingTool?.source ?? get(k.timing), truth: get(k.truth), simulator: get(k.simulator), settings: get(k.settings), history: get(k.history), diagram: (blocksSection ?? ifSection)?.save("block-diagram") ?? get(k.diagram), fsm: fsmSection?.save("fsm") ?? get(k.fsm), requirements: get(k.requirements), docgen: get(k.docgen) };
    };
    const checkCircuit = (text) => {
      const c = circuitChecker(D, pack)(text);
      const { doc: parsed } = D.parse(text);
      const next = ensureFrameZero(resolveLogic(convertHandLevels(parsed, pack), pack));
      try { drawing(next, pack, { typeset }); } catch (e) { throw new Error(`the figure could not be drawn (${e.message})`); }
      return c;
    };
    const SIMPLE = { grid: (v) => v === 1 || v === 2, canvas: (v) => ["auto", "light", "dark"].includes(v), exportDark: (v) => typeof v === "boolean", netNames: (v) => typeof v === "boolean", levelTags: (v) => typeof v === "boolean", levelTagColour: (v) => typeof v === "boolean", timingMarker: (v) => typeof v === "boolean", timingColour: (v) => typeof v === "boolean" };
    return createProjectImport({
      root, buttonClass: BUTTON, status,
      pick: () => projectInput.click(),
      review: (bytes) => reviewProject(bytes, { checkCircuit, current: currentParts(), fsmCodec: parts.fsm?.codec }),
      apply: (review, take) => applyProjectIn({ review, take, store, project: parts.project ? { ...parts.project, keysFor: (pre, id) => projectKeys({ prefix: pre, tprefix, id }) } : { domain: undefined, domainFor: () => undefined, prefixFor: () => prefix, keysFor: (pre, id) => keysFor(id) }, now: new Date().toISOString(), currentId: designDoc().id, liveCircuit: liveDoc(), fsmCodec: parts.fsm?.codec }),
      done(result, review) {
        if (result.switched) { status(`Opened project ${review.name ?? ""}: ${result.written.join(", ")}. Switched to ${result.domain}.`); parts.project.switchTo(result.domain); return; }   // WB3.8: the data is already in that domain's storage; its page reads it on mount
        const text = (part) => review.parts.find((p) => p.part === part)?.text;
        const taken = new Set(result.written);
        parts.onProject?.(Object.fromEntries([...taken].map((k) => [k, true])));   // BUG13: the host opens the Circuits or Systems workbench the project belongs to
        try {
          if (taken.has("circuit")) load(text("circuit"), false);   // clean Undo history: the opened project is the starting point
          if (taken.has("timing")) setTimingSource(text("timing"));
          if (taken.has("truth")) truthTableProjectChanged();
          if (taken.has("simulator") && simSection) simSection.load("scenario", text("simulator"));
          if (taken.has("diagram") && (blocksSection || ifSection)) { (blocksSection ?? ifSection).load("block-diagram", text("diagram")); syncDiagram(); }   // the other view follows through the relay
          if (taken.has("fsm") && fsmSection) fsmSection.load("fsm", text("fsm"));   // SHELL1.11: not mounted yet: it reads the stored copy when it opens   // BD2: not mounted yet: it reads the stored copy when it opens
          for (const [part, key] of [["requirements", "requirements"], ["docgen", "document"]]) {   // BUG18d: a mounted tab shows the opened copy now; an unmounted one reads the stored copy when it opens
            const tool = taken.has(part) ? moduleState.get(key)?.tool : null;
            if (tool) tool.load(JSON.stringify(JSON.parse(text(part)).doc));
          }
          if (taken.has("settings")) {
            const s = JSON.parse(text("settings"));
            for (const [k, ok] of Object.entries(SIMPLE)) if (k in s && ok(s[k])) opt[k] = s[k];
            if (typeof s.view === "string") setView(s.view);
            saveOptions();
          }
        } catch (e) { status(`Opened the project, but ${e.message}.`, true); return; }
        status(`Opened project ${review.name ?? ""}: ${result.written.join(", ")}.${result.savedPrevious ? " The earlier circuit is in Restore." : ""}`);
        // NB2 (Blake, 2026-12-09): opening a project asks for its name, prefilled with the saved one; Cancel keeps the saved name.
        const asked = resolveName(window.prompt("Project name", review.name ?? figureName(doc.title)));
        if (asked && asked.name !== figureName(doc.title)) {
          const next = D.clone(doc); next.title = asked.name; if (!levels.length) next.id = asked.stem;
          commit(next, `Name is now ${asked.name}. Files are named ${asked.stem}_….`);
        }
      },
    });
  })() : null;
  projectInput.addEventListener("change", () => {
    const f = projectInput.files[0];
    projectInput.value = "";
    if (f && projectImport) { startUi?.close(); projectImport.open(f); }
  });

  themeInput.addEventListener("change", async () => {
    const f = themeInput.files[0];
    themeInput.value = "";
    if (!f) return;
    try { applyTheme(await f.text(), true); render(); status(`Loaded the private theme ${f.name}. It stays in this browser only.`); } catch (e) { status(`Could not use ${f.name} as a theme: ${e.message}`); }
  });
  // NB2: the title in the toolbar is the project name; typing one sets the title and generates the lowercase_underscore id that every
  // export and the project ZIP are named after. Inside a module the id is the module's name and stays as it is.
  const nameTitle = $(".fe-name-title");
  nameEdit = nameTitle ? editableName(nameTitle, {
    get: () => figureName(doc.title),
    set: (name, stem) => {
      const next = D.clone(doc);
      next.title = name;
      if (!levels.length) next.id = stem;
      commit(next, levels.length ? `Name is now ${name}.` : `Name is now ${name}. Files are named ${stem}_….`);
    },
  }) : null;
  function setCalculationMode(checked) {
    const mode = checked ? "calculated" : "manual";
    commit(setLogicMode(doc, pack, mode), mode === "manual"
      ? "Calculated levels cleared. Set logic levels manually."
      : "Calculated logic levels are on.");
  }
  logicCalculationInput.addEventListener("change", () => setCalculationMode(logicCalculationInput.checked));

  /** The resize handle of the one selected block under the pointer, if any: {id, el}. */
  function blockHandleAt(p) {
    if (total(selection) !== 1 || selection.elements.length !== 1) return null;
    const el = doc.elements.find((x) => x.id === selection.elements[0]);
    if (el?.type !== BLOCK) return null;
    let best = null;
    for (const h of handlesOf(el.params)) {
      const at = D.placeAt(el, h.at), d = Math.hypot(at[0] - p[0], at[1] - p[1]);
      if (d <= 0.9 && (!best || d < best.d)) best = { id: h.id, el, d };
    }
    return best;
  }

  function wireHandleAt(p) {
    if (total(selection) !== 1 || selection.wires.length !== 1) return null;
    const wire = doc.wires.find((item) => item.id === selection.wires[0]);
    if (!wire) return null;
    for (const side of ["from", "to"]) {
      const end = D.endpoint(doc, pack, wire[side]);
      if (end && Math.hypot(end.at[0] - p[0], end.at[1] - p[1]) <= 0.9) return { id: wire.id, side };
    }
    return null;
  }

  const LIST = { element: "elements", wire: "wires", port: "ports", label: "labels" };
  const keyOf = (h) => (h.kind === "label" ? h.index : h.kind === "wire" || h.kind === "port" || h.kind === "element" ? h.id : null);

  svg.addEventListener("pointerdown", (e) => {
    svg.focus({ preventScroll: true });
    const p = view.toGrid(e);
    pointer = p;
    if (e.button === 1 || (e.button === 0 && spaceHeld)) {
      drag = { kind: "pan", x: e.clientX, y: e.clientY };
      gest.begin("pan", null, drag);
      svg.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    if (e.button !== 0) return;
    if (tool === "place" && placing) {
      const r = D.addElement(doc, pack, placing.type, snapPart(p), placing.rotation, placing.params);
      commit(touch(r.doc, { elements: [r.id] }), `Placed ${r.id}.`);
      selection = { ...none(), elements: [r.id] };
      if (!e.shiftKey) setTool("select"); else render();
      return;
    }
    if (tool === "wire") { wireClick(p, e); return; }
    if (tool === "port") { portClick(p); return; }
    if (tool === "label") { labelClick(p); return; }
    if (tool === "solder") { solderClick(p); return; }
    const wireHandle = wireHandleAt(p);
    if (wireHandle) {
      drag = { kind: "wire-end", ...wireHandle, start: p, base: doc, moved: false };
      gest.begin("wire-end", doc, drag);
      svg.setPointerCapture(e.pointerId);
      status("Drag the wire end to a pin, port, wire or grid point.");
      return;
    }
    const handle = blockHandleAt(p);
    if (handle) {
      drag = { kind: "resize", id: handle.el.id, handle: handle.id, start: p, base: doc, el: handle.el };
      gest.begin("resize", doc, drag);
      svg.setPointerCapture(e.pointerId);
      status("Drag to resize the block in whole modules. One drag is one undo step.");
      return;
    }
    const hits = targets(p);
    const junction = hits.find((h) => h.kind === "junction" && junctionIsFourWay(h.id));
    if (junction) {
      selection = none();
      selectedJunction = junction.id;
      hoverWire = null;
      drag = null;
      const pane = root.querySelector('.fe-left > details[data-views="figure"]');
      if (pane) pane.open = true;
      render();
      return;
    }
    selectedJunction = null;
    let target = hits.find((h) => ["port", "wire", "label", "element"].includes(h.kind));
    if (!target) { const pin = hits.find((h) => h.kind === "pin"); if (pin) target = { kind: "element", id: pin.ref.split(".")[0] }; }
    if (target) {
      const list = LIST[target.kind], k = keyOf(target);
      if (e.shiftKey) selection = SEL.toggle(selection, list, k);
      else if (!SEL.has(selection, list, k)) selection = SEL.only(list, k);
      const c = target.kind === "wire" && !e.shiftKey && total(selection) === 1 ? D.allCorners(doc, pack).get(k) : null;
      if (c && c.every((q, i) => i === 0 || q[0] === c[i - 1][0] || q[1] === c[i - 1][1])) {   // a lone orthogonal wire (WIRE1: generated straight runs too): drag slides the run sideways
        const index = nearestOnPolyline(p, c).segment;
        drag = { kind: "segment", id: k, index, horizontal: c[index][1] === c[index + 1][1], start: p, base: doc, d: 0 };
        gest.begin("segment", doc, drag);
        const names = internalNodesForWires(selection.wires);
        if (names.length) statusWithNodes(names, `selected. Drag sideways to move this run; Delete removes it.`);
        else status("Unconnected node selected. Drag sideways to move this run; Delete removes it.");
      } else {
        drag = { kind: "move", start: p, base: doc, sel: structuredClone(selection), delta: [0, 0] };
        gest.begin("move", doc, drag);
        if (c) {
          const names = internalNodesForWires(selection.wires);
          if (names.length) statusWithNodes(names, "selected. Drag to move it; Delete removes it.");
          else status("Unconnected node selected. Drag to move it; Delete removes it.");
        }
      }
    } else {
      if (!e.shiftKey) selection = none();
      drag = { kind: "box", start: p, add: e.shiftKey ? structuredClone(selection) : null };
      gest.begin("box", null, drag);
    }
    svg.setPointerCapture(e.pointerId);
    render();
  });

  // SCH2: the drag kinds, routed by the shared createDrags (pan and box are the core's).
  const drags = createDrags(gest, {
    pan: panDrag((dx, dy) => view.panBy(dx, dy)),
    box: boxDrag({
      set: (r) => { boxSel = r; if (r) render(); },
      done: (r, ctx) => {
        const got = inBox(doc, pack, r);
        selection = ctx.add ? SEL.union(ctx.add, got) : got;
        render();
      },
    }),
    "wire-end": {
      move: (g, p) => {
        const at = snapStep(p);
        if (!exceeds(g.start, p, 0.5)) return;
        const hit = hitTest(g.base, pack, p).find((item) =>
          ["pin", "junction", "port", "wire"].includes(item.kind) && !item.textOnly &&
          (item.kind !== "wire" || (item.id !== g.id && item.tap)));
        const target = hit ? hit.kind === "pin" ? { kind: "pin", ref: hit.ref, at: hit.at }
          : { kind: hit.kind, id: hit.id, at: hit.at } : { kind: "point", at };
        try { gest.preview(touch(D.moveWireEnd(g.base, pack, g.id, g.side, target))); g.moved = true; }
        catch (err) { gest.preview(g.base); g.moved = false; status(err.message, true); }
        render();
      },
    },
    segment: {
      move: (g, p) => {
        const d = Math.round(g.horizontal ? p[1] - g.start[1] : p[0] - g.start[0]);   // whole grid steps (half a module)
        if (d === g.d) return;
        g.d = d;
        try { gest.preview(d === 0 ? g.base : touch(D.moveWireSegment(g.base, pack, g.id, g.index, d))); } catch (err) { gest.preview(g.base); status(`${err.message}.`); }
        render();
      },
    },
    resize: {
      move: (g, p) => {
        // The pointer's move in the block's own frame (undo the rotation, then the mirror), in whole modules along the dragged edges.
        const { dw, dh } = resizeDeltas(g.handle, g.start, p, { rotation: g.el.rotation ?? 0, mirror: !!g.el.mirror, unit: 2 });
        try { gest.preview(D.resizeBlock(g.base, pack, g.id, g.handle, dw, dh)); } catch (err) { gest.preview(g.base); status(`${err.message}.`); }
        render();
      },
    },
    move: {
      move: (g, p) => {
        const delta = moveDelta(g.start, p, g.sel.elements.length ? snapPart : snapStep);
        if (same(delta, g.delta)) return;
        g.delta = delta;
        gest.preview(same(delta, [0, 0]) ? g.base : touch(D.moveSelection(g.base, pack, g.sel, delta), g.sel));
        render();
      },
    },
  });

  svg.addEventListener("pointermove", (e) => {
    const p = view.toGrid(e);
    pointer = p;
    if (drags.move(p, e)) return;
    if (tool === "select" && !drag) updateHoverWire(p);
    if (tool === "place" && placing) { ghost = { type: placing.type, at: snapPart(p), rotation: placing.rotation, params: placing.params }; render(); return; }
    if (tool === "wire") {
      if (wiring) updateRubber(p, e);
      else { const t = wireTarget(p, e); const h = t.kind !== "point" ? t.at : null; if (!same(h, hover)) { hover = h; render(); } }
    }
  });

  /** Highlight the wire a click would pick, and show which way its run slides (the cursor). */
  function updateHoverWire(p) {
    const t = targets(p).find((h) => ["port", "wire", "label", "element"].includes(h.kind));
    const id = t?.kind === "wire" ? t.id : null;
    const c = id ? D.allCorners(doc, pack).get(id) : null;
    const i = c ? nearestOnPolyline(p, c).segment : 0;
    const dir = c ? (c[i][0] !== c[i + 1][0] && c[i][1] !== c[i + 1][1] ? "wire-diagonal" : c[i][1] === c[i + 1][1] ? "wire-h" : "wire-v") : "";
    if (id === hoverWire && (svg.dataset.hit ?? "") === dir) return;
    hoverWire = id;
    if (dir) svg.dataset.hit = dir; else delete svg.dataset.hit;
    render();
  }

  const endDrag = () => {
    const done = drags.end();   // one history step if the document changed (never for pan or box)
    if (done?.changed) {
      const msg = { "wire-end": "Moved a wire end.", resize: "Resized the block.", segment: "Moved a wire run.", move: "Moved." }[done.kind];
      if (msg) changed(msg, done.base);
    }
    drag = null;
  };
  svg.addEventListener("pointerup", endDrag);
  svg.addEventListener("pointercancel", endDrag);
  svg.addEventListener("pointerleave", () => { if (hoverWire && !drag) { hoverWire = null; delete svg.dataset.hit; render(); } });
  svg.addEventListener("dblclick", (e) => e.preventDefault());
  // F22.2: double-click a module's block to open it. The second press is read on mousedown (its detail counts the
  // clicks): a press on a wire crossing the block, or on a node the first click re-drew, never becomes a dblclick.
  svg.addEventListener("mousedown", (e) => {
    if (e.button !== 0 || e.detail !== 2 || tool !== "select") return;
    const hits = targets(view.toGrid(e));
    // NB1: double-click a port, a label or an element to edit its text in a box on the canvas (Enter keeps it, Escape drops it).
    const req = editRequest(doc, hits, instanceOf);
    if (req) {
      gest.cancel(); drag = null; boxSel = null; e.preventDefault();
      typeOnCanvas(req.text, req.name, (v) => commit(applyEdit(doc, pack, req, v), `${req.name} changed.`));
      return;
    }
    const hit = hits.find((h) => h.kind === "element" && instanceOf(doc.elements.find((x) => x.id === h.id)));
    if (!hit) return;
    gest.cancel(); drag = null; boxSel = null;   // the drag the second press started belongs to the level being left
    openBlock(hit.id);
  });
  svg.addEventListener("wheel", (e) => { e.preventDefault(); view.zoomAt(e.deltaY > 0 ? WHEEL_FACTOR : 1 / WHEEL_FACTOR, e); }, { passive: false });
  svg.addEventListener("contextmenu", (e) => { if (wiring) { e.preventDefault(); wiring = null; rubber = null; render(); } });
  life.observe(new ResizeObserver(() => view.applyCamera()), svg);

  root.addEventListener("keyup", (e) => { if (e.key === " ") spaceHeld = false; });
  life.on(window, "keydown", (e) => {
    if (e.key.toLowerCase() !== "f" || e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation();
    if (e.target.closest("input, textarea, select, [contenteditable=true]")) return;
    e.preventDefault();
    if (!helpEl.open && !startUi?.isOpen) commands.fit();
  }, true);
  root.addEventListener("keydown", (e) => {
    const saveKey = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "s" && !e.target.closest("input, textarea, select, .fe-import-dialog");   // UXFIX-A: Ctrl+S saves the project from a module pane too, not the browser page
    if (!saveKey && e.target.closest("input, textarea, select, .fe-import-dialog, .fe-blocksec, .fe-ifsec, .fe-fsmsec, .fe-modsec, .fe-mod-pane, .sim-pane")) return;   // BD2: the Block Diagram has its own keys (undo, delete, escape)
    const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (e.target.closest(".fe-function") && !(ctrl && ["z", "y", "s"].includes(k))) return;   // a K-map cell is not the canvas
    const run = (name) => { e.preventDefault(); commands[name](); };
    if (helpEl.open) { if (e.key === "?") run("help"); return; }   // the list says ? shows or hides it; every other key waits until it is closed
    const act = keyAction(e, { selected: total(selection) > 0 });   // EC1.7: the shared map for undo, redo, copy, paste, select all, save, delete, zoom and arrows
    if (ctrl && typeof act === "string") return run(act);
    if (ctrl || e.altKey) return;
    if (e.target.closest("button") && (e.key === "Enter" || e.key === " ")) return;   // let buttons work
    if (e.key === "?") return run("help");
    if (e.key === " ") { spaceHeld = true; e.preventDefault(); return; }
    if (e.key === "Escape") {
      e.preventDefault();
      if (wiring) { wiring = null; rubber = null; status("Wire cancelled."); render(); }
      else if (tool !== "select") commands.select();
      else { selection = none(); selectedJunction = null; render(); }
      return;
    }
    if (e.key === "Enter" && wiring) {
      e.preventDefault();
      finishWire({ kind: "point", at: wiring.via.at(-1) ?? wiring.fromAt });
      return;
    }
    if (e.key === "Backspace" && wiring) { e.preventDefault(); wiring.via.pop(); if (pointer) updateRubber(pointer); return; }
    if (commandForKey(e.key)) return run(commandForKey(e.key));
    if ((selection.wires.length || selection.elements.length) && ["0", "1", "x", "z"].includes(k)) { e.preventDefault(); return setLevel(k.toUpperCase()); }
    if (act === "delete") return run("delete");
    if (act === "zoomIn") return run("zoomin");
    if (act === "zoomOut" && e.key === "-") return run("zoomout");   // the shared map also zooms out on "_"; this tool never did
    if (act?.action === "move") {
      e.preventDefault();
      const [dx, dy] = act.dir, step = selection.elements.length ? opt.grid : 1;   // parts move by the part grid; wires and labels alone by one step
      commit(touch(D.moveSelection(doc, pack, selection, [dx * step, -dy * step]), selection), "Moved.");   // this tool's y runs up
    } else if (act?.action === "pan") { e.preventDefault(); view.panBy(-act.by[0], -act.by[1]); }
  });

  life.on(window, "beforeunload", (e) => { if (unsaved) { e.preventDefault(); e.returnValue = ""; } });

  let startUi = null;
  // ---- U1.4: tooltips, toast, tour. The tour's seen flag is the tool's own: figure-editor/tour-seen, schematic-editor/tour-seen.
  const toast = createToast($(".fe-toast"));
  const tour = createTour({ steps: tourSteps({ timing: PARTS.timing }), get: (k) => store.get(k), set: (k, v) => store.set(k, v), key: `${prefix}tour-seen` });
  tourUi = createTourUi({
    root, tour, run: (cmd) => commands[cmd]?.(),
    onEnd: (how) => { toast(how === "done" ? DONE_TOAST : SKIP_TOAST); svg.focus(); if (document.activeElement !== svg) root.querySelector("[data-tab][aria-selected=true]")?.focus(); },   // the keys keep working once the tour is gone
    onChange: (t) => syncTourButton(t),
  });
  // U1.5: the Tour button lives in the status bar: "Tour 0/n" until the tour is seen, "Tour n/n" after; hidden while it runs
  function syncTourButton(t = tour) {
    const b = $('[data-cmd="tour"]'); if (!b) return;
    b.hidden = t.active;
    b.textContent = tourText(t);
  }
  syncTourButton();
  const maybeTour = (choice) => { if (shouldStartTour({ seen: tour.seen, choice, timing: PARTS.timing })) tourUi.start(); };
  // ---- start ----------------------------------------------------------------------------------
  view.setGrid(opt.grid);
  renderPalette();
  render();
  view.fit(null);
  let opened = false, openError = null;
  if (options.open) {
    try {
      const checked = openableUrl(options.open, document.baseURI, location.origin);
      if (checked.error) throw new Error(checked.error);
      const url = checked.url;
      const r = await fetch(url, { credentials: "omit", redirect: "error" });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      load(await r.text(), false);
      opened = true;
      status(`Opened ${doc.id} from ${url.pathname.split("/").pop()}.`);
    } catch (e) { openError = `Could not open the link: ${e.message}`; status(openError, true); }
  }
  const saved = !opened && autosave.read();
  if (saved) {
    try { load(saved, false); showSaveState("saved"); status("Restored the autosaved figure."); } catch (e) { status(`The autosaved figure could not be read (${e.message}). It is left alone until your next edit replaces it.`, true); }
  }
  // The example: load it, build its truth-table frames and seed the timing source when it is empty. True when it loaded.
  async function loadExample() {
    try {
      load(await (await fetch(new URL("../examples/full-adder.json", import.meta.url))).text(), false);
      const tt = truthTable(doc, pack, ["A", "B", "Cin"], ["S", "Cout"]);
      doc = ensureFrameZero({ ...doc, groups: { ...(doc.groups ?? {}), frames: tt.frames } });
      if (!store.get(TIMING_SOURCE)) store.set(TIMING_SOURCE, JSON.stringify(tt.timing));
      timingTool?.source !== undefined && (timingTool.source = JSON.stringify(tt.timing));
      render(); renderFrames();
      return true;
    } catch { return false; /* the example could not load: start empty */ }
  }
  // U1.1: with no ?open= and no autosave the editor asks how to start; it no longer loads the example unasked.
  if (startAction({ opened: opened || !!openError, saved }) === "chooser") {
    startUi = createStartChooser({
      root, buttonClass: BUTTON, openIcon: ICONS.open, exampleSrc: new URL("../examples/full-adder.svg", import.meta.url).href,
      pickFile: () => fileInput.click(),
      onFile: openFile,
      choose: async (id) => {
        if (id === "open") { status("Open: drop a .json or .svg file, or choose one."); return; }
        if (id === "example" && await loadExample()) { status(EXAMPLE_STATUS); svg.focus(); maybeTour("example"); return; }
        emptyChosen = true; syncEmptyState(); status(EMPTY_STATUS); svg.focus(); maybeTour("empty");
      },
    });
    startUi.open();
  } else if (!opened && !saved) {   // a link that could not be opened: the example, as before, with the reason kept on screen
    await loadExample();
    status(EMPTY_STATUS);
  }

  if (openError) status(openError, true);   // the start-up messages above must not hide why the link was not opened

  // The module to open: ?view=, then the host's view option, then the saved one. WB2.1: with module tabs, a saved layout from
  // before (any number of open sections) opens as one module, or as a pair when its view had a partner (tabs.migrateLayout).
  const askedView = new URLSearchParams(location.search).get("view") ?? options.view ?? null;
  const restored = !askedView && parts.tabs ? parts.tabs.migrateLayout(opt, workspaceViews) : null;
  const partner = restored ? workspaceViews.find((k) => k !== restored.view && restored.panes[k] > 0) : null;
  if (partner) setLayout({ [restored.view]: restored.panes[restored.view], [partner]: restored.panes[partner] });
  else setView(askedView ?? restored?.view ?? opt.view ?? "figure");

  // A host with a SystemVerilog section imports there: the dialog's toolbar button is for the editor's own page.
  if (PARTS.sv) root.querySelector('[data-cmd="importsv"]')?.remove();
  if (!PARTS.zip) root.querySelector('[data-cmd="openproject"]')?.remove();

  root.dataset.parts = Object.entries(PARTS).filter(([, v]) => v).map(([k]) => k).join(" ") || "schematic";

  /**
   * W3: the truth table and the K-maps of the design at one frame, as SVG, drawn now from the typeset cache (a name not
   * typeset yet is plain text; `tex` lists what to typeset first). `tableOutputs` and `kmapOutputs` choose the outputs
   * shown (default: all). Returns { frame, vector, row, truth, kmaps: [{ output, svg }], design, cannot, tex }.
   */
  function logicFigures({ frame = selectedFrame, pk = packFor(opt.exportDark), tableOutputs = null, kmapOutputs = null } = {}) {
    return parts.figures.logicFigures({ doc: designDoc(), pack, roles: pk.theme.roles, frame, typeset, tableOutputs, kmapOutputs });   // M2.2: drawn by figures.js
  }
  /** logicFigures after typesetting what it draws. */
  async function logicFiguresTypeset(options) {
    await typesetAll(logicFigures(options).tex, typeset);
    return logicFigures(options);
  }
  /**
   * W3: every view of the design as SVG text, at one frame. The frame index gives one input vector (vectorOfFrame), which
   * marks the truth-table row, the K-map cell and the timing step together, and the schematic is drawn at that frame's
   * levels. Returns { frame, vector, row, circuit, timing, truthTable, kmaps: [{ output, svg }], cannot: [{ view, code,
   * message }] }; a view the design cannot have (memory, too many inputs) is null and listed in `cannot`.
   */
  async function artifacts({ frame = selectedFrame, outputs = null } = {}) {
    if (!parts.figures) throw new Error("The parts of a design as SVG are drawn by the Workbench's figures.js.");
    const pk = packFor(opt.exportDark);
    const result = await parts.figures.figureParts({ circuit: designDoc(), pack, pk, frame, outputs, typeset, draw: drawOpts() });   // M2.2: no wavedrom, so no timing yet
    if (PARTS.timing) {   // the Workbench's own live diagram (its look settings included)
      if (!timingTool) await mountTiming();
      const before = timingTool.frame ?? -1;
      timingTool.setFrame(frame > 0 ? frame - 1 : -1);
      try { result.timing = (await timingTool.exportAssets()).svg; } finally { timingTool.setFrame(before); }
    }
    return result;
  }

  return {
    /** W3: every view of the design as SVG at one frame (see artifacts above). */
    artifacts,
    /** M2.2: the Timing Diagram's source as WaveDrom text (the live one, else the one kept), and a replacement for it. */
    wavedrom: () => (timingTool ? timingTool.source : store.get(TIMING_SOURCE) ?? ""),
    setWavedrom(text) {
      if (!PARTS.timing) throw new Error("The Timing Diagram is part of the Workbench.");
      setTimingSource(text);
    },
    /** BUG35: the FSM section's tool once its tab has opened (for the page's browser checks). */
    fsmTool: () => fsmSection,
    /** WB3d: a machine (fsm/0.1 text) from the circuit, loaded into the FSM section, which is mounted if need be. Resolves the section's answer ({ cannotShow } when it refuses). */
    async loadFsm(text) {
      if (!PARTS.fsm) throw new Error("The FSM Editor is part of the Workbench.");
      await mountFsm();
      if (!fsmSection) throw new Error("The FSM section is not available.");
      return fsmSection.load("fsm", text);
    },
    get doc() { return doc; },
    /** Run a toolbar command by name (the interface's command()). */
    command: (name, args) => { if (!commands[name]) throw new Error(`the Schematic Editor has no command "${name}"`); return commands[name](args); },
    commandNames: () => Object.keys(commands),
    load: (text) => load(text),
    /** Typeset what the figure needs, then the SVG as exported (options as set on the page). */
    exportSvg: svgNow,
    png: pngNow,
    save: () => D.serialize(topDoc(), pack),
    /** F22.2: the hierarchy shown, outermost first (empty at the top level): [{module, instance}]. */
    levels: () => levels.map((l) => ({ module: l.name, instance: l.instance })),
    typesetting: () => queueTypeset(),
    /** Gives back the listeners and observers on window and document, stops the timers, and destroys the lent parts. */
    destroy() { destroyed = true; life.dispose(); clearTimeout(swapTimer); timingTool?.destroy?.(); for (const at of moduleState.values()) at.tool?.destroy?.(); },
  };
}
