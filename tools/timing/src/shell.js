// The Timing Diagram's HTML: its Source and Diagram views, the page around them, and the Workbench dock's settings.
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
              <div class="td-textrow"><input data-float="${label} size (px)" class="form-control form-control-sm" type="number" min="${min}" max="${max}" step="any" data-look="${key}"><label class="form-label">Colour <input class="form-control form-control-color" type="color" data-look="textColour" data-text-key="${colourKey}" data-colour-of="${key}" aria-label="${label} colour"></label></div>`;
const textSizeFields = () => `
              ${textRow("Title (top)", "headSize", "head")}
              ${textRow("Title (bottom)", "footSize", "foot")}
              ${textRow("Signal name", "signalNameSize", "name", 8)}
              ${textRow("Arrow label", "arrowLabelSize", "arrow")}
              ${textRow("Tick label", "tickSize", "tick")}
              ${textRow("Data label", "dataSize", "data")}
              <input data-float="Other text size (px)" class="form-control form-control-sm" type="number" min="8" max="64" step="1" data-look="fontSize">
              <input data-float="Image size (%)" class="form-control form-control-sm" type="number" min="25" max="400" step="5" data-look="imageScale">
              <label class="form-check"><input class="form-check-input" type="checkbox" data-look="grid"> <span class="form-check-label">Grid line at each tick</span></label>
              <label class="form-check"><input class="form-check-input" type="checkbox" data-look="tickAbove"> <span class="form-check-label">Tick labels above grid lines</span></label>`;

// TM4: Diagram and Source as icon tabs for a toolbar. The icons are 14 px line drawings in currentColor.
const TAB_ICONS = {
  diagram: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M1.5 12.5 H5 V4 H9 V12.5 H11.5 V7 H14.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  source: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M5.5 4 L1.5 8 L5.5 12 M10.5 4 L14.5 8 L10.5 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/></svg>',
};
export const viewTabs = (B) => `<div class="td-tabs" role="tablist" aria-label="View">
        <button type="button" class="${B}" role="tab" data-view="diagram" aria-selected="true" aria-label="Timing Diagram" data-tip="Timing Diagram">${TAB_ICONS.diagram}</button>
        <button type="button" class="${B}" role="tab" data-view="source" aria-selected="false" aria-label="Source" data-tip="Source: save or copy the WaveDrom source, or paste one in">${TAB_ICONS.source}</button>
      </div>`;

// The Look and size controls: under the drawing in a dock with no host sidebar, a rail pane on the page.
const lookControls = (B) => `<div class="td-view-look-controls">
            ${sizeFields(B, true)}
            <fieldset class="td-band"><legend class="label-mono">Spacing</legend>
              <input data-float="Step width (WaveDrom hscale)" class="form-control form-control-sm" type="number" min="0.25" max="8" step="0.25" data-size="hscale">
            </fieldset>
            ${bandFields()}
            <fieldset class="td-band"><legend class="label-mono">Edges</legend>
              <div class="td-presets" role="group" aria-label="Edge style">
                <button type="button" class="td-preset" data-slant="5" aria-pressed="true" data-tip="WaveDrom's look: edges lean"><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 13 H12 L16 3 H26 L30 13 H38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>Slanted</span></button>
                <button type="button" class="td-preset" data-slant="0" aria-pressed="false" data-tip="Textbook look: vertical edges"><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 13 H14 V3 H26 V13 H38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>Square</span></button>
              </div>
              <input data-float="Lean of an edge (px, 0 to 12)" class="form-control form-control-sm" type="number" min="0" max="12" step="0.5" data-look="slant">
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono">Text and lines</legend>
              <label class="form-check"><input class="form-check-input" type="checkbox" data-look="showNames"> <span class="form-check-label">Show net names</span></label>
              ${textSizeFields()}
              <input data-float="Line width (px)" class="form-control form-control-sm" type="number" min="0.5" max="4" step="0.1" data-look="lineWidth">
              <label class="form-label">Signal line colour <input class="form-control form-control-color" type="color" data-look="signalLineColour"></label>
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono">Data-signal colours</legend>
              <p class="fe-hint">Waveform data values 3 through 9.</p>
              <div class="td-colour-grid">${Array.from({ length: 7 }, (_, i) => `<label>Data ${i + 3}<input class="form-control form-control-color" type="color" data-look="dataColour" data-colour-index="${i}" aria-label="Colour for data signal ${i + 3}"></label>`).join("")}</div>
              <button type="button" class="${B}" data-do="reset-look-colours">Use theme colours</button>
              <button type="button" class="${B}" data-do="reset-look">Reset look to defaults</button>
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono">Arrow styling</legend>
              <input data-float="Arrow line width (px)" class="form-control form-control-sm" type="number" min="0.25" max="4" step="0.05" data-look="edgeLineWidth">
              <input data-float="Arrowhead size (px)" class="form-control form-control-sm" type="number" min="2" max="32" step="0.5" data-look="arrowHeadSize">
              <div class="td-arrow-types">${[["straight", "Straight"], ["curved", "Curved"], ["square", "Square"]].map(([type, label]) => `
                <fieldset class="td-band"><legend class="label-mono">${label} arrows</legend>
                  <label class="form-label">Arrow colour <input class="form-control form-control-color" type="color" data-look="edgeColour" data-edge-type="${type}"></label>
                  <label class="form-check"><input class="form-check-input" type="checkbox" data-look="edgeDotted" data-edge-type="${type}"> <span class="form-check-label">Dotted line</span></label>
                </fieldset>`).join("")}</div>
            </fieldset>
          </div>`;
const lookInView = (B) => `<button type="button" class="td-view-split" role="separator" aria-label="Resize diagram and look controls" aria-orientation="horizontal" aria-valuemin="80" aria-valuenow="180" aria-valuemax="400" data-look-split></button>
          <details class="td-view-look"><summary>Appearance</summary>
          ${lookControls(B)}
        </details>`;

// TM5 (D2): the dock's Source view also holds New (one Undo step) and Open trace… (a simulator trace/0.1 file).
const DOCK_SOURCE_EXTRA = [{ act: "new", label: "New", title: "Start over: empties the diagram (Undo brings it back)" }, { act: "open-trace", label: "Open trace…", title: "Draw a simulator trace (trace/0.1) as a diagram" }];

// tabs: put Diagram and Source above the drawing (a dock with no host bar). look: the Look controls under the drawing.
const views = (B, { tabs = false, look = true, dock = false } = {}) => `
      ${tabs ? viewTabs(B) : ""}
      <div class="td-view" role="tabpanel" aria-label="Diagram">
        ${canvasBar(B, dock) + circuitWarning + canvasStrip(B) + arrowStrip(B)}
        <div id="WaveDrom_Display_0">${canvasLayer}</div>
        ${look ? lookInView(B) : ""}
      </div>
      <div class="td-source" role="tabpanel" aria-label="WaveDrom source" hidden>
        <div class="td-code-editor"><pre class="td-line-numbers" aria-hidden="true">1</pre><textarea class="form-control code-entry td-srctext" spellcheck="false" autocomplete="off" autocapitalize="off" wrap="off" aria-label="WaveDrom source"></textarea></div>
        <div class="fe-theme-buttons">${sourceButtonsHtml(B, dock ? DOCK_SOURCE_EXTRA : [])}<input class="td-source-file" type="file" accept=".json,application/json" hidden>${dock ? '<input class="td-trace-file" type="file" accept=".json,application/json" hidden>' : ""}</div>
      </div>`;

// E3.2 (beta): the drawn diagram is the editor. The grid is an overlay after the drawing, never inside its SVG, so exports
// are unchanged; canvas.js fills it with one row per lane and one cell per step and moves the focus box.
// E3.3: + Signal opens a menu of the circuit's nodes (Other… shows the name field beside it); the strip shows the options
// of the lane chosen (a name clicked, or the lane of the focused step), so nothing about a lane needs the Edit tab.
const canvasBar = (B, dock = false) => `<div class="td-canvas-bar" role="toolbar" aria-label="Edit the diagram">
          <button type="button" class="${B}" data-do="undo" aria-keyshortcuts="Control+Z" data-tip="Undo (Ctrl+Z)">Undo</button>
          <button type="button" class="${B}" data-do="redo" aria-keyshortcuts="Control+Y Control+Shift+Z" data-tip="Redo (Ctrl+Y)">Redo</button>
          <button type="button" class="${B}" data-signal-menu aria-haspopup="menu" aria-expanded="false">+ Signal</button>
          <button type="button" class="${B}" data-do="add-step" aria-keyshortcuts="Control+Insert" data-tip="Add a step at the chosen step (Ctrl+Insert)">Add step</button>
          <button type="button" class="${B}" data-do="remove-step" aria-keyshortcuts="Control+Delete" data-tip="Remove the chosen step (Ctrl+Delete)">Remove step</button>
          <button type="button" class="${B}" data-do="arrow" aria-pressed="false" aria-keyshortcuts="A" data-tip="Draw an arrow: drag from one step to another (A)">Arrow</button>
          ${dock ? `<button type="button" class="${B}" data-do="add-spacer" data-tip="Add an empty lane between signals">+ Spacer</button>` : ""}
          <input class="form-control form-control-sm td-add-name" data-signal-name data-float="Name of the signal" autocomplete="off" spellcheck="false" hidden>
          <span class="fe-hint td-canvas-hint">Click a step to change it, drag along a signal to paint, drag a change to move it, right-click to pick any level.</span>
        </div>`;
// E3.5: the "Not in the circuit" warning stays with the drawing. TM2: titles and ticks are in Look, and the calculation
// from the schematic is in the host's Logic pane.
const circuitWarning = `<p class="td-flag" role="status"></p>`;
const canvasStrip = (B) => `<div class="td-strip" role="group" aria-label="Signal options" hidden>
          <span class="td-strip-lane">Signal ${sel("Signal", { "data-strip": "lane" })}</span>
          <button type="button" class="${B}" data-strip-do="rename" aria-keyshortcuts="F2">Rename</button>
          <button type="button" class="${B}" data-strip-do="label" aria-keyshortcuts="Enter" hidden>Label</button>
          <button type="button" class="${B}" data-strip-do="up" aria-keyshortcuts="Alt+ArrowUp">Move up</button>
          <button type="button" class="${B}" data-strip-do="down" aria-keyshortcuts="Alt+ArrowDown">Move down</button>
          <button type="button" class="${B}" data-strip-do="remove">Remove</button>
          <button type="button" class="${B}" data-strip-do="plain" data-tip="Rewrite the lane as period 0.5, one character per half step" hidden>Convert to plain</button>
          <span class="td-strip-props">
            <label class="form-check"><input class="form-check-input" type="checkbox" data-strip="clock"> Clock</label>
            <input data-float="Period" class="form-control form-control-sm" type="number" min="0.25" max="8" step="0.25" data-strip="period">
            <input data-float="Phase" class="form-control form-control-sm" type="number" step="0.05" data-strip="phase">
            <input data-float="Group" class="form-control form-control-sm" data-strip="group" autocomplete="off">
            <input data-float="Delay" class="form-control form-control-sm" type="number" step="0.05" data-strip="delay">
            <label class="form-check"><input class="form-check-input" type="checkbox" data-strip="hidden"> Hide wave</label>
            <label class="form-check"><input class="form-check-input" type="checkbox" data-strip="hideName"> Hide name</label>
          </span>
        </div>`;
const arrowStrip = (B) => `<div class="td-strip td-strip-arrow" role="group" aria-label="Arrow options" hidden>
          <span>Arrow ${sel("Arrow", { "data-arrow": "edge" })}</span>
          <span>Shape ${sel("Shape", { "data-arrow": "shape" })}</span>
          <label>Label <input class="form-control form-control-sm" data-arrow="label" autocomplete="off" spellcheck="false"></label>
          <button type="button" class="${B}" data-arrow-do="remove" aria-keyshortcuts="Delete">Remove</button>
        </div>`;
const canvasLayer = `<div class="td-canvas-wrap"><div class="td-drawing"></div><div class="td-canvas" role="grid" tabindex="0" aria-label="Timing diagram editor"><div class="td-canvas-focus" aria-hidden="true"></div><div class="td-canvas-rows" role="rowgroup"></div></div></div>`;

const bandFields = () => ["head", "foot"].map((b) => `<fieldset class="td-band"><legend class="label-mono">${b === "head" ? "Title above the signals (head)" : "Title below the signals (foot)"}</legend>
            <label class="form-label">Text <input class="form-control form-control-sm" data-band="${b}" data-key="text"></label>
            <label class="form-label">Number the step edges, starting at <input class="form-control form-control-sm" type="number" data-band="${b}" data-key="tick" placeholder="0" data-tip="Blank: no step-edge numbers. Starts at 0 unless you type another number."></label>
            <label class="form-check"><input class="form-check-input" type="checkbox" data-band="${b}" data-key="tock"> <span class="form-check-label">Number the steps themselves (1, 2, 3, …)</span></label>
            <input data-float="Number every" class="form-control form-control-sm" type="number" min="0" step="any" data-band="${b}" data-key="every"></fieldset>`).join("");

const sizeFields = (B, showFit = false) => `<fieldset class="td-band"><legend class="label-mono">Size</legend>
            <input data-float="Width (px)" class="form-control form-control-sm" type="number" min="100" max="4000" step="10" data-size="w">
            <input data-float="Height (px)" class="form-control form-control-sm" type="number" min="40" max="4000" step="10" data-size="h">
            ${showFit ? '<label class="form-check"><input class="form-check-input" type="checkbox" data-size="lockAspect"> <span class="form-check-label">Lock aspect ratio</span></label>' : ""}
            <div class="fe-theme-buttons"><button type="button" class="${B}" data-do="natural">Natural size</button>${showFit ? `<button type="button" class="${B}" data-do="fit">Fit</button>` : ""}</div>
            </fieldset>`;
const credit = `<p class="fe-hint td-credit">Source format based on <a href="https://wavedrom.com">WaveDrom</a>. The drawing is this site's own code.</p>`;

/** STAB2: a file command in the top rail's right group: `top` is its place there (top-rail.js TOP_RIGHT). */
const fileButton = (B, act, top, name, tip, icon) => `<button type="button" class="${B}" data-do="${act}" data-top="${top}" aria-label="${name}" data-tip="${tip}"><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${icon}</svg></button>`;

/** SHELL2.9: the page as a createShell spec. */
export const pageSpec = (B) => ({
  label: "Timing Diagram",
  groups: [
    { label: "File", html: `
        ${fileButton(B, "new", "new", "New", "Start over: clears the diagram and the figure", ICONS.new)}
        ${fileButton(B, "export-png", "exportpng", "Export PNG", "Export PNG at 300 dpi", ICONS.png)}
        ${fileButton(B, "steps-export", "exportsteps", "Export steps", "Export steps: one SVG and one PNG per step, each with its step marked", ICONS.navframes)}
        <button type="button" class="${B} fe-export" data-do="export" data-top="export" aria-label="Export SVG" data-tip="Export SVG">Export</button>` },
    { label: "View", html: viewTabs(B) },
    { label: "Cycles", html: `<span class="td-barframes td-frames" hidden><span>Cycle ${sel("Cycle", { "data-do": "frame" })}</span><button type="button" class="${B}" data-do="frames-export">Export cycles</button></span>` },
  ],
  panes: [
    { title: "Appearance", cls: "fe-pane td-side-look", views: ["timing"], html: lookControls(B) },
    { title: "Slide", cls: "fe-pane", views: ["timing"], html: `<div class="td-pad"><div class="fe-theme-buttons"><button type="button" class="${B}" data-do="fit-slide" data-tip="Size the diagram to the timing region of the Workbench's slide">Fit to slide</button></div></div>` },
    { title: "About", cls: "fe-pane", views: ["timing"], html: `<div class="td-pad">${credit}</div>` },
  ],
  resizer: "", openable: true, inputs: `<input type="file" accept=".json,application/json" data-do="open" aria-label="Open circuit" hidden>`,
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
  if (openButton) { openButton.setAttribute("aria-label", "Open circuit"); openButton.setAttribute("data-tip", "Open circuit"); }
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
          <summary class="label-mono">Appearance</summary>
          <div class="td-view-look-controls">
            ${sizeFields(B, true)}
            <div class="td-pad"><div class="fe-theme-buttons"><button type="button" class="${B}" data-do="fit-slide" data-tip="Size the diagram to the timing region of the Workbench's slide">Fit to slide</button></div></div>
            ${bandFields()}
            <fieldset class="td-band"><legend class="label-mono">Edges</legend>
              <div class="td-presets" role="group" aria-label="Edge style">
                <button type="button" class="td-preset" data-slant="5" aria-pressed="true" data-tip="WaveDrom's look: edges lean"><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 13 H12 L16 3 H26 L30 13 H38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>Slanted</span></button>
                <button type="button" class="td-preset" data-slant="0" aria-pressed="false" data-tip="Textbook look: vertical edges"><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 13 H14 V3 H26 V13 H38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>Square</span></button>
              </div>
              <input data-float="Edge lean (px)" class="form-control form-control-sm" type="number" min="0" max="12" step="0.5" data-look="slant">
              <input data-float="Step width" class="form-control form-control-sm" type="number" min="0.25" max="8" step="0.25" data-size="hscale">
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono">Text and signal lines</legend>
              <label class="form-check"><input class="form-check-input" type="checkbox" data-look="showNames"> <span class="form-check-label">Show net names</span></label>
              ${textSizeFields()}
              <input data-float="Line width (px)" class="form-control form-control-sm" type="number" min="0.5" max="4" step="0.1" data-look="lineWidth">
              <label class="form-label">Signal line colour <input class="form-control form-control-color" type="color" data-look="signalLineColour"></label>
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono" data-tip="Colours for waveform data values 3 through 9.">Data colours</legend>
              <div class="td-colour-grid">${Array.from({ length: 7 }, (_, i) => `<label>Data ${i + 3}<input class="form-control form-control-color" type="color" data-look="dataColour" data-colour-index="${i}" aria-label="Colour for data signal ${i + 3}"></label>`).join("")}</div>
              <button type="button" class="${B}" data-do="reset-look-colours">Use theme colours</button>
              <button type="button" class="${B}" data-do="reset-look">Reset look</button>
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono">Arrow styling</legend>
              <input data-float="Arrow line width (px)" class="form-control form-control-sm" type="number" min="0.25" max="4" step="0.05" data-look="edgeLineWidth">
              <input data-float="Arrowhead size (px)" class="form-control form-control-sm" type="number" min="2" max="32" step="0.5" data-look="arrowHeadSize">
              <div class="td-arrow-types">${[["straight", "Straight"], ["curved", "Curved"], ["square", "Square"]].map(([type, label]) => `
                <fieldset class="td-band"><legend class="label-mono">${label} arrows</legend>
                  <label class="form-label">Arrow colour <input class="form-control form-control-color" type="color" data-look="edgeColour" data-edge-type="${type}"></label>
                  <label class="form-check"><input class="form-check-input" type="checkbox" data-look="edgeDotted" data-edge-type="${type}"> <span class="form-check-label">Dotted line</span></label>
                </fieldset>`).join("")}</div>
            </fieldset>
          </div>
        </details>`;


// externalControls: the Look and Size controls are in the host's sidebar (dockSettings). viewTabsOutside: the host's bar holds Diagram and Source.
export const dockShell = (B, externalControls = false, viewTabsOutside = false) => `
    <div hidden><p class="td-status"></p><span class="td-frames">${sel("Cycle", { "data-do": "frame" })}<button type="button" data-do="frames-export"></button></span><input type="file" data-do="open"></div>
    <div class="td-center">${views(B, { tabs: !viewTabsOutside, look: !externalControls, dock: true })}</div>`;
