// The Timing Diagram's HTML: its Source and Diagram views, the page around them, and the Workbench dock's settings.
import { STRINGS as STR, fill as tpl } from "./strings.js";
import { sourceButtonsHtml } from "../../shared/src/source-buttons.js";
import { createShell, shellHtml } from "../../shared/src/editor/shell/index.js";
import { normalizeRail } from "../../shared/src/editor/shell/rail.js";
import { bindRailControls } from "../../shared/src/editor/shell/rail-controls.js";
import { uiSelectHtml } from "../../shared/src/editor/ui-select.js";
import { ICONS } from "../../shared/src/icons.js";
// SEL2: every list is the shared ui-select; app.js and canvas.js fill the options, hydrateSelects makes them live.
const sel = (label, attrs) => uiSelectHtml({ label, options: [], value: "", attrs });
// The timing tool's layouts. All carry the same hooks (classes, data-do, data-size), so app.js drives any of them.
// pageShell: the standalone Timing Diagram page, on the shared shell (SHELL2.9; mountPage). dockShell: the pane docked in the
// Workbench, which is already a shell. TM4: one editor in both. The middle is two swappable views: Diagram (the drawing, which is the editor) and
// WaveDrom source. Their tabs (viewTabs) sit in the toolbar with Frame and Export, never above the drawing; the dock
// keeps its own copy only when no host bar takes them. The old Edit tab and the truth-table tab are gone.

// TM7a: every text field has its size and its colour together.
const textRow = (label, key, colourKey, min = 6, max = 64) => `
              <div class="td-textrow"><input data-float="${tpl(STR.labelSizePx, { label })}" class="form-control form-control-sm" type="number" min="${min}" max="${max}" step="any" data-look="${key}"><label class="form-label">${STR.colour} <input class="form-control form-control-color" type="color" data-look="textColour" data-text-key="${colourKey}" data-colour-of="${key}" aria-label="${tpl(STR.labelColour, { label })}"></label></div>`;
const textSizeFields = () => `
              ${textRow(STR.titleTop, "headSize", "head")}
              ${textRow(STR.titleBottom, "footSize", "foot")}
              ${textRow(STR.signalName, "signalNameSize", "name", 8)}
              ${textRow(STR.arrowLabel, "arrowLabelSize", "arrow")}
              ${textRow(STR.tickLabel, "tickSize", "tick")}
              ${textRow(STR.dataLabel, "dataSize", "data")}
              <input data-float="${STR.otherTextSizePx}" class="form-control form-control-sm" type="number" min="8" max="64" step="1" data-look="fontSize">
              <input data-float="${STR.imageSize}" class="form-control form-control-sm" type="number" min="25" max="400" step="5" data-look="imageScale">
              <label class="form-check"><input class="form-check-input" type="checkbox" data-look="grid"> <span class="form-check-label">${STR.gridLineAtEachTick}</span></label>
              <label class="form-check"><input class="form-check-input" type="checkbox" data-look="tickAbove"> <span class="form-check-label">${STR.tickLabelsAboveGridLines}</span></label>`;

// TM4: Diagram and Source as icon tabs for a toolbar. The icons are 14 px line drawings in currentColor.
const TAB_ICONS = {
  diagram: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M1.5 12.5 H5 V4 H9 V12.5 H11.5 V7 H14.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  source: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M5.5 4 L1.5 8 L5.5 12 M10.5 4 L14.5 8 L10.5 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/></svg>',
};
export const viewTabs = (B) => `<div class="td-tabs" role="tablist" aria-label="${STR.view}">
        <button type="button" class="${B}" role="tab" data-view="diagram" aria-selected="true" aria-label="${STR.timingDiagram}" data-tip="${STR.timingDiagram}">${TAB_ICONS.diagram}</button>
        <button type="button" class="${B}" role="tab" data-view="source" aria-selected="false" aria-label="${STR.source}" data-tip="${STR.sourceSaveOrCopyThe}">${TAB_ICONS.source}</button>
      </div>`;

// The Look and size controls: under the drawing in a dock with no host sidebar, a rail pane on the page.
const lookControls = (B) => `<div class="td-view-look-controls">
            ${sizeFields(B, true)}
            <fieldset class="td-band"><legend class="label-mono">${STR.spacing}</legend>
              <input data-float="${STR.stepWidthWavedromHscale}" class="form-control form-control-sm" type="number" min="0.25" max="8" step="0.25" data-size="hscale">
            </fieldset>
            ${bandFields()}
            <fieldset class="td-band"><legend class="label-mono">${STR.edges}</legend>
              <div class="td-presets" role="group" aria-label="${STR.edgeStyle}">
                <button type="button" class="td-preset" data-slant="5" aria-pressed="true" data-tip="${STR.wavedromSLookEdgesLean}"><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 13 H12 L16 3 H26 L30 13 H38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>${STR.slanted}</span></button>
                <button type="button" class="td-preset" data-slant="0" aria-pressed="false" data-tip="${STR.textbookLookVerticalEdges}"><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 13 H14 V3 H26 V13 H38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>${STR.square}</span></button>
              </div>
              <input data-float="${STR.leanOfAnEdgePx}" class="form-control form-control-sm" type="number" min="0" max="12" step="0.5" data-look="slant">
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono">${STR.textAndLines}</legend>
              <label class="form-check"><input class="form-check-input" type="checkbox" data-look="showNames"> <span class="form-check-label">${STR.showNetNames}</span></label>
              ${textSizeFields()}
              <input data-float="${STR.lineWidthPx}" class="form-control form-control-sm" type="number" min="0.5" max="4" step="0.1" data-look="lineWidth">
              <label class="form-label">${STR.signalLineColour} <input class="form-control form-control-color" type="color" data-look="signalLineColour"></label>
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono">${STR.dataSignalColours}</legend>
              <p class="fe-hint">${STR.waveformDataValues3Through}</p>
              <div class="td-colour-grid">${Array.from({ length: 7 }, (_, i) => `<label>${tpl(STR.dataN, { n: i + 3 })}<input class="form-control form-control-color" type="color" data-look="dataColour" data-colour-index="${i}" aria-label="${tpl(STR.colourForDataSignalN, { n: i + 3 })}"></label>`).join("")}</div>
              <button type="button" class="${B}" data-do="reset-look-colours">${STR.useThemeColours}</button>
              <button type="button" class="${B}" data-do="reset-look">${STR.resetLookToDefaults}</button>
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono">${STR.arrowStyling}</legend>
              <input data-float="${STR.arrowLineWidthPx}" class="form-control form-control-sm" type="number" min="0.25" max="4" step="0.05" data-look="edgeLineWidth">
              <input data-float="${STR.arrowheadSizePx}" class="form-control form-control-sm" type="number" min="2" max="32" step="0.5" data-look="arrowHeadSize">
              <div class="td-arrow-types">${[["straight", STR.straight], ["curved", STR.curved], ["square", STR.square]].map(([type, label]) => `
                <fieldset class="td-band"><legend class="label-mono">${tpl(STR.labelArrows, { label })}</legend>
                  <label class="form-label">${STR.arrowColour} <input class="form-control form-control-color" type="color" data-look="edgeColour" data-edge-type="${type}"></label>
                  <label class="form-check"><input class="form-check-input" type="checkbox" data-look="edgeDotted" data-edge-type="${type}"> <span class="form-check-label">${STR.dottedLine}</span></label>
                </fieldset>`).join("")}</div>
            </fieldset>
          </div>`;
const lookInView = (B) => `<button type="button" class="td-view-split" role="separator" aria-label="${STR.resizeDiagramAndLookControls}" aria-orientation="horizontal" aria-valuemin="80" aria-valuenow="180" aria-valuemax="400" data-look-split></button>
          <details class="td-view-look"><summary>${STR.appearance}</summary>
          ${lookControls(B)}
        </details>`;

// TM5 (D2): the dock's Source view also holds New (one Undo step) and Open trace… (a simulator trace/0.1 file).
const DOCK_SOURCE_EXTRA = [{ act: "new", label: STR.new, title: STR.startOverEmptiesDiagram }, { act: "open-trace", label: STR.openTrace, title: STR.drawTrace }];

// tabs: put Diagram and Source above the drawing (a dock with no host bar). look: the Look controls under the drawing.
const views = (B, { tabs = false, look = true, dock = false } = {}) => `
      ${tabs ? viewTabs(B) : ""}
      <div class="td-view" role="tabpanel" aria-label="${STR.diagram}">
        ${canvasBar(B, dock) + circuitWarning + canvasStrip(B) + arrowStrip(B)}
        <div id="WaveDrom_Display_0">${canvasLayer}</div>
        ${look ? lookInView(B) : ""}
      </div>
      <div class="td-source" role="tabpanel" aria-label="${STR.wavedromSource}" hidden>
        <div class="td-code-editor"><pre class="td-line-numbers" aria-hidden="true">1</pre><textarea class="form-control code-entry td-srctext" spellcheck="false" autocomplete="off" autocapitalize="off" wrap="off" aria-label="${STR.wavedromSource}"></textarea></div>
        <div class="fe-theme-buttons">${sourceButtonsHtml(B, dock ? DOCK_SOURCE_EXTRA : [])}<input class="td-source-file" type="file" accept=".json,application/json" hidden>${dock ? '<input class="td-trace-file" type="file" accept=".json,application/json" hidden>' : ""}</div>
      </div>`;

// E3.2 (beta): the drawn diagram is the editor. The grid is an overlay after the drawing, never inside its SVG, so exports
// are unchanged; canvas.js fills it with one row per lane and one cell per step and moves the focus box.
// E3.3: + Signal opens a menu of the circuit's nodes (Other… shows the name field beside it); the strip shows the options
// of the lane chosen (a name clicked, or the lane of the focused step), so nothing about a lane needs the Edit tab.
const canvasBar = (B, dock = false) => `<div class="td-canvas-bar" role="toolbar" aria-label="${STR.editTheDiagram}">
          <button type="button" class="${B}" data-do="undo" aria-keyshortcuts="Control+Z" data-tip="${STR.undoCtrlAddZ}">${STR.undo}</button>
          <button type="button" class="${B}" data-do="redo" aria-keyshortcuts="Control+Y Control+Shift+Z" data-tip="${STR.redoCtrlAddY}">${STR.redo}</button>
          <button type="button" class="${B}" data-signal-menu aria-haspopup="menu" aria-expanded="false">${STR.addSignal}</button>
          <button type="button" class="${B}" data-do="add-step" aria-keyshortcuts="Control+Insert" data-tip="${STR.addAStepAtThe}">${STR.addStep}</button>
          <button type="button" class="${B}" data-do="remove-step" aria-keyshortcuts="Control+Delete" data-tip="${STR.removeTheChosenStepCtrl}">${STR.removeStep}</button>
          <button type="button" class="${B}" data-do="arrow" aria-pressed="false" aria-keyshortcuts="A" data-tip="${STR.drawAnArrowDragFrom}">${STR.arrow}</button>
          ${dock ? `<button type="button" class="${B}" data-do="add-spacer" data-tip="${STR.addAnEmptyLaneBetween}">${STR.addSpacer}</button>` : ""}
          <input class="form-control form-control-sm td-add-name" data-signal-name data-float="${STR.nameOfTheSignal}" autocomplete="off" spellcheck="false" hidden>
          <span class="fe-hint td-canvas-hint">${STR.clickAStepToChange}</span>
        </div>`;
// E3.5: the "Not in the circuit" warning stays with the drawing. TM2: titles and ticks are in Look, and the calculation
// from the schematic is in the host's Logic pane.
const circuitWarning = `<p class="td-flag" role="status"></p>`;
const canvasStrip = (B) => `<div class="td-strip" role="group" aria-label="${STR.signalOptions}" hidden>
          <span class="td-strip-lane">${STR.signal} ${sel(STR.signal, { "data-strip": "lane" })}</span>
          <button type="button" class="${B}" data-strip-do="rename" aria-keyshortcuts="F2">${STR.rename}</button>
          <button type="button" class="${B}" data-strip-do="label" aria-keyshortcuts="Enter" hidden>${STR.label}</button>
          <button type="button" class="${B}" data-strip-do="up" aria-keyshortcuts="Alt+ArrowUp">${STR.moveUp}</button>
          <button type="button" class="${B}" data-strip-do="down" aria-keyshortcuts="Alt+ArrowDown">${STR.moveDown}</button>
          <button type="button" class="${B}" data-strip-do="remove">${STR.remove}</button>
          <button type="button" class="${B}" data-strip-do="plain" data-tip="${STR.rewriteTheLaneAsPeriod}" hidden>${STR.convertToPlain}</button>
          <span class="td-strip-props">
            <label class="form-check"><input class="form-check-input" type="checkbox" data-strip="clock"> ${STR.clock}</label>
            <input data-float="${STR.period}" class="form-control form-control-sm" type="number" min="0.25" max="8" step="0.25" data-strip="period">
            <input data-float="${STR.phase}" class="form-control form-control-sm" type="number" step="0.05" data-strip="phase">
            <input data-float="${STR.group}" class="form-control form-control-sm" data-strip="group" autocomplete="off">
            <input data-float="${STR.delay}" class="form-control form-control-sm" type="number" step="0.05" data-strip="delay">
            <label class="form-check"><input class="form-check-input" type="checkbox" data-strip="hidden"> ${STR.hideWave}</label>
            <label class="form-check"><input class="form-check-input" type="checkbox" data-strip="hideName"> ${STR.hideName}</label>
          </span>
        </div>`;
const arrowStrip = (B) => `<div class="td-strip td-strip-arrow" role="group" aria-label="${STR.arrowOptions}" hidden>
          <span>${STR.arrow} ${sel(STR.arrow, { "data-arrow": "edge" })}</span>
          <span>${STR.shape} ${sel(STR.shape, { "data-arrow": "shape" })}</span>
          <label>${STR.label} <input class="form-control form-control-sm" data-arrow="label" autocomplete="off" spellcheck="false"></label>
          <button type="button" class="${B}" data-arrow-do="remove" aria-keyshortcuts="Delete">${STR.remove}</button>
        </div>`;
const canvasLayer = `<div class="td-canvas-wrap"><div class="td-drawing"></div><div class="td-canvas" role="grid" tabindex="0" aria-label="${STR.timingDiagramEditor}"><div class="td-canvas-focus" aria-hidden="true"></div><div class="td-canvas-rows" role="rowgroup"></div></div></div>`;

const bandFields = () => ["head", "foot"].map((b) => `<fieldset class="td-band"><legend class="label-mono">${b === "head" ? STR.titleAboveTheSignalsHead : STR.titleBelowTheSignalsFoot}</legend>
            <label class="form-label">${STR.text} <input class="form-control form-control-sm" data-band="${b}" data-key="text"></label>
            <label class="form-label">${STR.numberTheStepEdgesStarting} <input class="form-control form-control-sm" type="number" data-band="${b}" data-key="tick" placeholder="0" data-tip="${STR.blankNoStepEdgeNumbers}"></label>
            <label class="form-check"><input class="form-check-input" type="checkbox" data-band="${b}" data-key="tock"> <span class="form-check-label">${STR.numberTheStepsThemselves1}</span></label>
            <input data-float="${STR.numberEvery}" class="form-control form-control-sm" type="number" min="0" step="any" data-band="${b}" data-key="every"></fieldset>`).join("");

const sizeFields = (B, showFit = false) => `<fieldset class="td-band"><legend class="label-mono">${STR.size}</legend>
            <input data-float="${STR.widthPx}" class="form-control form-control-sm" type="number" min="100" max="4000" step="10" data-size="w">
            <input data-float="${STR.heightPx}" class="form-control form-control-sm" type="number" min="40" max="4000" step="10" data-size="h">
            ${showFit ? `<label class="form-check"><input class="form-check-input" type="checkbox" data-size="lockAspect"> <span class="form-check-label">${STR.lockAspectRatio}</span></label>` : ""}
            <div class="fe-theme-buttons"><button type="button" class="${B}" data-do="natural">${STR.naturalSize}</button>${showFit ? `<button type="button" class="${B}" data-do="fit">${STR.fit}</button>` : ""}</div>
            </fieldset>`;
const credit = `<p class="fe-hint td-credit">${STR.sourceFormatBasedOn} <a href="https://wavedrom.com">${STR.wavedrom}</a>. ${STR.theDrawingIsThisSite}</p>`;

/** STAB2: a file command in the top rail's right group: `top` is its place there (top-rail.js TOP_RIGHT). */
const fileButton = (B, act, top, name, tip, icon) => `<button type="button" class="${B}" data-do="${act}" data-top="${top}" aria-label="${name}" data-tip="${tip}"><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${icon}</svg></button>`;

/** SHELL2.9: the page as a createShell spec. */
export const pageSpec = (B) => ({
  label: STR.timingDiagram,
  groups: [
    { label: STR.file, html: `
        ${fileButton(B, "new", "new", STR.new, STR.startOverClearsTheDiagram, ICONS.new)}
        ${fileButton(B, "export-png", "exportpng", STR.exportPng, STR.exportPngAt300Dpi, ICONS.png)}
        ${fileButton(B, "steps-export", "exportsteps", STR.exportSteps, STR.exportStepsOneSvgAnd, ICONS.navframes)}
        <button type="button" class="${B} fe-export" data-do="export" data-top="export" aria-label="${STR.exportSvg}" data-tip="${STR.exportSvg}">${STR.export}</button>` },
    { label: STR.view, html: viewTabs(B) },
    { label: STR.cycles, html: `<span class="td-barframes td-frames" hidden><span>${STR.cycle} ${sel(STR.cycle, { "data-do": "frame" })}</span><button type="button" class="${B}" data-do="frames-export">${STR.exportCycles}</button></span>` },
  ],
  panes: [
    { title: STR.appearance, cls: "fe-pane td-side-look", views: ["timing"], html: lookControls(B) },
    { title: STR.slide, cls: "fe-pane", views: ["timing"], html: `<div class="td-pad"><div class="fe-theme-buttons"><button type="button" class="${B}" data-do="fit-slide" data-tip="${STR.sizeTheDiagramToThe}">${STR.fitToSlide}</button></div></div>` },
    { title: STR.about, cls: "fe-pane", views: ["timing"], html: `<div class="td-pad">${credit}</div>` },
  ],
  resizer: "", openable: true, inputs: `<input type="file" accept=".json,application/json" data-do="open" aria-label="${STR.openCircuit}" hidden>`,
  sections: [{ name: "timing", html: `<div class="td-center">${views(B, { look: false })}</div>` }],
  status: {},
});
export const pageShell = (B) => shellHtml(pageSpec(B));

/** Draw the page in `root`. `mountRail` wires the side panes; call it once any pane that is not wanted has been removed. */
export function mountPage(root, B, { life, embed, win, doc, saved = null, save = () => {} } = {}) {
  const shell = createShell(root, pageSpec(B), { life, embed, win, doc });
  shell.statusEl.classList.add("td-status");
  // SHELL3: the rail's Undo and Redo press this pane's own buttons (data-do); its Open opens the hidden file field
  const press = (act) => () => root.querySelector(`[data-do="${act}"]`)?.click();
  const openButton = shell.el.querySelector('.fe-rail-ctl [data-cmd="open"]');
  if (openButton) { openButton.setAttribute("aria-label", STR.openCircuit); openButton.setAttribute("data-tip", STR.openCircuit); }
  const rc = bindRailControls(shell.el.querySelector(".fe-rail-ctl"), { undo: press("undo"), redo: press("redo"), open: press("open"), canUndo: () => root.querySelector('[data-do="undo"]')?.getAttribute("aria-disabled") !== "true", canRedo: () => root.querySelector('[data-do="redo"]')?.getAttribute("aria-disabled") !== "true" }, shell.life);
  for (const t of ["click", "keyup", "pointerup"]) shell.el.addEventListener(t, () => rc.sync());
  return {
    shell,
    mountRail() {
      let kept = null;
      try { kept = JSON.parse(saved); } catch { /* a bad saved value: the defaults */ }
      const rail = normalizeRail(kept);
      const ctl = shell.mountPanes({ rail, getView: () => "timing", sheet: false, save: () => save(JSON.stringify(rail)) });
      ctl.railShow();
      return ctl;
    },
  };
}

export const dockSettings = (B) => `
        <details class="fe-pane td-side-look" data-views="timing">
          <summary class="label-mono">${STR.appearance}</summary>
          <div class="td-view-look-controls">
            ${sizeFields(B, true)}
            <div class="td-pad"><div class="fe-theme-buttons"><button type="button" class="${B}" data-do="fit-slide" data-tip="${STR.sizeTheDiagramToThe}">${STR.fitToSlide}</button></div></div>
            ${bandFields()}
            <fieldset class="td-band"><legend class="label-mono">${STR.edges}</legend>
              <div class="td-presets" role="group" aria-label="${STR.edgeStyle}">
                <button type="button" class="td-preset" data-slant="5" aria-pressed="true" data-tip="${STR.wavedromSLookEdgesLean}"><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 13 H12 L16 3 H26 L30 13 H38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>${STR.slanted}</span></button>
                <button type="button" class="td-preset" data-slant="0" aria-pressed="false" data-tip="${STR.textbookLookVerticalEdges}"><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 13 H14 V3 H26 V13 H38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>${STR.square}</span></button>
              </div>
              <input data-float="${STR.edgeLeanPx}" class="form-control form-control-sm" type="number" min="0" max="12" step="0.5" data-look="slant">
              <input data-float="${STR.stepWidth}" class="form-control form-control-sm" type="number" min="0.25" max="8" step="0.25" data-size="hscale">
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono">${STR.textAndSignalLines}</legend>
              <label class="form-check"><input class="form-check-input" type="checkbox" data-look="showNames"> <span class="form-check-label">${STR.showNetNames}</span></label>
              ${textSizeFields()}
              <input data-float="${STR.lineWidthPx}" class="form-control form-control-sm" type="number" min="0.5" max="4" step="0.1" data-look="lineWidth">
              <label class="form-label">${STR.signalLineColour} <input class="form-control form-control-color" type="color" data-look="signalLineColour"></label>
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono" data-tip="${STR.coloursForWaveformDataValues}">${STR.dataColours}</legend>
              <div class="td-colour-grid">${Array.from({ length: 7 }, (_, i) => `<label>${tpl(STR.dataN, { n: i + 3 })}<input class="form-control form-control-color" type="color" data-look="dataColour" data-colour-index="${i}" aria-label="${tpl(STR.colourForDataSignalN, { n: i + 3 })}"></label>`).join("")}</div>
              <button type="button" class="${B}" data-do="reset-look-colours">${STR.useThemeColours}</button>
              <button type="button" class="${B}" data-do="reset-look">${STR.resetLook}</button>
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono">${STR.arrowStyling}</legend>
              <input data-float="${STR.arrowLineWidthPx}" class="form-control form-control-sm" type="number" min="0.25" max="4" step="0.05" data-look="edgeLineWidth">
              <input data-float="${STR.arrowheadSizePx}" class="form-control form-control-sm" type="number" min="2" max="32" step="0.5" data-look="arrowHeadSize">
              <div class="td-arrow-types">${[["straight", STR.straight], ["curved", STR.curved], ["square", STR.square]].map(([type, label]) => `
                <fieldset class="td-band"><legend class="label-mono">${tpl(STR.labelArrows, { label })}</legend>
                  <label class="form-label">${STR.arrowColour} <input class="form-control form-control-color" type="color" data-look="edgeColour" data-edge-type="${type}"></label>
                  <label class="form-check"><input class="form-check-input" type="checkbox" data-look="edgeDotted" data-edge-type="${type}"> <span class="form-check-label">${STR.dottedLine}</span></label>
                </fieldset>`).join("")}</div>
            </fieldset>
          </div>
        </details>`;


// externalControls: the Look and Size controls are in the host's sidebar (dockSettings). viewTabsOutside: the host's bar holds Diagram and Source.
export const dockShell = (B, externalControls = false, viewTabsOutside = false) => `
    <div hidden><p class="td-status"></p><span class="td-frames">${sel(STR.cycle, { "data-do": "frame" })}<button type="button" data-do="frames-export"></button></span><input type="file" data-do="open"></div>
    <div class="td-center">${views(B, { tabs: !viewTabsOutside, look: !externalControls, dock: true })}</div>`;
