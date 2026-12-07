// The timing tool's two layouts. Both carry the same hooks (classes, data-do, data-size), so app.js drives either one.
// pageShell: the standalone Timing Diagram page (the Workbench's shell, editor.css). dockShell: the pane docked in the
// Workbench. In both, the middle is two swappable views: Diagram (the drawing, and in the beta the only editor) and WaveDrom source; the standalone page and non-beta dock keep the Edit step grid.

const textSizeFields = () => `
              <label class="form-label">Text size (px) <input class="form-control form-control-sm" type="number" min="8" max="64" step="1" data-look="fontSize"></label>
              <label class="form-label">Signal name size (px) <input class="form-control form-control-sm" type="number" min="8" max="64" step="1" data-look="signalNameSize"></label>
              <label class="form-label">Arrow label size (px) <input class="form-control form-control-sm" type="number" min="6" max="64" step="any" data-look="arrowLabelSize"></label>
              <label class="form-label">Tick label size (px) <input class="form-control form-control-sm" type="number" min="6" max="64" step="any" data-look="tickSize"></label>
              <label class="form-label">Data label size (px) <input class="form-control form-control-sm" type="number" min="6" max="64" step="any" data-look="dataSize"></label>
              <label class="form-label">Image size (%) <input class="form-control form-control-sm" type="number" min="25" max="400" step="5" data-look="imageScale"></label>
              <label class="form-check"><input class="form-check-input" type="checkbox" data-look="grid"> <span class="form-check-label">Grid line at each tick</span></label>`;

const views = (B, sizeInLook = false, betaFeatures = false, externalControls = false) => `
      <div class="td-tabs" role="tablist" aria-label="View">
        ${betaFeatures ? "" : `<button type="button" class="${B}" role="tab" data-view="edit" aria-selected="true">Edit</button>`}
        <button type="button" class="${B}" role="tab" data-view="diagram" aria-selected="${betaFeatures}">Diagram</button>
        <button type="button" class="${B}" role="tab" data-view="source" aria-selected="false" title="${betaFeatures ? "Save or copy the WaveDrom source, or paste one in" : "The diagram as WaveDrom source: copy it out, or paste one in"}">${betaFeatures ? "Source" : "WaveDrom source"}</button>
        ${betaFeatures ? `<button type="button" class="${B}" role="tab" data-view="truth" aria-selected="false">Truth table</button>` : ""}
      </div>
      ${betaFeatures ? "" : `<div class="td-edit" role="tabpanel" aria-label="Edit the diagram">
        <div class="td-subtabs" role="tablist" aria-label="What to edit">
          <button type="button" role="tab" data-sub-tab="signals" aria-selected="true"><b>1</b> Signals</button>
          <button type="button" role="tab" data-sub-tab="arrows" aria-selected="false"><b>2</b> Arrows</button>
          <button type="button" role="tab" data-sub-tab="title" aria-selected="false"><b>3</b> Title and ticks</button>
          ${betaFeatures ? "" : '<button type="button" role="tab" data-sub-tab="look" aria-selected="false"><b>4</b> Look</button>'}
        </div>
        <section class="td-sub" data-sub="signals">
          ${betaFeatures ? "" : '<p class="td-help">Add the signals, then click the steps to set them.</p>'}
          ${betaFeatures ? '<label class="form-check"><input class="form-check-input" type="checkbox" data-logic-calculation> <span class="form-check-label">Calculate schematic logic levels</span></label><div class="td-addbar"><button type="button" class="td-chip" data-do="calculate-timing">Calculate timing from schematic</button></div>' : ""}
          <div class="td-addbar"><span class="label-mono">Add a node</span><span class="td-chips"></span><button type="button" class="td-chip" data-do="add-all">All</button><button type="button" class="td-chip" data-do="add-custom">Other…</button><button type="button" class="td-chip" data-do="add-spacer" title="An empty lane between signals">Spacer</button></div>
          <p class="td-flag" role="status"></p>
          <div class="td-brushes" role="toolbar" aria-label="What a click on a step sets"></div>
          <div class="td-grid"></div>
          <div class="td-stepsbar"><span class="label-mono">Steps</span><button type="button" class="${B}" data-do="steps-" aria-label="Fewer steps" title="Remove the last step">−</button><span class="td-nsteps"></span><button type="button" class="${B}" data-do="steps+" aria-label="More steps" title="Add a step">+</button>
            ${betaFeatures ? "" : '<span class="fe-hint">Right-click goes back through the cycle. Shift-click holds the step before. Double-click a data step to label it. ⚙ on a signal: period, phase, group, clock.</span>'}</div>
        </section>
        <section class="td-sub" data-sub="arrows" hidden>
          ${betaFeatures ? "" : '<p class="td-help">An arrow joins two nodes: the time from one event to another, such as a setup or a propagation delay.</p><ol class="td-steps-help"><li>In <b>Signals</b>, pick the <b>• node</b> brush and click a step on one signal, then a step on another. Each gets a letter.</li><li>Add an arrow here, choose its two nodes and its shape, and label it.</li></ol><div class="fe-theme-buttons"><button type="button" class="' + B + '" data-do="place-nodes" title="Place the nodes used to draw an arrow">Go place nodes</button></div>'}
          <div class="td-edges"></div>
        </section>
        <section class="td-sub" data-sub="title" hidden>
          ${betaFeatures ? "" : '<p class="td-help">A title above or below the signals, and numbers along the steps.</p>'}
          <div class="td-bands">${bandFields()}</div>
        </section>
        ${betaFeatures ? "" : `<section class="td-sub" data-sub="look" hidden>
          <p class="td-help">How the waveforms are drawn. These are saved with the diagram.</p>
          <fieldset class="td-band"><legend class="label-mono">Edges</legend>
            <div class="td-presets" role="group" aria-label="Edge style">
              <button type="button" class="td-preset" data-slant="5" aria-pressed="true" title="WaveDrom's look: edges lean"><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 13 H12 L16 3 H26 L30 13 H38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>Slanted</span></button>
              <button type="button" class="td-preset" data-slant="0" aria-pressed="false" title="Textbook look: vertical edges"><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 13 H14 V3 H26 V13 H38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>Square</span></button>
            </div>
            <label class="form-label">Lean of an edge (px, 0 to 12) <input class="form-control form-control-sm" type="number" min="0" max="12" step="0.5" data-look="slant"></label>
          </fieldset>
          ${sizeInLook ? sizeFields(B, betaFeatures) : ""}
          <fieldset class="td-band"><legend class="label-mono">Text and grid</legend>${textSizeFields()}
          </fieldset>
          <fieldset class="td-band"><legend class="label-mono">Spacing</legend>
            <label class="form-label">Step width (WaveDrom hscale) <input class="form-control form-control-sm" type="number" min="0.25" max="8" step="0.25" data-size="hscale"></label>
          </fieldset>
        </section>`}
      </div>`}
      <div class="td-view" role="tabpanel" aria-label="Diagram"${betaFeatures ? "" : " hidden"}>
        ${betaFeatures ? canvasBar(B) + circuitRow(B) + canvasStrip(B) + arrowStrip(B) : ""}
        <div id="WaveDrom_Display_0">${betaFeatures ? canvasLayer : ""}</div>
        ${betaFeatures && !externalControls ? `<button type="button" class="td-view-split" role="separator" aria-label="Resize diagram and look controls" aria-orientation="horizontal" aria-valuemin="80" aria-valuenow="180" aria-valuemax="400" data-look-split></button>
          <details class="td-view-look"><summary>Look and size</summary>
          <div class="td-view-look-controls">
            <fieldset class="td-band"><legend class="label-mono">Edges</legend>
              <div class="td-presets" role="group" aria-label="Edge style">
                <button type="button" class="td-preset" data-slant="5" aria-pressed="true" title="WaveDrom's look: edges lean"><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 13 H12 L16 3 H26 L30 13 H38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>Slanted</span></button>
                <button type="button" class="td-preset" data-slant="0" aria-pressed="false" title="Textbook look: vertical edges"><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 13 H14 V3 H26 V13 H38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>Square</span></button>
              </div>
              <label class="form-label">Lean of an edge (px, 0 to 12) <input class="form-control form-control-sm" type="number" min="0" max="12" step="0.5" data-look="slant"></label>
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono">Text and lines</legend>
              <label class="form-check"><input class="form-check-input" type="checkbox" data-look="showNames"> <span class="form-check-label">Show net names</span></label>
              ${textSizeFields()}
              <label class="form-label">Line width (px) <input class="form-control form-control-sm" type="number" min="0.5" max="4" step="0.1" data-look="lineWidth"></label>
              <label class="form-label">Signal line colour <input class="form-control form-control-color" type="color" data-look="signalLineColour"></label>
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono">Data-signal colours</legend>
              <p class="fe-hint">Waveform data values 3 through 9.</p>
              <div class="td-colour-grid">${Array.from({ length: 7 }, (_, i) => `<label>Data ${i + 3}<input class="form-control form-control-color" type="color" data-look="dataColour" data-colour-index="${i}" aria-label="Colour for data signal ${i + 3}"></label>`).join("")}</div>
              <button type="button" class="${B}" data-do="reset-look-colours">Use theme colours</button>
              <button type="button" class="${B}" data-do="reset-look">Reset look to defaults</button>
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono">Arrow styling</legend>
              <label class="form-label">Arrow line width (px) <input class="form-control form-control-sm" type="number" min="0.25" max="4" step="0.05" data-look="edgeLineWidth"></label>
              <label class="form-label">Arrowhead size (px) <input class="form-control form-control-sm" type="number" min="2" max="32" step="0.5" data-look="arrowHeadSize"></label>
              <div class="td-arrow-types">${[["straight", "Straight"], ["curved", "Curved"], ["square", "Square"]].map(([type, label]) => `
                <fieldset class="td-band"><legend class="label-mono">${label} arrows</legend>
                  <label class="form-label">Arrow colour <input class="form-control form-control-color" type="color" data-look="edgeColour" data-edge-type="${type}"></label>
                  <label class="form-check"><input class="form-check-input" type="checkbox" data-look="edgeDotted" data-edge-type="${type}"> <span class="form-check-label">Dotted line</span></label>
                </fieldset>`).join("")}</div>
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono">Spacing</legend>
              <label class="form-label">Step width (WaveDrom hscale) <input class="form-control form-control-sm" type="number" min="0.25" max="8" step="0.25" data-size="hscale"></label>
            </fieldset>
            ${sizeFields(B, betaFeatures)}
          </div>
        </details>` : ""}
      </div>
      <div class="td-source" role="tabpanel" aria-label="WaveDrom source" hidden>
        ${betaFeatures ? '<div class="td-code-editor"><pre class="td-line-numbers" aria-hidden="true">1</pre><textarea class="form-control td-srctext" spellcheck="false" autocomplete="off" autocapitalize="off" wrap="off" aria-label="WaveDrom source"></textarea></div>' : '<textarea class="form-control td-srctext" spellcheck="false" aria-label="WaveDrom source"></textarea>'}
        <div class="fe-theme-buttons"><button type="button" class="${B}" data-do="src-apply">Use this source</button>${betaFeatures ? `<button type="button" class="${B}" data-do="src-upload">Upload source</button><input class="td-source-file" type="file" accept=".json,application/json" hidden><button type="button" class="${B}" data-do="src-clear">Clear</button><button type="button" class="${B}" data-do="src-save">Save source</button>` : ""}<button type="button" class="${B}" data-do="src-copy">Copy</button>${betaFeatures ? "" : '<span class="fe-hint">Any WaveDrom diagram: paste one in and press Use this source.</span>'}</div>
      </div>
      ${betaFeatures ? `<div class="td-truth" role="tabpanel" aria-label="Truth table to timing diagram" hidden>
        <label class="form-label">Table source <select class="form-select form-select-sm" data-truth-mode><option value="circuit">Schematic nets</option><option value="arbitrary">Arbitrary inputs and outputs</option></select></label>
        <div class="td-truth-fields">
          <label class="form-label">Input ports<input class="form-control form-control-sm" data-truth-inputs list="td-truth-ports" placeholder="A, B, Cin"></label>
          <label class="form-label">Output nets<input class="form-control form-control-sm" data-truth-outputs list="td-truth-ports" placeholder="S, Cout"></label>
          <datalist id="td-truth-ports"></datalist>
        </div>
        <div class="td-truth-grid" data-truth-grid></div>
        <details><summary>CSV or tab-separated source</summary><label class="form-label">Truth table source<textarea class="form-control td-truth-input" data-truth-table spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="A,B,Cin,S,Cout&#10;0,0,0,0,0" aria-label="Editable truth table"></textarea></label></details>
        <div class="fe-theme-buttons td-truth-actions" role="group" aria-label="Truth table actions">
          <button type="button" class="${B}" data-truth-action="create">Generate empty table</button>
          <button type="button" class="${B}" data-truth-action="generate">Autofill values</button>
          <button type="button" class="${B}" data-truth-action="check">Check table against circuit</button>
        </div>
        <label class="form-label">LaTeX table<textarea class="form-control td-truth-latex" data-truth-latex readonly spellcheck="false" aria-label="Generated LaTeX table"></textarea></label>
        <p class="fe-hint td-truth-latex-status" data-truth-latex-status role="status" aria-live="polite"></p>
        <div class="fe-theme-buttons td-truth-actions" role="group" aria-label="LaTeX table actions">
          <button type="button" class="${B}" data-truth-action="save-copy">Save a copy</button>
          <button type="button" class="${B}" data-truth-action="export-copy">Export .tex</button>
        </div>
        <div class="td-truth-results" role="status" aria-live="polite"></div>
      </div>` : ""}
      </div>`;

// E3.2 (beta): the drawn diagram is the editor. The grid is an overlay after the drawing, never inside its SVG, so exports
// are unchanged; canvas.js fills it with one row per lane and one cell per step and moves the focus box.
// E3.3: + Signal opens a menu of the circuit's nodes (Other… shows the name field beside it); the strip shows the options
// of the lane chosen (a name clicked, or the lane of the focused step), so nothing about a lane needs the Edit tab.
const canvasBar = (B) => `<div class="td-canvas-bar" role="toolbar" aria-label="Edit the diagram">
          <button type="button" class="${B}" data-do="undo" aria-keyshortcuts="Control+Z" title="Undo (Ctrl+Z)">Undo</button>
          <button type="button" class="${B}" data-do="redo" aria-keyshortcuts="Control+Y Control+Shift+Z" title="Redo (Ctrl+Y)">Redo</button>
          <button type="button" class="${B}" data-signal-menu aria-haspopup="menu" aria-expanded="false">+ Signal</button>
          <button type="button" class="${B}" data-do="add-step" aria-keyshortcuts="Control+Insert" title="Add a step at the chosen step (Ctrl+Insert)">Add step</button>
          <button type="button" class="${B}" data-do="remove-step" aria-keyshortcuts="Control+Delete" title="Remove the chosen step (Ctrl+Delete)">Remove step</button>
          <button type="button" class="${B}" data-do="arrow" aria-pressed="false" aria-keyshortcuts="A" title="Draw an arrow: drag from one step to another (A)">Arrow</button>
          <input class="form-control form-control-sm td-add-name" data-signal-name aria-label="Name of the signal" autocomplete="off" spellcheck="false" hidden>
          <span class="fe-hint td-canvas-hint">Click a step to change it, drag along a signal to paint, drag a change to move it, right-click to pick any level.</span>
        </div>`;
// E3.5: the Edit tab is gone in the beta, so what only it held lives in the Diagram view: the schematic's logic levels and the
// "Not in the circuit" warning (the Workbench reads these by their data attributes), and the title and ticks bands.
const circuitRow = (B) => `<div class="td-extras">
          <div class="td-circuit" role="group" aria-label="Schematic">
            <label class="form-check"><input class="form-check-input" type="checkbox" data-logic-calculation> <span class="form-check-label">Calculate schematic logic levels</span></label>
            <button type="button" class="${B}" data-do="calculate-timing">Calculate timing from schematic</button>
          </div>
          <details class="td-titles"><summary class="label-mono">Title and ticks</summary><div class="td-bands">${bandFields()}</div></details>
          <p class="td-flag" role="status"></p>
        </div>`;
const canvasStrip = (B) => `<div class="td-strip" role="group" aria-label="Signal options" hidden>
          <label class="td-strip-lane">Signal <select class="form-select form-select-sm" data-strip="lane"></select></label>
          <button type="button" class="${B}" data-strip-do="rename" aria-keyshortcuts="F2">Rename</button>
          <button type="button" class="${B}" data-strip-do="label" aria-keyshortcuts="Enter" hidden>Label</button>
          <button type="button" class="${B}" data-strip-do="up" aria-keyshortcuts="Alt+ArrowUp">Move up</button>
          <button type="button" class="${B}" data-strip-do="down" aria-keyshortcuts="Alt+ArrowDown">Move down</button>
          <button type="button" class="${B}" data-strip-do="remove">Remove</button>
          <span class="td-strip-props">
            <label class="form-check"><input class="form-check-input" type="checkbox" data-strip="clock"> Clock</label>
            <label>Period <input class="form-control form-control-sm" type="number" min="0.25" max="8" step="0.25" data-strip="period"></label>
            <label>Phase <input class="form-control form-control-sm" type="number" step="0.05" data-strip="phase"></label>
            <label>Group <input class="form-control form-control-sm" data-strip="group" placeholder="none" autocomplete="off"></label>
            <label>Delay <input class="form-control form-control-sm" type="number" step="0.05" data-strip="delay"></label>
            <label class="form-check"><input class="form-check-input" type="checkbox" data-strip="hidden"> Hide wave</label>
            <label class="form-check"><input class="form-check-input" type="checkbox" data-strip="hideName"> Hide name</label>
          </span>
        </div>`;
const arrowStrip = (B) => `<div class="td-strip td-strip-arrow" role="group" aria-label="Arrow options" hidden>
          <label>Arrow <select class="form-select form-select-sm" data-arrow="edge"></select></label>
          <label>Shape <select class="form-select form-select-sm" data-arrow="shape"></select></label>
          <label>Label <input class="form-control form-control-sm" data-arrow="label" autocomplete="off" spellcheck="false"></label>
          <button type="button" class="${B}" data-arrow-do="remove" aria-keyshortcuts="Delete">Remove</button>
        </div>`;
const canvasLayer = `<div class="td-canvas-wrap"><div class="td-drawing"></div><div class="td-canvas" role="grid" tabindex="0" aria-label="Timing diagram editor"><div class="td-canvas-focus" aria-hidden="true"></div><div class="td-canvas-rows" role="rowgroup"></div></div></div>`;

const bandFields = () => ["head", "foot"].map((b) => `<fieldset class="td-band"><legend class="label-mono">${b === "head" ? "Title above the signals (head)" : "Title below the signals (foot)"}</legend>
            <label class="form-label">Text <input class="form-control form-control-sm" data-band="${b}" data-key="text"></label>
            <label class="form-label">Number the step edges, starting at <input class="form-control form-control-sm" type="number" data-band="${b}" data-key="tick" placeholder="off"></label>
            <label class="form-check"><input class="form-check-input" type="checkbox" data-band="${b}" data-key="tock"> <span class="form-check-label">Number the steps themselves (1, 2, 3, …)</span></label>
            <label class="form-label">Number every <input class="form-control form-control-sm" type="number" min="1" step="1" data-band="${b}" data-key="every"></label></fieldset>`).join("");

const sizeFields = (B, showFit = false) => `<fieldset class="td-band"><legend class="label-mono">Size</legend>
            <label class="form-label">Width (px) <input class="form-control form-control-sm" type="number" min="100" max="4000" step="10" data-size="w"></label>
            <label class="form-label">Height (px) <input class="form-control form-control-sm" type="number" min="40" max="4000" step="10" data-size="h"></label>
            ${showFit ? '<label class="form-check"><input class="form-check-input" type="checkbox" data-size="lockAspect"> <span class="form-check-label">Lock aspect ratio</span></label>' : ""}
            <div class="fe-theme-buttons"><button type="button" class="${B}" data-do="natural">Natural size</button>${showFit ? `<button type="button" class="${B}" data-do="fit">Fit</button>` : ""}</div>
            </fieldset>`;
const sizePane = (B) => `
        <details class="fe-pane"><summary class="label-mono">Export size</summary><div class="td-pad">
          <label class="form-label">Width (px) <input class="form-control form-control-sm" type="number" min="100" max="4000" step="10" data-size="w"></label>
          <label class="form-label">Height (px) <input class="form-control form-control-sm" type="number" min="40" max="4000" step="10" data-size="h"></label>
          <div class="fe-theme-buttons"><button type="button" class="${B}" data-do="natural">Natural size</button></div>
        </div></details>`;
const framesPane = (B) => `
        <details class="fe-pane td-frames" open hidden><summary class="label-mono">Frames</summary><div class="td-pad"><label class="form-label">Frame <select class="form-select form-select-sm" data-do="frame"></select></label><div class="fe-theme-buttons"><button type="button" class="${B}" data-do="frames-export">Export frames</button></div></div></details>`;
const credit = `<p class="fe-hint td-credit">Source format based on <a href="https://wavedrom.com">WaveDrom</a>. The drawing is this site's own code.</p>`;

export const pageShell = (B) => `
    <div class="fe-toolbar">
      <div class="fe-group">
        <button type="button" class="${B}" data-do="new" title="Start over: clears the diagram and the figure">New</button>
        <button type="button" class="${B}" data-do="export">Export SVG</button>
        <button type="button" class="${B}" data-do="export-png" title="PNG at 300 dpi">Export PNG</button>
        <label class="${B} td-file">Open circuit…<input type="file" accept=".json,application/json" data-do="open" hidden></label>
      </div>
    </div>
    <div class="fe-palette">${sizePane(B)}${framesPane(B)}</div>
    <main class="td-center">${views(B)}</main>
    <div class="fe-side">
      <details class="fe-pane" open>
        <summary class="label-mono">Slide</summary>
        <div class="td-pad">
          <div class="fe-theme-buttons"><button type="button" class="${B}" data-do="fit-slide" title="Size the diagram to the timing region of the Workbench's slide">Fit to slide</button></div>
        </div>
      </details>
      <details class="fe-pane" open><summary class="label-mono">About</summary><div class="td-pad">${credit}</div></details>
    </div>
    <p class="fe-status td-status" role="status" aria-live="polite"></p>`;

export const dockSettings = (B) => `
        <details class="fe-pane td-side-look" data-views="timing">
          <summary class="label-mono">Look</summary>
          <div class="td-view-look-controls">
            <fieldset class="td-band"><legend class="label-mono">Edges</legend>
              <div class="td-presets" role="group" aria-label="Edge style">
                <button type="button" class="td-preset" data-slant="5" aria-pressed="true" title="WaveDrom's look: edges lean"><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 13 H12 L16 3 H26 L30 13 H38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>Slanted</span></button>
                <button type="button" class="td-preset" data-slant="0" aria-pressed="false" title="Textbook look: vertical edges"><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 13 H14 V3 H26 V13 H38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>Square</span></button>
              </div>
              <label class="form-label">Edge lean (px) <input class="form-control form-control-sm" type="number" min="0" max="12" step="0.5" data-look="slant"></label>
              <label class="form-label">Step width <input class="form-control form-control-sm" type="number" min="0.25" max="8" step="0.25" data-size="hscale"></label>
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono">Text and signal lines</legend>
              <label class="form-check"><input class="form-check-input" type="checkbox" data-look="showNames"> <span class="form-check-label">Show net names</span></label>
              ${textSizeFields()}
              <label class="form-label">Line width (px) <input class="form-control form-control-sm" type="number" min="0.5" max="4" step="0.1" data-look="lineWidth"></label>
              <label class="form-label">Signal line colour <input class="form-control form-control-color" type="color" data-look="signalLineColour"></label>
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono" title="Colours for waveform data values 3 through 9.">Data colours</legend>
              <div class="td-colour-grid">${Array.from({ length: 7 }, (_, i) => `<label>Data ${i + 3}<input class="form-control form-control-color" type="color" data-look="dataColour" data-colour-index="${i}" aria-label="Colour for data signal ${i + 3}"></label>`).join("")}</div>
              <button type="button" class="${B}" data-do="reset-look-colours">Use theme colours</button>
              <button type="button" class="${B}" data-do="reset-look">Reset look</button>
            </fieldset>
            <fieldset class="td-band"><legend class="label-mono">Arrow styling</legend>
              <label class="form-label">Arrow line width (px) <input class="form-control form-control-sm" type="number" min="0.25" max="4" step="0.05" data-look="edgeLineWidth"></label>
              <label class="form-label">Arrowhead size (px) <input class="form-control form-control-sm" type="number" min="2" max="32" step="0.5" data-look="arrowHeadSize"></label>
              <div class="td-arrow-types">${[["straight", "Straight"], ["curved", "Curved"], ["square", "Square"]].map(([type, label]) => `
                <fieldset class="td-band"><legend class="label-mono">${label} arrows</legend>
                  <label class="form-label">Arrow colour <input class="form-control form-control-color" type="color" data-look="edgeColour" data-edge-type="${type}"></label>
                  <label class="form-check"><input class="form-check-input" type="checkbox" data-look="edgeDotted" data-edge-type="${type}"> <span class="form-check-label">Dotted line</span></label>
                </fieldset>`).join("")}</div>
            </fieldset>
          </div>
        </details>
        <details class="fe-pane td-side-size" data-views="timing">
          <summary class="label-mono">Size</summary>
          ${sizeFields(B, true)}
        </details>`;

export const dockShell = (B, betaFeatures = false, externalControls = false) => `
    <div hidden><p class="td-status"></p><span class="td-frames"><select data-do="frame"></select><button type="button" data-do="frames-export"></button></span><input type="file" data-do="open"></div>
    <div class="td-center">${views(B, true, betaFeatures, externalControls)}</div>`;
