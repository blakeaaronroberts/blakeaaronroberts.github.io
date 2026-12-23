// The simulator pane (SIM1.2): transport, log view and stimulus grid over one circuit. Browser only; the logic is in
// playback.js, log.js and scenario.js, which have no DOM. The page keeps UI state only (cursor, speed, filters,
// breakpoints); the trace is the single source, and any edit of the circuit or the scenario simulates again.
// index.js wraps this in the shared tool interface; the Workbench and the standalone page both mount that.

import { describe } from "../../shared/src/sim/simulate.mjs";
import { bugReport, coverageText, logLines, logText, notYetText, shownAt } from "./log.js";
import { inputWords, isOutputSignal, showWord, wordText } from "./words.js";
import { attachProjectName } from "../../shared/src/shell.js";
import { modeNote } from "./modes.js";
import { leaving } from "../../shared/src/embed.js";
import { createHistory } from "./history.js";
import { createPlayback } from "./playback.js";
import { THEME_PAINT, createSelection, createView, instantOfStep, lanesOf, paintFrom, waveSvg } from "./wave.js";
import { mountOutputActions } from "../../shared/src/output-actions.js";
import { gridFormats, logFormats, waveFormats, wholeRun } from "./output.js";
import { LEVELS, addStep, fit, forceNets, generate, inputsOf, newScenario, parse, pokeInput, removeForce, removeStep, run, setCell, setDuration, setForce, setInitial, setLabel, stateElements, stringify } from "./scenario.js";

/** Every string the pane shows (unapproved until Blake approves them; listed in the batch's Status cell). */
export const STRINGS = {
  run: "Run", pause: "Pause", step: "Step", back: "Back", reset: "Reset", speed: "Speed", goto: "Go to t", go: "Go",
  speeds: ["1 per s", "2 per s", "5 per s", "10 per s", "50 per s"],
  delays: "Unit delays", filter: "Filter", outputs: "Show element outputs", copyLog: "Copy log", copyReport: "Copy report", saveLog: "Save log",
  withCircuit: "Include circuit in report",
  stimulus: "Stimulus", fill: "Fill", fillWith: "with", period: "period", apply: "Apply", clock: "Clock", hold: "Hold",
  openScenario: "Open scenario", saveScenario: "Save scenario", circuit: "Circuit", openCircuit: "Open circuit", inWorkbench: "Open in the Workbench",
  breakpoints: "Breakpoints", breakOn: "Break on", anyChange: "any change", set: "Set", none: "None set.",
  noCircuit: "No circuit loaded.", runNoCircuit: "Nothing to run: no circuit is loaded. Pick one from the Circuit list or open a circuit file.", noInputs: "The circuit has no input ports.",
  beforeRun: "Before the run. Press Step or Run.", copied: "Copied.", copyFailed: "Could not copy. Select the log and copy it by hand.",
  atEnd: "End of the run.",
  undo: "Undo", redo: "Redo", state: "Start state and forces", startState: "Start state", stateOf: "of", force: "Force", forceAt: "at", forceFrom: "from step", forceTo: "to step", addForce: "Add", clearState: "Not set",
  noState: "No start state or force set.", poke: "Poke", pokeTip: "Append a step with this input flipped, from the values at the playhead",
  noStateElements: "The circuit has no flip-flop or latch with stored state.",
  gridLabel: "Stimulus grid: one row per step, one column per input",
  logLabel: "Simulation log",
  waves: "Waveforms", waveZoomIn: "Zoom in", waveZoomOut: "Zoom out", waveFit: "Fit", waveLeft: "Pan left", waveRight: "Pan right", waveUp: "Move up", waveDown: "Move down",
  waveSignals: "Signals", waveNone: "No signals shown.", outputWave: "Waveforms",
  outputLog: "Simulation log", outputGrid: "Stimulus grid",   // names of the outputs in the shared Copy and Export controls (EX1C)
};

const make = (tag, { dataset, ...props } = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  if (dataset) Object.assign(e.dataset, dataset);   // dataset has a getter only, so Object.assign cannot set it on the element
  for (const k of kids) e.append(k);
  return e;
};
const NEXT = { 0: "1", 1: "X", X: "Z", Z: "0" }, PREV = { 0: "Z", Z: "X", X: "1", 1: "0" };
const MAX_LINES = 4000;
const PER_SECOND = [1, 2, 5, 10, 50];

export function createPane(element, options = {}, hooks = {}) {
  const S = STRINGS;
  let circuit = null, scenario = null, result = null, pb = null, notSimulated = [];
  let delays = false, speedIndex = 1, timer = null, outputs = false, match = "", withCircuit = false, lines = [];
  const history = createHistory();
  let breakpoints = [];   // { signal, level? }: the page's list; playback numbers them again after each run
  const store = {
    get(k) { try { return options.storage ? localStorage.getItem(options.storage + k) : null; } catch { return null; } },
    set(k, v) { try { if (options.storage) localStorage.setItem(options.storage + k, v); } catch { /* private window: nothing kept */ } },
  };

  // ---- structure ----
  const btn = (label, onclick, title = "", act = "") => make("button", { type: "button", className: "sim-btn", textContent: label, title, onclick, ...(act ? { dataset: { sim: act } } : {}) });
  const bRun = btn(S.run, () => start()), bPause = btn(S.pause, () => stop()), bStep = btn(S.step, () => step()), bBack = btn(S.back, () => back()), bReset = btn(S.reset, () => reset());
  const speed = make("select", { className: "sim-field", ariaLabel: S.speed, onchange: () => { speedIndex = speed.selectedIndex; if (timer !== null) { stop(); start(); } } }, ...S.speeds.map((s) => make("option", { textContent: s })));
  speed.selectedIndex = speedIndex;
  const gotoInput = make("input", { type: "text", inputMode: "numeric", className: "sim-field sim-num", size: 5, ariaLabel: S.goto, onkeydown: (e) => { if (e.key === "Enter") goto(); } });
  const bGo = btn(S.go, () => goto());
  const delaysBox = make("input", { type: "checkbox", onchange: () => { delays = delaysBox.checked; recompute(true); } });
  const transport = make("div", { className: "sim-transport", role: "toolbar", ariaLabel: "Transport" },
    bRun, bPause, bStep, bBack, bReset,
    make("label", { className: "sim-inline" }, document.createTextNode(S.speed), speed),
    make("label", { className: "sim-inline" }, document.createTextNode(S.goto), gotoInput), bGo,
    make("label", { className: "sim-inline" }, delaysBox, document.createTextNode(S.delays)));
  const status = make("p", { className: "sim-status", role: "status" });
  const coverage = make("p", { className: "sim-coverage" });
  const notYet = make("p", { className: "sim-coverage", dataset: { sim: "not-yet" }, textContent: notYetText() });

  const circuitRow = make("div", { className: "sim-circuit", hidden: true });
  const gridBox = make("div", { className: "sim-gridbox" });
  const fillBox = make("div", { className: "sim-fill" });
  const stateBox = make("div", { className: "sim-state" });
  const bpBox = make("div", { className: "sim-bp" });
  const stim = make("section", { className: "sim-stim", ariaLabel: S.stimulus }, make("h3", { className: "sim-h", textContent: S.stimulus }), fillBox, stateBox, gridBox, bpBox);

  const filterInput = make("input", { type: "search", className: "sim-field", placeholder: S.filter, ariaLabel: S.filter, oninput: () => { match = filterInput.value; relog(); } });
  const outBox = make("input", { type: "checkbox", onchange: () => { outputs = outBox.checked; relog(); } });
  const reportBox = make("input", { type: "checkbox", onchange: () => { withCircuit = reportBox.checked; } });
  const logPre = make("pre", { className: "sim-log", tabIndex: 0, role: "log", ariaLabel: S.logLabel });
  const logBar = make("div", { className: "sim-logbar" }, filterInput,
    make("label", { className: "sim-inline" }, outBox, document.createTextNode(S.outputs)),
    btn(S.copyLog, () => copy(logText(lines)), "", "copy-log"), btn(S.copyReport, () => copy(report()), "", "copy-report"), btn(S.saveLog, () => save("simulation-log.txt", logText(lines), "text/plain"), "", "save-log"),
    make("label", { className: "sim-inline" }, reportBox, document.createTextNode(S.withCircuit)));
  // WAVE2: the waveform view, drawn from the trace. State: which signals are shown and in what order, the zoom window.
  let selection = null, view = null, waveKey = "";
  const waveSvgBox = make("div", { className: "sim-wavesvg", dataset: { sim: "wave" }, onclick: (e) => waveClick(e) });
  const waveList = make("ul", { className: "sim-wavelist", ariaLabel: S.waveSignals });
  const wbtn = (label, fn, act) => btn(label, fn, label, act);
  const waveBar = make("div", { className: "sim-wavebar" }, wbtn("+", () => waveZoom(0.5), "wave-in"), wbtn("-", () => waveZoom(2), "wave-out"), wbtn(S.waveFit, () => { view?.fit(); renderWave(); }, "wave-fit"), wbtn("<", () => { view?.panBy(-0.25); renderWave(); }, "wave-left"), wbtn(">", () => { view?.panBy(0.25); renderWave(); }, "wave-right"));
  waveBar.children[0].ariaLabel = S.waveZoomIn; waveBar.children[1].ariaLabel = S.waveZoomOut; waveBar.children[3].ariaLabel = S.waveLeft; waveBar.children[4].ariaLabel = S.waveRight;
  const waveBody = make("div", { className: "sim-wavebody" }, waveList, waveSvgBox);
  const waveSec = make("section", { className: "sim-wavesec", hidden: true, ariaLabel: S.waves }, make("h3", { className: "sim-h", textContent: S.waves }), waveBar, waveBody);
  const waveWidth = () => Math.max(320, waveSvgBox.clientWidth || 640);
  function waveZoom(f) { view?.zoomBy(f); renderWave(); }
  function waveClick(e) {
    if (!pb || !view) return;
    const rect = waveSvgBox.getBoundingClientRect(), label = 110, w = Math.max(20, waveWidth() - label);
    const step = view.stepAt(e.clientX - rect.left - label, w);
    if (step === null) return;
    const i = instantOfStep(pb.instants, step);
    if (i < 0) return;
    stop(); pb.seek(i); cursorMoved();
  }
  function waveLanes() { return lanesOf(result.trace, selection.visible()); }
  function renderWave() {
    waveSec.hidden = !pb;
    if (!pb) { waveSvgBox.replaceChildren(); waveList.replaceChildren(); waveKey = ""; return; }
    const key = result.trace.signals.join("\u0000");
    if (key !== waveKey) { waveKey = key; selection = createSelection(result.trace); view = createView(result.trace.steps.length); }
    waveList.replaceChildren(...selection.order.map((name, i) => make("li", { className: "sim-waveitem" },
      make("label", { className: "sim-inline" }, make("input", { type: "checkbox", checked: selection.shown.has(name), onchange: () => { selection.toggle(name); renderWave(); } }), document.createTextNode(name)),
      make("button", { type: "button", className: "sim-btn sim-mini", textContent: "^", title: S.waveUp, ariaLabel: `${S.waveUp}: ${name}`, onclick: () => { selection.move(i, i - 1); renderWave(); } }),
      make("button", { type: "button", className: "sim-btn sim-mini", textContent: "v", title: S.waveDown, ariaLabel: `${S.waveDown}: ${name}`, onclick: () => { selection.move(i, i + 1); renderWave(); } }))));
    const lanes = waveLanes();
    waveSvgBox.innerHTML = lanes.length ? waveSvg(lanes, view, { cursor: pb.stepIndex, width: waveWidth(), paint: THEME_PAINT }) : "";
    if (!lanes.length) waveSvgBox.textContent = S.waveNone;
  }
  // SHELL2.13: with dock "host" the stimulus column is three panes in the shared pane classes, for the host's flyout.
  const hosted = options.dock === "host";
  const panes = !hosted ? [] : [["sim-stimulus", S.stimulus, [fillBox, gridBox]], ["sim-state", S.state, [stateBox]], ["sim-breakpoints", S.breakpoints, [bpBox]]].map(([id, title, parts]) => ({
    id, title, element: make("details", { className: "fe-pane sim-pane", open: id === "sim-stimulus", dataset: { pane: id, title } }, make("summary", { className: "label-mono", textContent: title }), ...parts),
  }));
  const logSec = make("section", { className: "sim-logsec" }, make("h3", { className: "sim-h", textContent: "Log" }), logBar, logPre);

  const root = make("div", { className: "sim", tabIndex: -1 }, circuitRow, transport, waveSec, status, coverage, notYet, make("div", { className: "sim-body" }, ...(hosted ? [logSec] : [stim, logSec])));
  if (hosted) root.dataset.dock = "host";
  if (options.embedded) root.dataset.embedded = "true";
  element.replaceChildren(root);
  let proj = null;   // NB3: the project name; output file names start with its stem
  if (!options.embedded) { const titleBar = make("div", { className: "ts sim-titlebar" }); root.prepend(titleBar); proj = attachProjectName(titleBar, "Simulator"); }
  // Copy and Export beside the log, the waveforms and the stimulus grid. The containers stay mounted while their content
  // is redrawn, and the formats are read at each click: the whole run of the log (not only up to the playhead), the
  // waveforms as shown (signals, zoom, cursor), the grid as it is now. The waveform controls go under the whole body
  // (signal list and drawing), not into its flex row. SVG files need resolved colours (a saved file cannot use var()),
  // read from the figure tokens at each export. The waveform's LaTeX and Markdown name the PNG by the same label.
  const figPaint = () => paintFrom((name) => getComputedStyle(document.documentElement).getPropertyValue(name));
  const fileOf = (name) => `${proj ? `${proj.stem()} ` : ""}${name}`;
  const outputs = {
    log: logFormats(() => (result?.ok ? wholeRun(lines, S.outputLog) : null), undefined, figPaint),
    wave: waveFormats(() => (pb && view ? { lanes: waveLanes(), view, cursor: pb.stepIndex, label: S.outputWave, file: fileOf(S.outputWave) } : null), undefined, figPaint),
    grid: gridFormats(() => (circuit && scenario ? { scenario, label: S.outputGrid } : null), undefined, figPaint),
  };
  mountOutputActions(logPre, { embed: !!options.embed, label: () => fileOf(S.outputLog), formats: outputs.log });
  mountOutputActions(waveBody, { embed: !!options.embed, label: () => fileOf(S.outputWave), formats: outputs.wave });
  mountOutputActions(gridBox, { embed: !!options.embed, label: () => fileOf(S.outputGrid), formats: outputs.grid });

  // ---- circuit picker (standalone page only) ----
  if (!options.embedded && options.examples?.length) {
    const workbench = leaving(make("a", { className: "sim-btn", hidden: true, textContent: S.inWorkbench }));
    const loadExample = async () => {
      if (!pick.value) return;
      const x = options.examples[Number(pick.value)];
      workbench.hidden = !(options.workbench && x.id);
      if (!workbench.hidden) workbench.href = options.workbench(x);
      try {
        api.setCircuit(JSON.parse(await (await fetch(x.url)).text()));
        if (x.scenario) api.setScenario(parse(await (await fetch(x.scenario)).text()));   // an example brings a scenario that exercises it
      } catch (e) { say(`Could not open that circuit: ${e.message}`, true); }
    };
    const pick = make("select", { className: "sim-field", ariaLabel: S.circuit, onchange: loadExample }, make("option", { value: "", textContent: `${S.circuit}...` }), ...options.examples.map((x, i) => make("option", { value: String(i), textContent: x.name })));
    const file = make("input", { type: "file", accept: ".json,application/json", hidden: true, onchange: async () => {
      const f = file.files[0]; file.value = "";
      if (f) try { api.setCircuit(JSON.parse(await f.text())); } catch (e) { say(`Could not read that circuit: ${e.message}`, true); }
    } });
    circuitRow.hidden = false;
    circuitRow.append(make("span", { className: "sim-inline", textContent: S.circuit }), pick, btn(S.openCircuit, () => file.click()), file, workbench);
    // BUG31b: open on the first example so Run works at once; a failed load leaves the "no circuit" message.
    if (!circuit) { pick.value = "0"; loadExample(); }
  }

  // ---- helpers ----
  function say(text, error = false) { status.textContent = text; status.dataset.error = error ? "true" : "false"; }
  const signals = () => (result?.ok ? result.trace.signals.filter((s) => !isOutputSignal(s)) : []);
  function report() { return result?.ok ? bugReport({ scenario, trace: result.trace, circuit: withCircuit ? circuit : undefined, engine: options.engine, delays }) : ""; }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); say(S.copied); }
    catch { say(S.copyFailed, true); }
  }
  function save(name, text, type) {
    const a = make("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---- the run ----
  // The host supplies options.sendToTiming(traceText) and does load("trace", text) in Timing. No button: every good run is handed over, failures are silent.
  function pushToTiming(trace) {
    if (typeof options.sendToTiming !== "function") return;
    try { Promise.resolve(options.sendToTiming(JSON.stringify(trace))).catch(() => {}); } catch { /* host not ready */ }
  }
  function recompute(keepTime) {
    const t = keepTime && pb ? pb.t : null;
    stop();
    if (!circuit || !scenario) { result = null; pb = null; lines = []; renderAll(); return; }
    result = run(circuit, scenario, { delays });
    let dropped = 0;
    if (result.ok) {
      pb = createPlayback(result.trace);
      const kept = [];
      for (const b of breakpoints) { try { pb.addBreakpoint(b); kept.push(b); } catch { /* the net is gone */ } }
      if (kept.length < breakpoints.length) dropped = breakpoints.length - kept.length;
      breakpoints = kept;
      if (t !== null) pb.runTo(t);
      hooks.trace?.(result.trace);
      pushToTiming(result.trace);
    } else { pb = null; hooks.trace?.(null); }
    lines = result.ok ? logLines(result.trace, { notSimulated, signals: outputs ? "all" : "nets", match }) : [];
    renderAll();
    if (!result.ok) say(`Cannot simulate: ${result.error}`, true);
    else { cursorMoved(); if (dropped) say(`${dropped} breakpoint(s) removed: the signal is no longer in the circuit.`, true); }
  }
  function relog() { if (result?.ok) lines = logLines(result.trace, { notSimulated, signals: outputs ? "all" : "nets", match }); renderLog(); }

  function stop() { if (timer !== null) { clearTimeout(timer); timer = null; } renderButtons(); }
  function start() {
    if (!pb) { say(!circuit ? S.runNoCircuit : result && !result.ok ? `Cannot simulate: ${result.error}` : S.runNoCircuit, true); return; }
    if (pb.atEnd) pb.reset();
    const tick = () => {
      const r = pb.next();
      cursorMoved();
      if (r.hit) { stop(); say(`Stopped at breakpoint: ${r.hit.signal}${r.hit.level ? ` = ${r.hit.level}` : ""}, t=${pb.t}.`); return; }
      if (!r.moved || pb.atEnd) { stop(); say(S.atEnd); return; }
      timer = setTimeout(tick, 1000 / PER_SECOND[speedIndex]);
    };
    timer = setTimeout(tick, 0);
    renderButtons();
  }
  const step = () => { if (!pb) return; stop(); const r = pb.next(); cursorMoved(); if (r.hit) say(`Breakpoint: ${r.hit.signal}${r.hit.level ? ` = ${r.hit.level}` : ""}.`); else if (!r.moved) say(S.atEnd); };
  const back = () => { if (!pb) return; stop(); pb.prev(); cursorMoved(); };
  const reset = () => { if (!pb) return; stop(); pb.reset(); cursorMoved(); };
  function goto() {
    if (!pb) return;
    const t = Number(gotoInput.value);
    if (gotoInput.value.trim() === "" || !Number.isFinite(t)) { say("Enter a time as a number.", true); return; }
    stop(); pb.runTo(t); cursorMoved();
  }

  // Every edit of the scenario goes through here: one undo step, then the run again at the same time.
  function apply(fn, after) {
    try {
      const next = fn(scenario);
      history.push(scenario); scenario = next;
      persist(); recompute(true); hooks.scenario?.(scenario);
      after?.();
    } catch (e) { say(e.message, true); }
  }
  function undoRedo(direction) {
    const prev = direction === "undo" ? history.undo(scenario) : history.redo(scenario);
    if (!prev) return;
    scenario = prev; persist(); recompute(true); hooks.scenario?.(scenario);
  }

  // ---- drawing ----
  function renderAll() { renderGrid(); renderFill(); renderState(); renderBreakpoints(); renderLog(); renderButtons(); cursorMoved(true); }
  function renderButtons() {
    const ok = !!pb, running = timer !== null;
    bRun.disabled = running; bPause.disabled = !running;
    bStep.disabled = !ok || pb?.atEnd; bBack.disabled = !ok || pb?.atStart; bReset.disabled = !ok || pb?.atStart;
    bGo.disabled = !ok; gotoInput.disabled = !ok;
  }
  function cursorMoved(quiet) {
    renderLog(); renderButtons(); renderWave();
    for (const tr of gridBox.querySelectorAll("tbody tr")) { if (pb && Number(tr.dataset.step) === pb.stepIndex) tr.setAttribute("aria-current", "step"); else tr.removeAttribute("aria-current"); }
    renderPoke();
    if (quiet) return;
    if (!pb) return;
    if (pb.atStart) say(S.beforeRun);
    else say(`t=${pb.t}   step ${pb.stepIndex} of ${result.trace.steps.length - 1}   instant ${pb.index + 1} of ${pb.length}`);
  }
  // The poke row shows each input's level at the playhead (the step it is in; step 0 before the run).
  function renderPoke() {
    const cells = gridBox.querySelectorAll(".sim-poke");
    if (!cells.length || !scenario) return;
    const at = Math.min(Math.max(pb ? pb.stepIndex : 0, 0), scenario.steps.length - 1), now = {};
    scenario.steps.slice(0, at + 1).forEach((st) => Object.assign(now, st.values));
    for (const c of cells) { const level = now[c.dataset.input] ?? "0"; c.textContent = level; c.dataset.level = level; }
    for (const w of inputWords(scenario.inputs)) {
      const cell = gridBox.querySelector(`.sim-pokeword[data-word="${w.last}"]`);
      if (cell) cell.textContent = showWord(wordText(w.bits.map((b) => now[b] ?? "0")));
    }
  }
  function renderLog() {
    if (!circuit) { logPre.textContent = S.noCircuit; return; }
    if (!result) { logPre.textContent = ""; return; }
    if (!result.ok) { logPre.textContent = `error: ${result.error}\n`; return; }
    const cursor = pb ? pb.index : -1;
    let shown = shownAt(lines, cursor);
    const cut = shown.length - MAX_LINES;
    const frag = document.createDocumentFragment();
    if (cut > 0) { frag.append(make("span", { className: "sim-line", dataset: { kind: "note" }, textContent: `(${cut} earlier lines not shown; Copy log has them all)\n` })); shown = shown.slice(cut); }
    for (const l of shown) frag.append(make("span", { className: "sim-line", textContent: l.text + "\n", dataset: { kind: l.kind, now: String(l.index === cursor && cursor >= 0) } }));
    logPre.replaceChildren(frag);
    logPre.scrollTop = logPre.scrollHeight;
  }
  function renderGrid() {
    gridBox.replaceChildren();
    if (!circuit) { gridBox.append(make("p", { className: "sim-note", textContent: S.noCircuit })); return; }
    if (!scenario.inputs.length) { gridBox.append(make("p", { className: "sim-note", textContent: modeNote("no-inputs", options.mode)?.text ?? S.noInputs })); }
    const words = inputWords(scenario.inputs), wordAfter = new Map(words.map((w) => [w.last, w]));
    const head = make("tr", {}, make("th", { textContent: "#" }), make("th", { textContent: "Label" }), make("th", { textContent: "Dur" }),
      ...scenario.inputs.flatMap((n, k) => [make("th", { textContent: n, className: "sim-in" }), ...(wordAfter.has(k) ? [make("th", { textContent: wordAfter.get(k).label, className: "sim-in sim-wordcol" })] : [])]), make("th", {}));
    const body = make("tbody");
    const grid = (function () { const cells = {}; return scenario.steps.map((st) => { for (const n of scenario.inputs) if (Object.hasOwn(st.values ?? {}, n)) cells[n] = st.values[n]; return { ...cells }; }); })();
    scenario.steps.forEach((st, i) => {
      const tr = make("tr", { dataset: { step: String(i) } }, make("td", { className: "sim-idx", textContent: String(i) }));
      tr.append(make("td", {}, make("input", { type: "text", className: "sim-field sim-label", value: st.label ?? "", ariaLabel: `Label of step ${i}`, onchange: (e) => apply((s) => setLabel(s, i, e.target.value)) })));
      tr.append(make("td", {}, make("input", { type: "text", inputMode: "numeric", className: "sim-field sim-num", size: 3, value: String(st.duration), ariaLabel: `Duration of step ${i}`, onchange: (e) => apply((s) => setDuration(s, i, Number(e.target.value))) })));
      scenario.inputs.forEach((n, k) => {
        const level = grid[i][n] ?? "0";
        const inherited = i > 0 && grid[i - 1][n] === level;
        const cell = make("button", { type: "button", className: "sim-cell", textContent: level, ariaLabel: `${n}, step ${i}: ${level}`, dataset: { level, inherited: String(inherited) },
          onclick: (e) => apply((s) => setCell(s, i, n, (e.shiftKey ? PREV : NEXT)[level])),
          onkeydown: (e) => { const k = e.key.toUpperCase(); if (LEVELS.includes(k) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); apply((s) => setCell(s, i, n, k)); } } });
        tr.append(make("td", {}, cell));
        if (wordAfter.has(k)) tr.append(make("td", { className: "sim-wordcell", textContent: showWord(wordText(wordAfter.get(k).bits.map((b) => grid[i][b] ?? "0"))) }));
      });
      tr.append(make("td", { className: "sim-rowbtns" },
        make("button", { type: "button", className: "sim-btn sim-mini", textContent: "+", ariaLabel: `Add a step after step ${i}`, title: "Add a step after this one", onclick: () => apply((s) => addStep(s, i)) }),
        make("button", { type: "button", className: "sim-btn sim-mini", textContent: "−", ariaLabel: `Delete step ${i}`, title: "Delete this step", disabled: scenario.steps.length < 2, onclick: () => apply((s) => removeStep(s, i)) })));
      body.append(tr);
    });
    if (scenario.inputs.length) {
      const poke = make("tr", { className: "sim-pokerow" }, make("td", { className: "sim-idx" }), make("td", { colSpan: 2, className: "sim-pokelabel", textContent: S.poke }));
      scenario.inputs.forEach((n, k) => { poke.append(make("td", {}, make("button", { type: "button", className: "sim-cell sim-poke", title: S.pokeTip, dataset: { input: n, level: "0", inherited: "false" }, ariaLabel: `${S.poke} ${n}`,
        onclick: () => apply((s) => pokeInput(s, n, pb ? pb.stepIndex : 0), () => { if (result?.ok && pb) { pb.runTo(result.trace.steps[result.trace.steps.length - 1].start); cursorMoved(); } }) })));
        if (wordAfter.has(k)) poke.append(make("td", { className: "sim-wordcell sim-pokeword", dataset: { word: String(k) } }));
      });
      poke.append(make("td", {}));
      body.append(poke);
    }
    gridBox.append(make("table", { className: "sim-grid", ariaLabel: S.gridLabel }, make("thead", {}, head), body));
  }
  function renderFill() {
    fillBox.replaceChildren();
    if (!circuit) return;
    const input = make("select", { className: "sim-field", ariaLabel: "Input to fill" }, ...scenario.inputs.map((n) => make("option", { textContent: n })));
    const kind = make("select", { className: "sim-field", ariaLabel: "Pattern" }, make("option", { value: "clock", textContent: S.clock }), ...LEVELS.map((l) => make("option", { value: l, textContent: `${S.hold} ${l}` })));
    const period = make("input", { type: "text", inputMode: "numeric", className: "sim-field sim-num", size: 3, value: "2", ariaLabel: "Clock period in steps" });
    const go = btn(S.apply, () => {
      try {
        apply((s) => kind.value === "clock" ? generate(s, "clock", { input: input.value, period: Number(period.value), high: Math.floor(Number(period.value) / 2) }) : generate(s, "hold", { input: input.value, level: kind.value }));
      } catch (e) { say(e.message, true); }
    });
    const open = make("input", { type: "file", accept: ".json,application/json", hidden: true, onchange: async () => {
      const f = open.files[0]; open.value = "";
      if (!f) return;
      try { const next = parse(await f.text()); history.push(scenario); scenario = next; persist(); recompute(false); hooks.scenario?.(scenario); } catch (e) { say(`Could not open that scenario: ${e.message}`, true); }
    } });
    fillBox.append(make("span", { className: "sim-inline", textContent: S.fill }), input, make("span", { className: "sim-inline", textContent: S.fillWith }), kind,
      make("label", { className: "sim-inline" }, document.createTextNode(S.period), period), go,
      btn(S.undo, () => undoRedo("undo"), "", "undo"), btn(S.redo, () => undoRedo("redo"), "", "redo"),
      btn(S.openScenario, () => open.click()), btn(S.saveScenario, () => save(`${scenario.id}.json`, stringify(scenario), "application/json"), "", "save-scenario"), open);
  }
  // Start state (the stored state of each flip-flop or latch before step 0) and forces (a net held at a level over steps).
  function renderState() {
    stateBox.replaceChildren();
    if (!circuit) return;
    const last = scenario.steps.length - 1;
    const els = stateElements(circuit), nets = forceNets(circuit);
    const initial = scenario.initial ?? {}, forces = scenario.force ?? [];
    const rows = [];
    if (els.length) {
      const el = make("select", { className: "sim-field", ariaLabel: S.startState }, ...els.map((e) => make("option", { value: e.id, textContent: `${e.id} (${e.type})` })));
      const lev = make("select", { className: "sim-field", ariaLabel: "Start level" }, make("option", { value: "", textContent: S.clearState }), ...["0", "1", "X"].map((l) => make("option", { value: l, textContent: l })));
      const sync = () => { lev.value = initial[el.value] ?? ""; };
      el.onchange = sync; sync();
      lev.onchange = () => apply((s) => setInitial(s, el.value, lev.value === "" ? null : lev.value));
      rows.push(make("div", { className: "sim-staterow" }, make("span", { className: "sim-inline", textContent: S.startState }), el, make("span", { className: "sim-inline", textContent: "=" }), lev));
    } else {   // EMB1.7: in a domain mode, a next step (Sequential) or nothing (Combinational)
      const note = modeNote("no-state-elements", options.mode);
      if (!note?.hidden) rows.push(make("p", { className: "sim-note", textContent: note?.text ?? S.noStateElements }));
    }
    if (nets.length) {
      const net = make("select", { className: "sim-field", ariaLabel: S.force }, ...nets.map((n) => make("option", { textContent: n })));
      const lev = make("select", { className: "sim-field", ariaLabel: "Force level" }, ...LEVELS.map((l) => make("option", { textContent: l })));
      const from = make("input", { type: "text", inputMode: "numeric", className: "sim-field sim-num", size: 3, value: "0", ariaLabel: S.forceFrom });
      const to = make("input", { type: "text", inputMode: "numeric", className: "sim-field sim-num", size: 3, value: String(last), ariaLabel: S.forceTo });
      rows.push(make("div", { className: "sim-staterow" }, make("span", { className: "sim-inline", textContent: S.force }), net, make("span", { className: "sim-inline", textContent: "=" }), lev,
        make("label", { className: "sim-inline" }, document.createTextNode(S.forceFrom), from), make("label", { className: "sim-inline" }, document.createTextNode(S.forceTo), to),
        btn(S.addForce, () => apply((s) => setForce(s, { net: net.value, level: lev.value, from: Number(from.value), to: Number(to.value) })), "", "add-force")));
    }
    const list = make("ul", { className: "sim-bplist" });
    const entries = [...Object.entries(initial).map(([id, l]) => ({ text: `${id} starts at ${l}`, label: `start state of ${id}`, remove: () => apply((s) => setInitial(s, id, null)) })),
      ...forces.map((f, i) => ({ text: `${f.net} forced to ${f.level}, steps ${f.from} to ${f.to ?? last}`, label: `force on ${f.net}`, remove: () => apply((s) => removeForce(s, i)) }))];
    if (!entries.length) list.append(make("li", { className: "sim-note", textContent: S.noState }));
    for (const e of entries) list.append(make("li", {}, document.createTextNode(e.text + " "), make("button", { type: "button", className: "sim-btn sim-mini", textContent: "−", ariaLabel: `Remove the ${e.label}`, onclick: e.remove })));
    stateBox.append(make("h3", { className: "sim-h sim-h2", textContent: S.state }), ...rows, list);
  }
  function renderBreakpoints() {
    bpBox.replaceChildren();
    if (!result?.ok) return;
    const sig = make("select", { className: "sim-field", ariaLabel: "Signal" }, ...signals().map((s) => make("option", { textContent: s })));
    const lev = make("select", { className: "sim-field", ariaLabel: "Level" }, make("option", { value: "", textContent: S.anyChange }), ...LEVELS.map((l) => make("option", { value: l, textContent: `= ${l}` })));
    const add = btn(S.set, () => { const b = { signal: sig.value, ...(lev.value ? { level: lev.value } : {}) }; try { pb.addBreakpoint(b); breakpoints.push(b); renderBreakpoints(); } catch (e) { say(e.message, true); } });
    const list = make("ul", { className: "sim-bplist" });
    if (!breakpoints.length) list.append(make("li", { className: "sim-note", textContent: S.none }));
    breakpoints.forEach((b, i) => list.append(make("li", {}, document.createTextNode(`${b.signal}${b.level ? ` = ${b.level}` : ""} `),
      make("button", { type: "button", className: "sim-btn sim-mini", textContent: "−", ariaLabel: `Remove the breakpoint on ${b.signal}`, onclick: () => { breakpoints.splice(i, 1); recompute(true); } }))));
    bpBox.append(make("h3", { className: "sim-h", textContent: S.breakpoints }), make("div", { className: "sim-bprow" }, make("span", { className: "sim-inline", textContent: S.breakOn }), sig, lev, add), list);
  }

  // ---- the scenario is kept per circuit when the page has a storage prefix ----
  const keyOf = () => `scenario/${circuit?.id ?? ""}`;
  function persist() { if (circuit && scenario) store.set(keyOf(), stringify(scenario)); }

  const onKey = (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !(e.target instanceof HTMLInputElement && e.target.type === "text") && ["z", "y"].includes(e.key.toLowerCase())) {
      e.preventDefault(); undoRedo(e.key.toLowerCase() === "y" || e.shiftKey ? "redo" : "undo"); return;
    }
    if (e.target.closest("input, select, textarea, button") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === " ") { e.preventDefault(); if (timer !== null) stop(); else start(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); step(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); back(); }
  };
  for (const n of [root, ...panes.map((x) => x.element)]) n.addEventListener("keydown", onKey);

  const api = {
    panes,
    /** The circuit (an object). The scenario follows it: kept (and fitted) when it fits, else a new one. */
    setCircuit(c) {
      if (!c || typeof c !== "object" || !Array.isArray(c.elements ?? [])) throw new Error("not a circuit file");
      const sameCircuit = circuit && circuit.id === c.id;
      circuit = c;
      try { notSimulated = describe(c).notSimulated; } catch { notSimulated = []; }
      coverage.textContent = coverageText(notSimulated);
      let saved = null;
      if (!sameCircuit || !scenario) { try { const t = store.get(keyOf()); saved = t ? parse(t) : null; } catch { saved = null; } }
      scenario = fit(c, sameCircuit && scenario ? scenario : saved ?? newScenario(c));
      if (!sameCircuit) { breakpoints = []; history.clear(); }
      recompute(sameCircuit);
    },
    /** The Workbench changed mode: draw the mode-aware notes again. */
    refresh() { if (circuit) { renderGrid(); renderState(); } },
    setScenario(s) { if (scenario) history.push(scenario); scenario = circuit ? fit(circuit, s) : s; persist(); recompute(false); },
    get scenario() { return scenario; },
    get trace() { return result?.ok ? result.trace : null; },
    get error() { return result && !result.ok ? result.error : null; },
    get playback() { return pb; },
    /** EX1C: the Copy and Export formats of each generated output ({ log, wave, grid }), as the shared controls read them. */
    get outputs() { return outputs; },
    command(name, args) {
      switch (name) {
        case "run": start(); break;
        case "pause": stop(); break;
        case "step": step(); break;
        case "back": back(); break;
        case "reset": reset(); break;
        case "goto": gotoInput.value = String(args); goto(); break;
        default: throw new Error(`unknown command "${name}"`);
      }
    },
    destroy() { stop(); for (const x of panes) x.element.remove(); element.replaceChildren(); },
  };
  renderAll();
  say(S.noCircuit);
  return api;
}
