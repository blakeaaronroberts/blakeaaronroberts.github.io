// The Import SystemVerilog panel (F22.1b): paste or open .sv files, pick the top module, see the problems with their lines, and
// replace the figure after a confirm (one Undo brings the old figure back). The work is svjob.js's: a Worker, 20 seconds, 200 KB.
// The panel only builds the dialog and keeps its state; the editor gives it `replace(circuitText)` (an undoable load).

import { fill, SVPANEL, SVHTML } from "./strings.js";
import { MAX_INPUT_BYTES, candidateTops, endWarmWorker, formatProblem, prepareFiles, runImport } from "../../shared/src/svjob.js";
import { hydrateSelects, uiSelectHtml } from "../../shared/src/editor/ui-select.js";
import { lineRange } from "../../shared/src/svinput.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export { lineRange };

export function createSvPanel({ root, buttonClass, replace, run = runImport }) {
  let dialog = null, el = null;
  const state = { files: [{ name: "pasted.sv", text: "" }], current: 0, result: null, token: 0, keys: [] };

  const build = () => {
    root.insertAdjacentHTML("beforeend", `
      <dialog class="fe-sv-dialog" aria-labelledby="fe-sv-title">
        <h2 id="fe-sv-title">${SVHTML.importSystemVerilog}</h2>
        <p class="fe-sv-note">The import runs in this browser; nothing is uploaded. Code with <code>${SVHTML.alwaysComb}</code> or <code>${SVHTML.alwaysFf}</code> loads a synthesis engine (18 MB, once) when you import it. The limit is ${MAX_INPUT_BYTES / 1024} KB in all.</p>
        <div class="fe-sv-bar">
          <button type="button" class="${buttonClass} fe-sv-open">${SVHTML.openSv}</button>
          <input type="file" class="fe-sv-file" accept=".sv,.v,.svh,.vh,text/plain" multiple hidden>
          <label class="fe-sv-which-label" hidden>File ${uiSelectHtml({ label: SVPANEL.file, attrs: { "data-sv": "which" } })}</label>
          <label>Top module ${uiSelectHtml({ label: SVPANEL.topModule, options: [["", "automatic"]], attrs: { "data-sv": "top" } })}</label>
        </div>
        <textarea class="code-entry fe-sv-text" spellcheck="false" rows="14" aria-label="${SVHTML.systemverilogSource}" placeholder="${SVHTML.pasteSystemVerilogHereOrOpen}"></textarea>
        <p class="fe-sv-status" role="status" aria-live="polite"></p>
        <div class="fe-sv-engine" hidden>
          <progress class="fe-sv-progress" max="1" value="0" aria-label="${SVPANEL.synthesisEngineDownload}"></progress>
          <span class="fe-sv-engine-text" role="status" aria-live="polite"></span>
          <button type="button" class="${buttonClass} fe-sv-ask-yes" hidden>${SVHTML.download}</button>
          <button type="button" class="${buttonClass} fe-sv-ask-no" hidden>${SVHTML.notNow}</button>
          <button type="button" class="${buttonClass} fe-sv-cancel">${SVHTML.cancel}</button>
        </div>
        <p class="fe-sv-stored" hidden>${SVHTML.keptInThisBrowserSo}</p>
        <ol class="fe-sv-problems"></ol>
        <p class="fe-sv-confirm" hidden></p>
        <div class="fe-sv-actions">
          <button type="button" class="${buttonClass} fe-sv-run">${SVHTML.import}</button>
          <button type="button" class="${buttonClass} fe-sv-replace" hidden>${SVHTML.replaceTheFigure}</button>
          <button type="button" class="${buttonClass} fe-sv-close">${SVHTML.close}</button>
        </div>
      </dialog>`);
    dialog = root.querySelector(".fe-sv-dialog");
    hydrateSelects(dialog, dialog.ownerDocument);
    const q = (s) => dialog.querySelector(s);
    el = { text: q(".fe-sv-text"), status: q(".fe-sv-status"), problems: q(".fe-sv-problems"), top: q('[data-sv="top"]'), which: q('[data-sv="which"]'),
      whichLabel: q(".fe-sv-which-label"), file: q(".fe-sv-file"), run: q(".fe-sv-run"), replace: q(".fe-sv-replace"), confirm: q(".fe-sv-confirm"),
      engine: q(".fe-sv-engine"), progress: q(".fe-sv-progress"), engineText: q(".fe-sv-engine-text"), askYes: q(".fe-sv-ask-yes"), askNo: q(".fe-sv-ask-no"), cancel: q(".fe-sv-cancel"), stored: q(".fe-sv-stored") };

    el.text.addEventListener("input", () => { state.files[state.current].text = el.text.value; invalidate(); });
    el.top.addEventListener("change", invalidate);
    el.which.addEventListener("change", () => { state.current = Number(el.which.value); el.text.value = state.files[state.current].text; });
    q(".fe-sv-open").addEventListener("click", () => el.file.click());
    el.file.addEventListener("change", openFiles);
    el.run.addEventListener("click", importNow);
    el.replace.addEventListener("click", replaceNow);
    q(".fe-sv-close").addEventListener("click", () => dialog.close());
    el.cancel.addEventListener("click", () => state.abort?.abort());
    dialog.addEventListener("close", () => { state.token++; state.abort?.abort(); endWarmWorker(); });   // an answer that arrives after the panel is closed is dropped; the kept engine Worker ends
    el.problems.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-key]");
      if (b) showLine(b.dataset.key, Number(b.dataset.line));
    });
  };

  const say = (text, error = false) => { el.status.textContent = text; el.status.classList.toggle("fe-sv-error", error); };
  const listFiles = () => {
    el.which.options = state.files.map((f, i) => [String(i), f.name]); el.which.value = String(state.current);
    el.whichLabel.hidden = state.files.length < 2;
  };
  /** Anything the result depended on changed: the confirm goes away, the problems stay until the next run. */
  function invalidate() { state.result = null; el.replace.hidden = true; el.confirm.hidden = true; }

  async function openFiles() {
    const chosen = [...el.file.files];
    el.file.value = "";
    if (!chosen.length) return;
    const big = chosen.find((f) => f.size > MAX_INPUT_BYTES);
    if (big) { say(fill(SVPANEL.isTooLargeKBAnd, { name: big.name, count: Math.ceil(big.size / 1024), MAX_INPUT_BYTES: MAX_INPUT_BYTES / 1024 }), true); return; }
    state.files = await Promise.all(chosen.map(async (f) => ({ name: f.name, text: await f.text() })));
    state.current = 0;
    el.text.value = state.files[0].text;
    listFiles(); invalidate();
    el.problems.innerHTML = "";
    say(fill(SVPANEL.opened, { list: state.files.map((f) => f.name).join(", ") }));
  }

  function showLine(key, line) {
    const i = state.keys.indexOf(key);
    if (i >= 0 && i !== state.current) { state.current = i; el.text.value = state.files[i].text; listFiles(); }
    const [a, b] = lineRange(el.text.value, line);
    el.text.focus();
    el.text.setSelectionRange(a, b);
    const lineHeight = parseFloat(getComputedStyle(el.text).lineHeight) || 18;
    el.text.scrollTop = Math.max(0, (line - 3) * lineHeight);
  }

  function showProblems(problems) {
    el.problems.innerHTML = problems.map((p) => {
      const text = esc(formatProblem(p));
      return p.file && p.line ? `<li><button type="button" class="fe-sv-problem" data-key="${esc(p.file)}" data-line="${p.line}" data-tip="${SVHTML.selectThisLine}">${text}</button></li>` : `<li>${text}</li>`;
    }).join("");
  }

  function fillTops(names, chosen) {
    el.top.options = [["", "automatic"], ...names.map((n) => [n, n])]; el.top.value = names.includes(chosen) ? chosen : "";
  }

  const mb = (bytes) => (bytes / 1e6).toFixed(1);
  const hideEngine = () => { el.engine.hidden = true; el.askYes.hidden = el.askNo.hidden = true; el.cancel.hidden = false; el.progress.value = 0; };
  /** The engine's download and the run after it: a bar, the numbers, and Cancel. */
  function onProgress(e) {
    el.engine.hidden = false;
    if (e.kind === "download") {
      const whole = e.totalAll > 0 && e.doneAll >= e.totalAll;
      el.progress.value = e.totalAll ? e.doneAll / e.totalAll : 0;
      el.engineText.textContent = whole ? SVPANEL.preparingTheSynthesisEngine : fill(SVPANEL.downloadingTheSynthesisEngineOf, { doneAll: mb(e.doneAll), totalAll: e.totalAll ? mb(e.totalAll) : "?" });
    } else if (e.kind === "cache") {
      el.stored.hidden = false;   // the engine is kept in this browser (F22.1c-3)
      if (e.state === "hit") { el.progress.removeAttribute("value"); el.engineText.textContent = SVPANEL.preparingTheSynthesisEngine; }   // from the cache: nothing downloads
    } else if (e.kind === "ready") {
      el.progress.value = 1;
      el.engineText.textContent = SVPANEL.synthesising;
    }
  }
  /** Data Saver: ask before spending 18 MB; otherwise just go on. */
  function onAsk(bytes) {
    if (!navigator.connection?.saveData) return Promise.resolve(true);
    return new Promise((resolve) => {
      el.engine.hidden = false;
      el.progress.value = 0;
      el.engineText.textContent = fill(SVPANEL.theSynthesisEngineIsMB, { e6: Math.round(bytes / 1e6) });
      el.askYes.hidden = el.askNo.hidden = false;
      const answer = (yes) => { el.askYes.hidden = el.askNo.hidden = true; el.askYes.onclick = el.askNo.onclick = null; resolve(yes); };
      el.askYes.onclick = () => answer(true);
      el.askNo.onclick = () => answer(false);
    });
  }
  const reasonOf = (p) => p.message.replace(/^Yosys could not turn \S+ into gates: /, "").replace(/^The synthesis engine could not be downloaded: /, "").replace(/\.$/, "");

  async function importNow() {
    const prepared = prepareFiles(state.files);
    state.keys = prepared.files ? Object.keys(prepared.files) : [];
    el.problems.innerHTML = "";
    invalidate();
    if (prepared.error) { say(prepared.error, true); return; }
    const token = ++state.token;
    el.run.disabled = true;
    say(SVPANEL.importing);
    const top = el.top.value || undefined;
    const abort = state.abort = new AbortController();
    const r = await run(prepared.files, { top }, { synthesis: true, signal: abort.signal, onProgress, onAsk });
    if (token !== state.token) return;
    hideEngine();
    el.run.disabled = false;
    if (!r.circuit) {
      showProblems(r.problems);
      const tops = candidateTops(r.problems);
      const cancelled = r.problems.find((p) => p.construct === "cancel");
      const engineProblem = r.problems.find((p) => p.construct === "engine" || /synthesis engine/.test(p.message));
      if (cancelled) say(SVPANEL.theImportWasCancelled);
      else if (engineProblem) say(fill(SVPANEL.theSynthesisEngineCouldNot, { engineProblem: reasonOf(engineProblem) }), true);
      else if (tops.length) { fillTops(tops, null); say(SVPANEL.moreThanOneModuleCould, true); }
      else say(fill(SVPANEL.problemNothingWasImported, { count: r.problems.length, count2: r.problems.length === 1 ? "" : "s" }), true);
      return;
    }
    state.result = r.circuit;
    const modules = Object.keys(r.circuit.modules ?? {});
    fillTops([r.circuit.id, ...modules].filter((n, i, a) => n && a.indexOf(n) === i), top ?? null);
    showProblems(r.problems);
    say(fill(SVPANEL.importedElements, { id: r.circuit.id, count: r.circuit.elements.length, count2: modules.length ? `, ${modules.length} module${modules.length === 1 ? "" : "s"}` : "" }));
    el.confirm.textContent = SVPANEL.replaceTheFigureWithThis;
    el.confirm.hidden = false;
    el.replace.hidden = false;
  }

  function replaceNow() {
    if (!state.result) return;
    try {
      replace(JSON.stringify(state.result, null, 2) + "\n");
      dialog.close();
    } catch (e) { say(fill(SVPANEL.theFigureCouldNotBe, { message: e.message }), true); }
  }

  return {
    open() {
      if (!dialog) build();
      listFiles();
      dialog.showModal();
      el.text.focus();
    },
  };
}
