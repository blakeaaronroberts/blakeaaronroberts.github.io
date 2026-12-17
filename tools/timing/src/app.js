// The timing tool, one module for both places: the standalone Timing Diagram page and the pane docked in the Workbench
// (F18). Three swappable views: Edit, a step editor that exposes every WaveDrom feature without typing source; Diagram,
// our own vector drawing (draw.js); and WaveDrom source, to copy a diagram out or paste one in. Signals are added from the circuit's nodes, which follow the Workbench live.
import { cutLinks } from "../../shared/src/embed.js";
import { lifetime } from "../../shared/src/editor/lifetime.js";
import { setTheme } from "../../shared/src/theme.js";
import { parseSource, tidy, waveText } from "./wave.js";
import { drawTiming, naturalSize, lanesOf, stepsOf } from "./draw.js";
import { stepLevels } from "./steplevels.js";
import { fitSize, fitScale } from "./fit.js";
import { nodesOf, unknownNames, framesIn } from "./nodes.js";
import { editorDataOf } from "../../schematic-editor/src/index.js";
import { addEdge, addSignal, addSpacer, setLevelsAt, arrowHeadColourOf, arrowHeadSizeOf, arrowLabelSizeOf, cellsOf, charCount, dataAt, dataColoursOf, EDGE_OPS, edgeLineColourOf, edgeLineWidthOf, edgeStyleOf, edgeStylesFor, edgesOf, empty, fromWaveDrom, isCalculatedCell, isClock, LABEL, lineWidthOf, moveSignal, nextLetter, nextValue, nodeLetters, removeEdge, removeSignal, resetTimingColours, resetTimingLook, setArrowHeadSize, setArrowLabelSize, dataSizeOf, headSizeOf, footSizeOf, setHeadSize, setFootSize, setTextColour, textColourOf, gridOf, imageScaleOf, setDataSize, setGrid, setImageScale, setTickSize, tickSizeOf, setBand, setTickAbove, tickAboveOf, setCalculatedLevels, setCell, setClock, setDataColour, setDelay, setEdge, setEdgeLineWidth, setEdgeStyle, setHscale, setLineWidth, setNode, setProp, setShowNames, setSignalLineColour, setSignalNameSize, setSlant, setSteps, setTextSize, showNamesOf, signalLineColourOf, signalNameSizeOf, slantOf, stepCount, textSizeOf, toWaveDrom, WAVE } from "./model.js";
import { attachProjectName } from "../../shared/src/shell.js";
import { dockSettings, dockShell, mountPage, viewTabs } from "./shell.js";
import { fromTrace } from "./trace.js";
import { mountCanvas } from "./canvas.js";
import { createHistory, linkHistory } from "../../shared/src/history.js";
import { stepExportPlan, stepCaption, withStepCaption, untypesetLabels } from "./stepexport.js";
import { startFrame } from "../../shared/src/frame.js";
import { mountOutputActions, outputFileName } from "../../shared/src/output-actions.js";
import { watchTheme } from "./themewatch.js";
import { hydrateSelects, uiSelectHtml } from "../../shared/src/editor/ui-select.js";
import { iconSvg } from "../../shared/src/icons.js";


const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable: the page still works */ } },
};
const KEY = "timing-diagram/source";
const SEND_KEY = "timing-diagram/send";
const EDITOR_KEY = "figure-editor/autosave";   // read only; the Workbench writes it
const CLOCK = /^(clk|clock|ck|phi\d?)$/i;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function mount(root, {
  docked = false, onSend = null, onStatus = null, onChange = null, onFrameChange = null, betaFeatures = true,
  // TM4: viewTabsRoot is the host bar that holds the Diagram and Source tabs
  controlsRoot = null, viewTabsRoot = null, storageKey = KEY, sendKey = SEND_KEY, editorKey: figureKey = EDITOR_KEY,
  siteLinks = true,   // SHELL2.6: false in an embed: no link out, and the Workbench's figure is neither read nor cleared
  mergeConnectedNodes = false, allowTexSignalNames = false, typesetSignalNames = null, texSignalName = null,
  signalLabel = null, onSignalLabel = null,   // W3: the label a signal is shown with (the host's), and saving an edit of it
  onLinkedUndo = null, onLinkedRedo = null,   // FX3: the host undoes or redoes the circuit side of a lane rename together with this pane's Undo or Redo
  onRenameNode = null,   // FX2: the host renames a circuit net (old, new) -> { ok } or { error }; a renamed lane that is a node goes through it
} = {}) {
  const editorKey = siteLinks ? figureKey : null;
  const life = lifetime();   // what the pane registers on window and document; destroy() gives it back
  root.classList.add(...(docked ? ["td-dock"] : ["td-page"]));   // standalone: the shared shell inside; docked: a pane inside the editor
  if (betaFeatures) root.classList.add("td-beta");
  if (!docked) startFrame();   // --ui-top: the standalone page sits below the navbar (shared/src/frame.js)
  const B = "btn btn-sm fe-btn";
  const externalControls = docked && betaFeatures && controlsRoot;
  const railKey = storageKey.replace(/source$/, "") + "rail";
  let page = null;
  if (docked) root.innerHTML = dockShell(B, !!externalControls, !!viewTabsRoot);
  else page = mountPage(root, B, { life, embed: !siteLinks, saved: store.get(railKey), save: (v) => store.set(railKey, v) });
  if (!siteLinks) cutLinks(root);
  if (!siteLinks) for (const b of [...root.querySelectorAll("[data-do=fit-slide]"), ...(controlsRoot?.querySelectorAll("[data-do=fit-slide]") ?? [])]) (b.closest("details:not(.td-side-size, .td-side-look)") ?? b).remove();
  page?.mountRail();
  const project = docked ? null : attachProjectName(root.querySelector(".fe-toolbar"), "Timing Diagram");
  const stem = () => project?.stem() ?? "timing-diagram";
  if (externalControls) controlsRoot.innerHTML = dockSettings(B);
  if (viewTabsRoot) viewTabsRoot.innerHTML = viewTabs(B);
  hydrateSelects(root, document); if (externalControls) hydrateSelects(controlsRoot, document);   // SEL2: the lists are live before canvas.js fills them
  const controlRoot = externalControls ? controlsRoot : root;
  const $ = (s) => root.querySelector(s) ?? controlRoot.querySelector(s);
  const $$ = (s) => [...new Set([...root.querySelectorAll(s), ...controlRoot.querySelectorAll(s)])];
  const listen = (type, handler) => {
    root.addEventListener(type, handler);
    if (externalControls) controlRoot.addEventListener(type, handler);
  };
  // E3.5: the beta has no Edit tab (the canvas is the editor); the Edit-only parts then write to nodes that are not in the page.
  const editing = !!root.querySelector(".td-edit");
  const status = $(".td-status"), view = $("#WaveDrom_Display_0"), grid = $(".td-grid") ?? document.createElement("div");
  const wIn = $("[data-size=w]"), hIn = $("[data-size=h]");
  const aspectLockIn = $("[data-size=lockAspect]");
  let lockedAspectRatio = null;
  const say = (msg, error = false) => { onStatus?.(msg, error); status.textContent = msg; if (error) status.setAttribute("data-error", ""); else status.removeAttribute("data-error"); };

  // ---- the model: the diagram as data, kept in this browser ----
  // Opens empty. The old sample diagram (clk, D, Q) that earlier versions saved by default is not brought back.
  const LEGACY = ["p.......", "0.1..0..", "x.1..0.."];
  let value = (() => {
    const r = parseSource(store.get(storageKey) ?? "");
    if (!r.ok) return empty();
    const waves = (r.value.signal ?? []).map((s) => s?.wave);
    return waves.length === 3 && waves.every((w, i) => w === LEGACY[i]) ? empty() : resetTimingLook(fromWaveDrom(r.value), { keepSizes: true });   // the look (colours, line weights; not sizes or grid) starts from the defaults on every load; the waves, arrows and signal options are kept
  })();
  if (store.get(storageKey) != null) store.set(storageKey, waveText(value));   // TM6: text an older version saved is rewritten as WaveDrom at once
  let natural = null, custom = false;   // custom: the reader set the size by hand
  let stepMark = null;   // T2.3: while exporting steps, the step to mark
  let nodes = [], frameNames = [], frame = -1, selectedNodes = new Set();
  const nameTypesets = new Map();
  let nameTypesetting = false;
  let brush = "cycle";                  // what a click on a step sets: "cycle", a wave character, or "node"
  const open = new Set();               // signals whose period, phase and group settings are shown
  // E3.2: every edit is one Undo step (the canvas, the Edit tab and the look controls alike); a load clears the history.
  // `record: false` is for the canvas, which records its own intents and gestures (commands.perform, history begin/end).
  const history = createHistory({ same: (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b) });
  const linked = linkHistory(history, { undo: () => onLinkedUndo?.(), redo: () => onLinkedRedo?.() });
  const commit = (next, msg, { record = true } = {}) => { if (record) history.record(value, next); value = next; store.set(storageKey, waveText(value)); render(); if (msg) say(msg); if (docked) { autoSend(); onChange?.(); } };
  const load = (next, msg) => { commit(next, msg, { record: false }); history.clear(); canvas?.update(); };
  let geometry = null;   // the drawing on screen, for the canvas's hit testing
  const canvas = betaFeatures ? mountCanvas(view.parentElement, {
    value: () => value, geometry: () => geometry, history, show: (next, msg, o) => commit(next, msg, o), say, nodes: () => nodes.map((nd) => nd.name), renameNode: onRenameNode, linked,
    // E3.5: + Signal's menu shows node names typeset (as the old buttons did); a press on a step marks that frame, as the Edit grid's click did
    typesetNames: texSignalName && typesetSignalNames ? { tex: texSignalName, run: async (el, names) => { await typesetSignalNames(names); if (!window.MathJax?.typesetPromise) throw new Error("MathJax is unavailable"); await window.MathJax.typesetPromise([el]); } } : null,
    onStep: (step) => selectFrameAtStep(step),
  }) : null;

  const timingOutputLabel = () => `${stem()}${frame >= 0 ? `-step-${frame + 1}` : ""}`;
  const timingOutputSvg = () => svgText();
  const timingOutputFormats = {
    latex: () => `\\includegraphics{${outputFileName(timingOutputLabel(), "png").replace(/\.png$/, "")}}`,
    markdown: () => `![Timing diagram](${outputFileName(timingOutputLabel(), "png")})`,
    svg: timingOutputSvg,
    png: async () => pngBlob(timingOutputSvg()),
  };
  // This container stays mounted while the SVG inside it is redrawn for each edit and selected frame.
  mountOutputActions(view, { label: timingOutputLabel, formats: timingOutputFormats });

  /** Is the site showing its dark look? Read from its own role, as the Workbench does. */
  const siteIsDark = () => {
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--role-background").trim() || "white";
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(ctx.fillStyle.slice(i, i + 2), 16));
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
  };
  /** The figure roles for data colours 3 to 9, light or dark. */
  const dataRoles = (dark) => (dark ? ["--fig-dark-high", "--fig-dark-flow", "--fig-dark-accent", "--fig-dark-highlight", "--fig-dark-floating", "--fig-dark-unknown", "--fig-dark-low"] : ["--fig-high", "--fig-flow", "--fig-accent", "--fig-highlight", "--fig-shade", "--fig-muted", "--fig-rule"]);
  const figureRole = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || undefined;
  const dataDefaults = (dark) => dataRoles(dark).map(figureRole);
  const pickerColour = (colour) => /^#[\da-f]{6}$/i.test(colour ?? "") ? colour : "#000000";
  function fitToView() { custom = false; render(); say("Diagram fitted to the viewer."); }
  const nodesMarkup = (nodes) => nodes.map((node) => `<${node.tag}${node.attrs.map(([k, v]) => ` ${k}="${esc(v)}"`).join("")}>${nodesMarkup(node.children)}</${node.tag}>`).join("");
  const inlineMath = (text) => {
    const parsed = betaFeatures ? nameTypesets.get(text) : null;
    if (!parsed?.ok) return esc(text);
    const size = textSizeOf(value), x = parsed.left * 1000, y = -parsed.height * 1000;
    const width = parsed.width * 1000, height = (parsed.height + parsed.depth) * 1000;
    return `<svg class="td-inline-math" role="img" aria-label="${esc(text)}" viewBox="${x} ${y} ${width} ${height}" width="${parsed.width * size}" height="${(parsed.height + parsed.depth) * size}" style="vertical-align:-${parsed.depth * size}px"><g color="currentColor">${nodesMarkup(parsed.nodes)}</g></svg>`;
  };
  /** The diagram as SVG text in the figure roles: light unless `dark` (exports always ask for light). */
  const drawNow = (dark, exporting = false) => drawResult(dark, exporting).svg;
  /** The text sizes drawn. Without the beta, names and arrow labels follow Text size until they are set. */
  const sizeOptions = () => ({
    fontSize: textSizeOf(value), fitText: true,
    signalNameSize: betaFeatures || value.config?.signalNameSize ? signalNameSizeOf(value) : textSizeOf(value),
    arrowLabelSize: betaFeatures || value.config?.arrowLabelSize ? arrowLabelSizeOf(value) : textSizeOf(value) * 10 / 12,
  });
  /** drawTiming's whole result: the SVG, and the geometry the canvas hit-tests against. */
  const drawResult = (dark, exporting = false, scaleTo = imageScaleOf(value)) => {   // exporting: without a set size, an export is the natural size, not the window's
    const role = figureRole, ink = role(dark ? "--fig-dark-ink" : "--fig-ink"), accent = role(dark ? "--fig-dark-accent" : "--fig-accent");
    return drawTiming(toWaveDrom(value), {
      width: exporting && !custom ? natural.w : Number(wIn.value) || natural.w, height: exporting && !custom ? natural.h : Number(hIn.value) || natural.h,
      ink, accent, scale: scaleTo, ...sizeOptions(),
      dataFills: dataColoursOf(value, dataDefaults(dark)), paper: role(dark ? "--fig-dark-background" : "--fig-background"), marker: stepMark ?? (frame >= 0 && frame < frameNames.length ? frame : null),
      ...(betaFeatures ? {
        lineWidth: lineWidthOf(value), signalLineColour: signalLineColourOf(value, ink),
        levelFills: { unknown: role(dark ? "--fig-dark-unknown" : "--fig-unknown"), floating: role(dark ? "--fig-dark-floating" : "--fig-floating") },
        nameTypeset: nameTypesets, edgeLabelTypeset: nameTypesets, showNames: showNamesOf(value),
        edgeStyles: edgeStylesFor(value, accent),
        edgeLineWidth: edgeLineWidthOf(value), edgeLineColour: edgeLineColourOf(value, ink),
        arrowHeadSize: arrowHeadSizeOf(value), arrowHeadMax: 32, arrowHeadColour: arrowHeadColourOf(value, ink),
      } : {}),
    });
  };

  // ---- the three views: Edit, Diagram, WaveDrom source ----
  const srcText = $(".td-srctext");
  const srcLineNumbers = $(".td-line-numbers");
  const srcFile = $(".td-source-file");
  function syncSourceLines() {
    if (!srcLineNumbers) return;
    const lines = srcText.value.split("\n").length;
    srcLineNumbers.textContent = Array.from({ length: lines }, (_, i) => String(i + 1)).join("\n");
    srcLineNumbers.style.minWidth = `${Math.max(3, String(lines).length + 1)}ch`;
    srcLineNumbers.scrollTop = srcText.scrollTop;
  }
  srcText.addEventListener("input", syncSourceLines);
  srcText.addEventListener("scroll", () => { if (srcLineNumbers) srcLineNumbers.scrollTop = srcText.scrollTop; });
  const showView = (m) => {
    for (const t of [...root.querySelectorAll("[data-view]"), ...(viewTabsRoot?.querySelectorAll("[data-view]") ?? [])]) t.setAttribute("aria-selected", String(t.dataset.view === m));
    const editPane = root.querySelector(".td-edit");
    if (editPane) editPane.hidden = m !== "edit";
    $(".td-view").hidden = m !== "diagram";
    $(".td-source").hidden = m !== "source";
    if (m === "source") { srcText.value = JSON.stringify(toWaveDrom(value), null, 2); syncSourceLines(); }
    if (m === "diagram") render();   // its width follows the view, which has a size only when shown
  };
  for (const host of viewTabsRoot ? [root, viewTabsRoot] : [root]) host.addEventListener("click", (e) => { const t = e.target.closest("[data-view]"); if (t && host.contains(t)) showView(t.dataset.view); });   // only this tool's own tabs

  /** Redraw everything; if one part fails, say so and keep the rest (the pane must never go blank). */
  function render(o) {   // {quiet}: a redraw for a new size keeps the status line (what the last edit said stays readable)
    const quiet = o?.quiet === true;
    if (!quiet) status.removeAttribute("data-error");
    for (const step of editing ? [drawDiagram, renderBrushes, renderGrid, renderEdges, renderBands, renderChips] : [drawDiagram, renderBands, renderChips]) {
      try { step(); } catch (e) { console.error(e); say(`Could not redraw (${e.message}).`, true); }
    }
    const n = value.signal.filter((s) => s.name || s.wave).length;
    if (!quiet && !status.hasAttribute("data-error")) say(n ? `${n} signal${n === 1 ? "" : "s"}, ${stepCount(value)} steps.` : "Empty: add a node from the circuit to start.");
  }
  /** The free space in the view window for the drawing. */
  function viewRoom() {
    const p = view.parentElement, cs = getComputedStyle(p), gap = parseFloat(cs.rowGap) || 0;
    const above = [...p.querySelectorAll(":scope > .td-canvas-bar, :scope > .td-flag:not(:empty), :scope > .td-strip")].filter((el) => !el.hidden).reduce((h, el) => h + el.offsetHeight + gap, 0);
    return {
      w: p.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0),
      h: p.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0) - above,
    };
  }
  function drawDiagram() {
    natural = naturalSize(toWaveDrom(value), Number(value.config?.hscale) || 1, { ...sizeOptions(), ...(betaFeatures ? { nameTypeset: nameTypesets, showNames: showNamesOf(value) } : {}) });
    if (!custom) {   // on screen the diagram fits the view window in both directions (laid out again, not stretched); Natural size gives WaveDrom's own proportions
      const room = viewRoom();
      const largeText = betaFeatures && Math.max(textSizeOf(value), signalNameSizeOf(value), arrowLabelSizeOf(value)) > 24;
      const f = fitSize(natural, room, { steps: stepCount(value), hscale: Number(value.config?.hscale) || 1, largeText });
      wIn.value = f.w;
      if (!hIn.value || Math.abs(f.h - Number(hIn.value)) >= 3) hIn.value = f.h;   // ignore tiny changes, so scrollbars appearing cannot make the size chase itself
    }
    if (document.activeElement !== hsIn) hsIn.value = String(value.config?.hscale ?? 1);
    if (document.activeElement !== slantIn) slantIn.value = String(slantOf(value));
    const fontIn = $("[data-look=fontSize]"), lineIn = $("[data-look=lineWidth]");
    if (fontIn && document.activeElement !== fontIn) fontIn.value = String(textSizeOf(value));
    const signalNameIn = $("[data-look=signalNameSize]"), arrowLabelIn = $("[data-look=arrowLabelSize]");
    if (signalNameIn && document.activeElement !== signalNameIn) signalNameIn.value = String(sizeOptions().signalNameSize);
    if (arrowLabelIn && document.activeElement !== arrowLabelIn) arrowLabelIn.value = String(Math.round(sizeOptions().arrowLabelSize * 100) / 100);
    for (const [key, shown] of [["tickSize", tickSizeOf(value)], ["dataSize", dataSizeOf(value)], ["headSize", headSizeOf(value)], ["footSize", footSizeOf(value)], ["imageScale", Math.round(imageScaleOf(value) * 100)]]) {
      const input = $(`[data-look=${key}]`);
      if (input && document.activeElement !== input) input.value = String(shown);
    }
    const inkNow = figureRole(root.closest('[data-canvas="dark"]') ? "--fig-dark-ink" : "--fig-ink");
    for (const input of $$('[data-look="textColour"]')) if (document.activeElement !== input) input.value = pickerColour(textColourOf(value, input.dataset.textKey) ?? inkNow);
    const gridIn = $("[data-look=grid]");
    if (gridIn) gridIn.checked = gridOf(value);
    const aboveIn = $("[data-look=tickAbove]");
    if (aboveIn) aboveIn.checked = tickAboveOf(value);
    if (lineIn && document.activeElement !== lineIn) lineIn.value = String(lineWidthOf(value));
    const dark = !!root.closest('[data-canvas="dark"]'), ink = figureRole(dark ? "--fig-dark-ink" : "--fig-ink");
    const signalColourIn = $("[data-look=signalLineColour]");
    if (signalColourIn && document.activeElement !== signalColourIn) signalColourIn.value = pickerColour(signalLineColourOf(value, ink));
    const namesIn = $("[data-look=showNames]");
    if (namesIn && document.activeElement !== namesIn) namesIn.checked = showNamesOf(value);
    const edgeWidthIn = $("[data-look=edgeLineWidth]"), headSizeIn = $("[data-look=arrowHeadSize]");
    if (edgeWidthIn && document.activeElement !== edgeWidthIn) edgeWidthIn.value = edgeLineWidthOf(value).toFixed(2);
    if (headSizeIn && document.activeElement !== headSizeIn) headSizeIn.value = String(arrowHeadSizeOf(value));
    for (const input of $$('[data-look="edgeColour"]')) {
      const accent = figureRole(dark ? "--fig-dark-accent" : "--fig-accent");
      if (document.activeElement !== input) input.value = pickerColour(edgeStyleOf(value, input.dataset.edgeType).colour ?? edgeLineColourOf(value, input.dataset.edgeType === "straight" ? accent : ink));
    }
    for (const input of $$('[data-look="edgeDotted"]')) {
      if (document.activeElement !== input) input.checked = edgeStyleOf(value, input.dataset.edgeType).dotted;
    }
    const colourDefaults = dataDefaults(dark);
    for (const input of $$('[data-look="dataColour"]')) {
      if (document.activeElement !== input) input.value = pickerColour(dataColoursOf(value, colourDefaults)[Number(input.dataset.colourIndex)]);
    }
    for (const p of $$("[data-slant]")) p.setAttribute("aria-pressed", String(Number(p.dataset.slant) === slantOf(value)));
    if (!docked) setTheme({ site: siteIsDark() }, { doc: root.ownerDocument });   // standalone: follow the site's look, as the editor's canvas does
    // The size is a layout input: steps and lanes are re-spaced to fit it, nothing is stretched.
    const darkNow = !!root.closest('[data-canvas="dark"]');
    let drawn = value.signal.length ? drawResult(darkNow) : null;
    if (drawn && !custom) {   // TM7a: a diagram bigger than the window is scaled down as a whole (never below 240 px wide), live as it is edited
      const k = fitScale({ w: drawn.geometry.width, h: drawn.geometry.height }, viewRoom());
      if (k < 1) drawn = drawResult(darkNow, false, imageScaleOf(value) * k);
    }
    geometry = drawn?.geometry ?? null;
    (canvas ? view.querySelector(".td-drawing") : view).innerHTML = drawn ? drawn.svg : `<p class="fe-hint td-emptynote">${editing ? "No signals yet: add a node in the Edit view." : "No signals yet: use + Signal to add one."}</p>`;
    if (betaFeatures && geometry) {   // the layout size, before Image size
      wIn.value = String(Math.round(geometry.width * 100) / 100);
      hIn.value = String(Math.round(geometry.height * 100) / 100);
    }
    canvas?.update();
    ensureNameTypesets();
  }
  async function ensureNameTypesets() {
    if (!betaFeatures || !typesetSignalNames || nameTypesetting) return;
    const labels = [...value.signal.map((s) => s?.name), ...edgesOf(value).map((e) => e.label)];
    const pending = [...new Set(labels.filter((label) => label && !nameTypesets.has(label)))];
    if (!pending.length) return;
    nameTypesetting = true;
    try {
      const result = await typesetSignalNames(pending);
      const failures = [];
      for (const name of pending) {
        const parsed = result.get(name) ?? { ok: false, error: "no typeset result" };
        nameTypesets.set(name, parsed);
        if (!parsed.ok) failures.push(parsed.error ? `${name}: ${parsed.error}` : name);
      }
      if (failures.length) say(`Some timing labels remain plain text: ${failures.join(", ")}.`, true);
    } catch (e) {
      for (const name of pending) nameTypesets.set(name, { ok: false });
      say(`Could not typeset signal names: ${e.message}`, true);
    } finally {
      nameTypesetting = false;
      if (editing) renderGrid();
      drawDiagram();
    }
  }
  // BUG1: the site toggle swaps the body class, then the stylesheets; draw once the roles have settled. Docked, the Workbench canvas theme (data-canvas) is the other trigger.
  life.add(watchTheme(document, () => render({ quiet: true }), { scopes: [root.closest("[data-canvas]")].filter(Boolean) }));
  life.on(window, "resize", () => { if (!custom) render(); });
  if (typeof ResizeObserver !== "undefined") life.observe(new ResizeObserver(() => { if (!custom) render({ quiet: true }); }), root);

  // ---- Edit: the brushes (what a click sets) ----
  const brushes = $(".td-brushes") ?? document.createElement("div");
  const showSub = (name) => {
    for (const t of root.querySelectorAll("[data-sub-tab]")) t.setAttribute("aria-selected", String(t.dataset.subTab === name));
    for (const p of root.querySelectorAll("[data-sub]")) p.hidden = p.dataset.sub !== name;
  };
  root.addEventListener("click", (e) => {
    const t = e.target.closest("[data-sub-tab]");
    if (t) showSub(t.dataset.subTab);
    if (e.target.closest("[data-do=place-nodes]")) { brush = "node"; renderBrushes(); showSub("signals"); say("Click a step on one signal, then a step on another: each gets a letter."); }
    const p = e.target.closest("[data-slant]");
    if (p) commit(setSlant(value, p.dataset.slant));
  });
  const BRUSH_GROUPS = [
    ["Levels", ["0", "1", "x", "z"]], ["Sharp and weak", ["h", "l", "u", "d"]], ["Data", ["=", "3", "4", "5", "6", "7", "8", "9"]],
    ["Clocks", ["p", "n", "P", "N"]], ["Marks", ["|", "."]],
  ];
  function renderBrushes() {
    const title = Object.fromEntries(WAVE);
    const b = (v, label, t) => `<button type="button" class="td-brush v-${v === "=" ? "data" : v === "|" ? "gap" : v === "." ? "hold" : v}" data-brush="${esc(v)}" aria-pressed="${brush === v}" title="${esc(t)}">${esc(label)}</button>`;
    brushes.innerHTML = `<div class="td-bgroup"><span class="label-mono">Click does</span>${b("cycle", "Cycle", "Each click steps through 0, 1, X, Z, data")}</div>` +
      BRUSH_GROUPS.map(([name, vs]) => `<div class="td-bgroup"><span class="label-mono">${name}</span>${vs.map((v) => b(v, LABEL[v] ?? v, title[v] ?? v)).join("")}</div>`).join("") +
      `<div class="td-bgroup"><span class="label-mono">Arrows</span>${b("node", "• node", "Put a letter on a step so an arrow can join it to another")}</div>`;
  }
  brushes.addEventListener("click", (e) => { const t = e.target.closest("[data-brush]"); if (t) { brush = t.dataset.brush; renderBrushes(); } });

  // ---- Edit: the step grid ----
  function renderGrid() {
    const n = charCount(value);
    $(".td-nsteps").textContent = String(stepCount(value));
    const head = `<div class="td-row td-head"><div class="td-name"></div><div class="td-cells" style="--n:${n}">${Array.from({ length: n }, (_, i) => `<span class="td-stepno${i === frame ? " is-marked" : ""}">${i + 1}</span>`).join("")}</div><div class="td-delay label-mono">delay</div></div>`;
    const rows = value.signal.map((s, si) => {
      const tools = `<button type="button" class="td-mini" data-act="up" aria-label="Move up">↑</button><button type="button" class="td-mini" data-act="down" aria-label="Move down">↓</button><button type="button" class="td-mini" data-act="del" aria-label="Remove" title="Remove">${iconSvg("close")}</button>`;
      if (!s.name && !s.wave) return `<div class="td-row td-spacer" data-s="${si}"><div class="td-name"><span class="fe-hint">spacer</span>${tools}</div><div></div><div></div></div>`;
      const node = s.node ?? "";
      const cells = cellsOf(s, n).map((c, i) => {
        const v = c.value === "=" ? "data" : c.value, letter = node[i] && node[i] !== "." ? node[i] : "";
        const shown = /^[=3-9]$/.test(c.value) ? esc(dataAt(s, i) || LABEL[c.value] || c.value) : c.gap ? "‖" : c.held ? "" : esc(LABEL[c.value] ?? c.value);
        return `<button type="button" class="td-cell v-${v}${c.held ? " is-held" : ""}${i === frame ? " is-marked" : ""}" data-step="${i}" title="Step ${i + 1}: ${esc(LABEL[c.value] ?? c.value)}${c.held ? " (held)" : ""}${letter ? `, node ${letter}` : ""}">${shown}${letter ? `<sup class="td-node">${esc(letter)}</sup>` : ""}</button>`;
      }).join("");
      const more = open.has(si) ? `<div class="td-more" data-s="${si}">
          <label>Period <input class="form-control form-control-sm" type="number" min="0.25" step="0.25" data-prop="period" value="${Number(s.period) || 1}"></label>
          <label>Phase <input class="form-control form-control-sm" type="number" step="0.05" data-prop="phase" value="${Number(s.phase) || 0}"></label>
          <label>Group <input class="form-control form-control-sm" data-prop="group" value="${esc(s.group ?? "")}" placeholder="none"></label>
          <label class="form-check"><input class="form-check-input" type="checkbox" data-act="clock"${isClock(s) ? " checked" : ""}> clock</label>
          <label class="form-check"><input class="form-check-input" type="checkbox" data-act="hidename"${s.hideName ? " checked" : ""}> hide name</label>
          <label class="form-check"><input class="form-check-input" type="checkbox" data-act="hide"${s.hidden ? " checked" : ""}> hide wave</label></div>` : "";
      return `<div class="td-row${selectedNodes.has(s.name) ? " is-node-selected" : ""}${s.hidden ? " is-wave-hidden" : ""}" data-s="${si}">
        <div class="td-name"><span title="${esc(s.name)}">${inlineMath(s.name)}</span>${onSignalLabel ? `<button type="button" class="td-mini" data-act="label" aria-label="Edit the label of ${esc(s.name)}" title="Edit the label">✎</button>` : ""}
          <button type="button" class="td-mini" data-act="more" aria-expanded="${open.has(si)}" title="Period, phase, group, clock">⚙</button><button type="button" class="td-mini" data-act="hide" aria-pressed="${s.hidden === true}" aria-label="Hide the wave of ${esc(s.name)}" title="${s.hidden ? "The wave is hidden (the row, name and arrow nodes stay): show it" : "Hide the wave (the row, name and arrow nodes stay)"}">${s.hidden ? "◌" : "◉"}</button>${tools}</div>
        <div class="td-cells" style="--n:${n}">${cells}</div>
        <input class="form-control form-control-sm td-delay" type="number" step="0.05" data-act="delay" value="${Number(s.delay) || 0}" aria-label="Delay of ${esc(s.name)} in steps" title="Delay in steps (fractions allowed)">
      </div>${more}`;
    }).join("");
    if (grid.contains(document.activeElement) && document.activeElement.matches("input:not([type=checkbox])")) return;   // don't rebuild under the cursor
    grid.innerHTML = value.signal.length ? head + rows : "";
  }
  const sigIndex = (e) => Number(e.target.closest("[data-s]")?.dataset.s);
  function selectFrameAtStep(step) {
    if (!Number.isInteger(step) || step < 0 || step >= charCount(value)) return;
    frame = step;
    frameSel.value = frameNames[step] === undefined ? "" : String(step);
    onFrameChange?.(step);
  }
  grid.addEventListener("click", (e) => {
    const si = sigIndex(e);
    const cell = e.target.closest("[data-step]");
    if (cell) {
      const step = Number(cell.dataset.step), cur = cellsOf(value.signal[si], charCount(value))[step];
      selectFrameAtStep(step);
      if (e.shiftKey) return commit(setCell(value, si, step, "."));
      if (brush === "node") {
        const has = (value.signal[si].node ?? "")[step];
        return commit(setNode(value, si, step, has && has !== "." ? null : nextLetter(value)));
      }
      if (brush !== "cycle") return commit(setCell(value, si, step, brush));
      return commit(setCell(value, si, step, nextValue(cur.value)));
    }
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "more") { if (open.has(si)) open.delete(si); else open.add(si); renderGrid(); }
    if (act === "label" && onSignalLabel) {   // W3: the label, edited in place; empty goes back to the port's own
      const name = value.signal[si].name, span = e.target.closest(".td-name").querySelector("span[title]");
      const input = document.createElement("input");
      input.className = "form-control form-control-sm td-label-edit";
      input.value = signalLabel?.(name) ?? "";
      input.placeholder = name;
      input.setAttribute("aria-label", `Label of ${name}`);
      span.replaceWith(input);
      input.focus(); input.select();
      let done = false;
      const finish = (keep) => { if (done) return; done = true; input.blur(); if (keep) onSignalLabel(name, input.value.trim()); renderGrid(); };
      input.addEventListener("keydown", (ev) => { ev.stopPropagation(); if (ev.key === "Enter") finish(true); if (ev.key === "Escape") finish(false); });
      input.addEventListener("blur", () => finish(true));
    }
    if (act === "clock") commit(setClock(value, si, !isClock(value.signal[si])));
    if (act === "hide") commit(setProp(value, si, "hidden", !value.signal[si].hidden));          // F29: hide the wave, keep the row and its nodes
    if (act === "hidename") commit(setProp(value, si, "hideName", !value.signal[si].hideName));
    if (act === "up" || act === "down") { open.clear(); commit(moveSignal(value, si, act === "up" ? -1 : 1)); }
    if (act === "del") { open.clear(); commit(removeSignal(value, si), `Removed ${value.signal[si].name || "the spacer"}.`); }
  });
  grid.addEventListener("contextmenu", (e) => {
    const cell = e.target.closest("[data-step]");
    if (!cell) return;
    e.preventDefault();
    const si = sigIndex(e), step = Number(cell.dataset.step), cur = cellsOf(value.signal[si], charCount(value))[step];
    selectFrameAtStep(step);
    commit(setCell(value, si, step, nextValue(cur.value, true)));
  });
  grid.addEventListener("dblclick", (e) => {
    const cell = e.target.closest("[data-step]");
    if (!cell) return;
    const si = sigIndex(e), step = Number(cell.dataset.step), s = value.signal[si], c = cellsOf(s, charCount(value))[step].value;
    selectFrameAtStep(step);
    if (!/^[=3-9]$/.test(c)) return;
    const label = window.prompt("Label of this data value", dataAt(s, step));
    if (label !== null) commit(setCell(value, si, step, c, label.trim()));
  });
  grid.addEventListener("change", (e) => {
    const si = sigIndex(e);
    if (e.target.dataset.act === "delay") commit(setDelay(value, si, e.target.value));
    if (e.target.dataset.prop) commit(setProp(value, si, e.target.dataset.prop, e.target.value));
  });

  // ---- Edit: edges between nodes ----
  const edgesEl = $(".td-edges") ?? document.createElement("div");
  function renderEdges() {
    if (edgesEl.contains(document.activeElement) && document.activeElement.matches("input")) return;
    const letters = nodeLetters(value), es = edgesOf(value);
    const pick = (v, f) => uiSelectHtml({ label: f === "from" ? "From node" : "To node", options: [...letters, ...(v && !letters.includes(v) ? [v] : [])].map((l) => [l, l]), value: v, attrs: { "data-edge-f": f } });
    edgesEl.innerHTML = `<div class="td-edgehead"><span class="label-mono">Arrows between nodes</span><button type="button" class="td-chip" data-do="add-edge"${letters.length < 2 ? ' disabled title="Put two nodes on steps first (the • node brush)"' : ""}>+ Arrow</button></div>` +
      es.map((e, i) => `<div class="td-edge" data-e="${i}">${pick(e.from, "from")}${uiSelectHtml({ label: "Arrow shape", options: EDGE_OPS.map(([op, t]) => [op, `${op} ${t}`]), value: e.op, attrs: { "data-edge-f": "op" } })}${pick(e.to, "to")}<input class="form-control form-control-sm" data-edge-f="label" value="${esc(e.label)}" placeholder="label"><button type="button" class="td-mini" data-edge-del aria-label="Remove arrow" title="Remove arrow">${iconSvg("close")}</button></div>`).join("");
    hydrateSelects(edgesEl, document);
  }
  edgesEl.addEventListener("change", (e) => { const i = Number(e.target.closest("[data-e]")?.dataset.e), f = e.target.dataset.edgeF; if (f) commit(setEdge(value, i, { [f]: f === "label" ? e.target.value.trim() : e.target.value })); });
  edgesEl.addEventListener("click", (e) => {
    if (e.target.closest("[data-edge-del]")) return commit(removeEdge(value, Number(e.target.closest("[data-e]").dataset.e)));
    if (e.target.closest("[data-do=add-edge]")) { const l = nodeLetters(value); if (l.length >= 2) commit(addEdge(value, { from: l[0], op: "->", to: l[1], label: "" })); }
  });

  // ---- head, foot and step width ----
  const hsIn = $("[data-size=hscale]"), slantIn = $("[data-look=slant]");
  function renderBands() {
    for (const i of $$("[data-band]")) {
      if (i === document.activeElement) continue;
      const b = value[i.dataset.band] ?? {}, k = i.dataset.key;
      if (i.type === "checkbox") i.checked = b[k] !== undefined; else i.value = b[k] ?? "";
    }
  }
  listen("change", (e) => {
    const i = e.target;
    if (i.dataset?.band) commit(setBand(value, i.dataset.band, { [i.dataset.key]: i.type === "checkbox" ? i.checked : i.value }));
    if (i === hsIn) commit(setHscale(value, i.value));
    if (i === slantIn) commit(setSlant(value, i.value));
    if (i.dataset?.look === "fontSize") { commit(setTextSize(value, i.value)); i.value = String(textSizeOf(value)); }
    if (i.dataset?.look === "signalNameSize") { commit(setSignalNameSize(value, i.value)); i.value = String(signalNameSizeOf(value)); }
    if (i.dataset?.look === "arrowLabelSize") { commit(setArrowLabelSize(value, i.value)); i.value = String(Math.round(arrowLabelSizeOf(value) * 100) / 100); }
    if (i.dataset?.look === "headSize") commit(setHeadSize(value, i.value));
    if (i.dataset?.look === "footSize") commit(setFootSize(value, i.value));
    if (i.dataset?.look === "textColour") commit(setTextColour(value, i.dataset.textKey, i.value));
    if (i.dataset?.look === "tickSize") commit(setTickSize(value, i.value));
    if (i.dataset?.look === "dataSize") commit(setDataSize(value, i.value));
    if (i.dataset?.look === "imageScale") commit(setImageScale(value, Number(i.value) / 100));
    if (i.dataset?.look === "grid") commit(setGrid(value, i.checked));
    if (i.dataset?.look === "tickAbove") commit(setTickAbove(value, i.checked));
    if (i.dataset?.look === "lineWidth") commit(setLineWidth(value, i.value));
    if (i.dataset?.look === "signalLineColour") commit(setSignalLineColour(value, i.value));
    if (i.dataset?.look === "showNames") commit(setShowNames(value, i.checked));
    if (i.dataset?.look === "dataColour") commit(setDataColour(value, Number(i.dataset.colourIndex), i.value));
    if (i.dataset?.look === "edgeLineWidth") commit(setEdgeLineWidth(value, i.value));
    if (i.dataset?.look === "arrowHeadSize") { commit(setArrowHeadSize(value, i.value)); i.value = String(arrowHeadSizeOf(value)); }
    if (i.dataset?.look === "edgeColour") commit(setEdgeStyle(value, i.dataset.edgeType, { colour: i.value }));
    if (i.dataset?.look === "edgeDotted") commit(setEdgeStyle(value, i.dataset.edgeType, { dotted: i.checked }));
    if (i === aspectLockIn) {
      const width = Number(wIn.value), height = Number(hIn.value);
      lockedAspectRatio = i.checked && width > 0 && height > 0 ? width / height : null;
    }
  });

  listen("click", (e) => {
    const act = e.target.closest("[data-do]")?.dataset.do;
    if (act === "reset-look-colours") commit(resetTimingColours(value), "Restored theme colours.");
    if (act === "reset-look") {
      custom = false; lockedAspectRatio = null;
      if (aspectLockIn) aspectLockIn.checked = false;
      const changed = commit(resetTimingLook(value), "Restored the timing look to defaults.");
      if (!changed) { render(); say("Restored the timing look to defaults."); }
    }
    if (act === "steps-") commit(setSteps(value, stepCount(value) - 1));
    if (act === "steps+") commit(setSteps(value, stepCount(value) + 1));
    if (act === "natural" && natural) {
      custom = true; wIn.value = natural.w; hIn.value = natural.h;
      if (aspectLockIn?.checked) lockedAspectRatio = natural.w / natural.h;
      render();
    }
    if (act === "fit") fitToView();
    if (act === "export") exportSvg();
    if (act === "new" && (docked || !siteLinks)) {   // TM5 (D3): in the Workbench New is one Undo step; the host owns the figure, so only the diagram empties
      if (!window.confirm("Start over? This empties the diagram. Undo brings it back.")) return;
      custom = false; open.clear();
      commit(empty(), "New: the diagram is empty. Undo brings it back.");
      return;
    }
    if (act === "open-trace") traceFile?.click();
    if (act === "new") {   // the page's New also clears the figure the Workbench keeps in this browser
      if (!window.confirm("Start over? This clears the diagram and the figure in the Workbench.")) return;
      clear();
      try { localStorage.removeItem(editorKey); } catch { /* storage unavailable */ }
      nodes = []; renderChips(); say("New: the diagram and the figure are cleared.");
    }
    if (act === "add-all") { let v = value; for (const nd of nodes) v = addSignal(v, nd.name, { clock: CLOCK.test(nd.name) }); commit(v, "Added every node."); }
    if (act === "add-custom") { const name = window.prompt("Name of the signal"); if (name?.trim()) commit(addSignal(value, name.trim(), { clock: CLOCK.test(name.trim()) })); }
    if (act === "src-apply") { const r = parseSource(srcText.value); if (!r.ok) return say(r.error, true); load(resetTimingLook(fromWaveDrom(r.value), { keepSizes: true }), "Using the source; the look is back to the defaults."); showView(editing ? "edit" : "diagram"); }
    if (act === "src-clear" && betaFeatures) { srcText.value = ""; syncSourceLines(); srcText.focus(); say("Source editor cleared; the diagram is unchanged until you use this source."); }
    if (act === "src-upload" && betaFeatures) srcFile.click();
    if (act === "src-save") { save(new Blob([srcText.value], { type: "application/json" }), `${stem()}.json`); say(`Saved WaveDrom source as ${stem()}.json.`); }
    if (act === "src-copy") { navigator.clipboard?.writeText(srcText.value).then(() => say("Copied the WaveDrom source."), () => say("The browser would not copy; select the text and copy it.", true)); }
  });
  const traceFile = $(".td-trace-file");
  traceFile?.addEventListener("change", async (e) => {   // TM5.7: a trace/0.1 file, drawn as one Undo step; a bad file changes nothing
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5e6) return say("That trace file is too large (maximum 5 MB).", true);
    try {
      const next = fromTrace(JSON.parse(await file.text()));
      commit(next, `Opened ${file.name} as a diagram. Undo brings the last one back.`);
    } catch (error) { say(error instanceof SyntaxError ? `Could not read the trace: ${error.message}` : error.message, true); }
  });
  srcFile?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5e6) return say("That source file is too large (maximum 5 MB).", true);
    try {
      const text = await file.text();
      srcText.value = text;
      syncSourceLines();
      const parsed = parseSource(text);
      say(parsed.ok ? `Loaded ${file.name}. Review it, then choose Use this source.` : `Loaded ${file.name}, but it needs correction: ${parsed.error}`, !parsed.ok);
    } catch (error) { say(`Could not read ${file.name}: ${error.message}`, true); }
  });
  for (const [i, other] of [[wIn, hIn], [hIn, wIn]]) i.addEventListener("input", () => {
    custom = true;
    const size = Number(i.value);
    if (aspectLockIn?.checked && lockedAspectRatio && size > 0) {
      other.value = String(Math.round(i === wIn ? size / lockedAspectRatio : size * lockedAspectRatio));
    }
    render();
  });

  // ---- the circuit's nodes: one button each, live from the Workbench ----
  const chips = $(".td-chips") ?? document.createElement("div"), flag = $(".td-flag");
  let chipNames = null, chipTypesetRun = 0;
  function renderChips() {
    const have = new Set(value.signal.map((s) => s.name));
    const key = nodes.map((nd) => nd.name).join("\u0001");
    if (editing && key !== chipNames) {   // the beta has no chips: + Signal's menu lists the nodes (canvas.js)
      if (chipNames && window.MathJax?.typesetClear) window.MathJax.typesetClear([chips]);
      chipNames = key;
      chips.innerHTML = nodes.length ? nodes.map((nd) => {
        const label = betaFeatures && texSignalName ? `\\(${esc(texSignalName(nd.name))}\\)` : esc(nd.name);
        return `<button type="button" class="td-chip" data-node="${esc(nd.name)}">${label}</button>`;
      }).join("") : `<span class="fe-hint">No circuit yet: draw one in the Workbench, or open a circuit file.</span>`;
      if (nodes.length && betaFeatures && texSignalName && typesetSignalNames) {
        const run = ++chipTypesetRun;
        typesetSignalNames(nodes.map((nd) => nd.name)).then(() => {
          if (run !== chipTypesetRun) return;
          if (!window.MathJax?.typesetPromise) throw new Error("MathJax is unavailable");
          return window.MathJax.typesetPromise([chips]);
        }).catch((error) => {
          if (run !== chipTypesetRun) return;
          for (const button of chips.querySelectorAll("[data-node]")) button.textContent = button.dataset.node;
          say(`Could not typeset node buttons: ${error.message}`, true);
        });
      }
    }
    for (const button of chips.querySelectorAll("[data-node]")) {
      const active = have.has(button.dataset.node);
      if (active) button.setAttribute("aria-pressed", "true");
      else button.removeAttribute("aria-pressed");
      button.disabled = active;
    }
    const bad = nodes.length ? unknownNames(value.signal.map((s) => s.name).filter(Boolean), nodes) : [];
    if (flag) flag.textContent = bad.length ? `Not in the circuit: ${bad.join(", ")}` : "";
  }
  chips.addEventListener("click", (e) => { const b = e.target.closest("[data-node]"); if (b) commit(addSignal(value, b.dataset.node, { clock: CLOCK.test(b.dataset.node) }), `Added ${b.dataset.node}.`); });
  /** The editor hands over its circuit: node names for the buttons and its frames for the Cycle list. */
  function setCircuit(text) {
    const res = nodesOf(text, { mergeConnected: mergeConnectedNodes, allowTexNames: allowTexSignalNames });
    if (!res.ok) return;
    nodes = res.nodes;
    const names = framesIn(text);
    if (names.join("\u0001") !== frameNames.join("\u0001")) setFrames(names);
    renderChips();
  }
  if (!docked && siteLinks) life.on(window, "storage", (e) => { if (e.key === editorKey && e.newValue) setCircuit(e.newValue); });   // the editor in another tab
  $("[data-do=open]").addEventListener("change", async (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    if (f.size > 5e6) return say("That file is too large to be a circuit.", true);
    setCircuit(await f.text());
    say(`Nodes from ${f.name}.`);
  });

  // ---- exports ----
  const svgText = () => `<?xml version="1.0" encoding="UTF-8"?>\n${drawNow(false, true)}\n`;   // always the light figure roles, whatever the screen shows
  const save = (blob, name) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  function exportSvg() {
    if (!value.signal.length) return say("Nothing to export yet.", true);
    save(new Blob([svgText()], { type: "image/svg+xml" }), `${stem()}.svg`);
    say(`Exported ${stem()}.svg (live text, not outlined; width and height as shown).`);
  }
  // PNG at 300 dpi: the SVG's px are 96 dpi, so every px becomes 300/96 pixels.
  const DPI_SCALE = 300 / 96, MAX_PX = 16000;
  async function pngBlob(xml) {
    const w = Number(/width="([\d.]+)"/.exec(xml)[1]), h = Number(/height="([\d.]+)"/.exec(xml)[1]);
    const k = Math.min(DPI_SCALE, MAX_PX / Math.max(w, h));
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("could not make the PNG"))), "image/png"));
  }
  async function exportFrame(index, format, filename) {
    if (!value.signal.length) throw new Error("Nothing to export yet.");
    if (!Number.isInteger(index) || index < -1) throw new Error("Choose a valid timing frame.");
    if (format !== "svg" && format !== "png") throw new Error("Choose SVG or PNG.");
    const previous = frame;
    frame = index;
    let xml;
    try { xml = svgText(); } finally { frame = previous; }
    if (format === "svg") save(new Blob([xml], { type: "image/svg+xml" }), filename);
    else save(await pngBlob(xml), filename);
  }
  root.addEventListener("click", async (e) => {
    if (!e.target.closest("[data-do=export-png]")) return;
    if (!value.signal.length) return say("Nothing to export yet.", true);
    try { save(await pngBlob(svgText()), `${stem()}.png`); say(`Exported ${stem()}.png at 300 dpi.`); } catch (err) { say(err.message, true); }
  });

  // ---- frames from the editor: the marked step, and one diagram per frame ----
  const frameSel = $("[data-do=frame]"), frameWrap = $(".td-frames");
  function setFrames(names) {
    frameNames = names; frame = names.length ? Math.min(Math.max(frame, 0), names.length - 1) : -1;
    frameWrap.hidden = !names.length;
    frameSel.options = names.map((n, i) => [String(i), `${String(i + 1).padStart(2, "0")} ${n}`]);
    if (frame >= 0) frameSel.value = String(frame);
    render();
  }
  frameSel.addEventListener("change", () => {
    frame = Number(frameSel.value);
    render();
    onFrameChange?.(frame);
  });
  root.addEventListener("click", async (e) => {
    if (!e.target.closest("[data-do=frames-export]") || !frameNames.length) return;
    const keep = frame;
    for (let i = 0; i < frameNames.length; i++) {
      frame = i; render();
      const xml = svgText(), nn = String(i + 1).padStart(2, "0");
      save(new Blob([xml], { type: "image/svg+xml" }), `${stem()}-${nn}.svg`);
      save(await pngBlob(xml), `${stem()}-${nn}.png`);
      await new Promise((r) => setTimeout(r, 200));
    }
    frame = keep; frameSel.value = String(keep); render();
    say(`Exported ${frameNames.length} diagrams, each with its step marked (${stem()}-01 to ${String(frameNames.length).padStart(2, "0")}).`);
  });

  // T2.3: one SVG and one PNG per step (frames, when the editor has them, add the frame name); refused while labels are untypeset
  root.addEventListener("click", async (e) => {
    if (!e.target.closest("[data-do=steps-export]")) return;
    if (!value.signal.length) return say("Nothing to export yet.", true);
    const wait = betaFeatures && typesetSignalNames ? untypesetLabels([...value.signal.map((s) => s?.name), ...edgesOf(value).map((x) => x.label)], nameTypesets) : [];
    if (wait.length) return say(`Labels are not typeset yet (${wait.join(", ")}); export refused.`, true);
    const steps = stepCount(value), plan = stepExportPlan({ stem: stem(), steps, frames: frameNames });
    try {
      for (const f of plan) {
        stepMark = f.step;
        const xml = withStepCaption(svgText(), stepCaption({ step: f.step, steps, frame: f.frame }), f.frame);
        save(f.format === "svg" ? new Blob([xml], { type: "image/svg+xml" }) : await pngBlob(xml), f.name);
        await new Promise((r) => setTimeout(r, 200));
      }
      say(`Exported ${plan.length} files, one SVG and one PNG per step (${plan[0]?.name} to ${plan.at(-1)?.name}).`);
    } catch (err) { say(err.message, true); } finally { stepMark = null; }
  });

  /** Start over: no signals, no frames, nothing sent to the slide. The Workbench's New calls this too. */
  function clear() {
    value = empty(); custom = false; frame = -1; open.clear(); history.clear();
    store.set(storageKey, waveText(value));
    try { localStorage.removeItem(sendKey); } catch { /* storage unavailable */ }
    setFrames([]);
    say("New: the diagram is empty.");
  }
  // ---- to the Workbench's slide ----
  /** Per-step levels of each named signal, for the editor's frames: 0 1 X Z, or null where there is no level (data boxes). */
  const signalLevels = () => lanesOf(toWaveDrom(value)).filter((l) => l.name).map((l) => {
    const original = value.signal.find((signal) => signal?.name === l.name);
    const steps = stepsOf(l.wave);
    const { levels, pulses, exact } = stepLevels(steps, l.period, l.phase, l.delay);   // as drawn (steplevels.js)
    return {
      name: l.name,
      levels,
      calculated: l.period === 1 ? steps.map((_, i) => isCalculatedCell(original, i)) : [],
      pulses,
      exact,
      period: l.period, phase: l.phase, delay: l.delay,
    };
  });
  root.addEventListener("click", (e) => {
    if (!e.target.closest("[data-do=send]")) return;
    if (!value.signal.length) return say("Nothing to send yet.", true);
    const svg = drawNow(false, true), dimensions = /<svg[^>]* width="([\d.]+)" height="([\d.]+)"/.exec(svg);
    store.set(sendKey, JSON.stringify({ svg, w: Number(dimensions[1]), h: Number(dimensions[2]), signals: signalLevels(), source: toWaveDrom(value), at: Date.now() }));
    onSend?.();
    say("Sent: the slide's timing regions show this diagram, and the editor's cycles are filled from its steps.");
  });
  // Fit to the slide's first timing region (the slide is saved in the editor's figure, groups.slide; regions in 0.5 cm modules).
  listen("click", (e) => {
    if (!e.target.closest("[data-do=fit-slide]")) return;
    let region = null;
    try { region = (editorDataOf(JSON.parse((editorKey && store.get(editorKey)) || "{}")).slide?.regions ?? []).find((r) => r?.kind === "timing"); } catch { region = null; }
    if (!region) return say("The slide has no timing region: pick a layout with one in the Workbench's Slide pane.", true);
    const px = (m) => Math.round(((m * 0.5) / 2.54) * 96 * 100) / 100;
    wIn.value = px(region.w); hIn.value = px(region.h);
    custom = true; render();
    say(`Sized to ${(region.w * 0.5).toFixed(1)} x ${(region.h * 0.5).toFixed(1)} cm: the slide's timing region.`);
  });

  const fromEditor = editorKey && store.get(editorKey);
  if (fromEditor) setCircuit(fromEditor);
  showView("diagram");
  render();
  /** Docked, the slide always shows the current diagram: no Send button needed. */
  function autoSend() {
    try { localStorage.setItem(sendKey, JSON.stringify({ svg: "", w: Number(wIn.value) || natural.w, h: Number(hIn.value) || natural.h, signals: signalLevels(), source: toWaveDrom(value), at: Date.now() })); }
    catch (error) { say(`Could not sync timing levels to the schematic: ${error.message}`, true); }
  }
  if (docked) autoSend();
  function setSignalLevels(step, levels) {
    if (!Number.isInteger(step) || step < 0 || step >= 64) return { updated: false, error: "Choose a timing step from 1 to 64." };
    if (!Object.values(levels ?? {}).some((level) => ["0", "1", "X", "Z"].includes(level))) return { updated: false, error: "The schematic has no named logic levels." };
    // A frame the schematic pushes is one Undo step in this pane's history (Blake, E3 plan): commit records it.
    const r = setLevelsAt(value, step, levels);
    if (r.updated) commit(r.value, null);
    return { updated: r.updated, missing: r.missing, error: r.updated ? null : "No timing signal matched the schematic's net labels." };
  }
  return { destroy() { life.dispose(); canvas?.destroy(); }, render, setCircuit, clear, fit: fitToView, showView, exportSvg, exportFrame,
    /** W3: show the names again from the host's labels (a port label or a signal label changed). */
    refreshNames() { nameTypesets.clear(); chipNames = null; chipTypesetRun++; renderChips(); render(); },
    exportAssets: async () => { const svg = svgText(); return { source: tidy(toWaveDrom(value)), svg, png: await pngBlob(svg) }; },
    exportPng: async () => { try { save(await pngBlob(svgText()), `${stem()}.png`); say(`Exported ${stem()}.png at 300 dpi.`); } catch (err) { say(err.message, true); } },
    setFrame(i) {
      frame = Number.isInteger(i) && i >= 0 && i < frameNames.length ? i : -1;
      frameSel.value = frame >= 0 ? String(frame) : "";
      render({ quiet: true });   // the host's frame, after an edit synced: the edit's status line stays
    },
    setSelectedNodes(names) {
      const next = new Set(Array.isArray(names) ? names.filter((name) => typeof name === "string") : []);
      if (next.size === selectedNodes.size && [...next].every((name) => selectedNodes.has(name))) return;
      selectedNodes = next;
      if (editing) renderGrid();
      canvas?.setSelectedLanes([...next]);
    },
    setSignalLevels,
    getSignals: signalLevels,
    setCalculatedLevels(updates) { commit(setCalculatedLevels(value, updates), null); },
    get frame() { return frame; },
    get source() { return tidy(toWaveDrom(value)); },
    set source(v) { const r = parseSource(v); if (r.ok) load(resetTimingLook(fromWaveDrom(r.value), { keepSizes: true })); },   // a source loaded by a host also starts from the default look
    get value() { return value; } };
}
