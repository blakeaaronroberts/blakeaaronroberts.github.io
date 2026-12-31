// The SystemVerilog input panel (HF5.1), browser only. Any tool page mounts it into an element of its own:
//
//   import { mountSvInput } from "../../../shared/src/svinput-panel.js";      // and load shared/svinput.css
//   const sv = mountSvInput(host, { onCircuit: (r) => ... });                  // r: loadCombinational's ok result
//   sv.open(fileList)                                                          // files chosen elsewhere: shown and loaded
//   sv.destroy()                                                               // stops a run and the kept engine Worker
//
// It reads, imports and checks (svinput.js); what to do with a combinational circuit is the host's. All text from the
// person or the importer goes in with textContent, never as HTML.

import { fill, SVINPUT } from "./strings.js";
import { MAX_INPUT_BYTES, endWarmWorker, formatProblem } from "./svjob.js";
import { lineRange, loadCombinational } from "./svinput.js";

export const SV_FILE = /\.(sv|svh|v|vh)$/i;

const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  for (const k of kids) e.append(k);
  return e;
};
const button = (label, onclick) => el("button", { type: "button", textContent: label, onclick });
const mb = (bytes) => (bytes / 1e6).toFixed(1);
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const reasonOf = (p) => p.message.replace(/^Yosys could not turn \S+ into gates: /, "").replace(/^The synthesis engine could not be downloaded: /, "").replace(/\.$/, "");

export function mountSvInput(host, { onCircuit = () => {}, onRefused = () => {}, load = loadCombinational, note: noteText } = {}) {
  let files = [{ name: "pasted.sv", text: "" }], current = 0, token = 0, abort = null, keys = [];

  const fileInput = el("input", { type: "file", accept: ".sv,.v,.svh,.vh,text/plain", multiple: true, hidden: true });
  const openButton = button(SVINPUT.openSv, () => fileInput.click());
  const which = el("select", {});
  const whichLabel = el("label", { hidden: true }, SVINPUT.file, which);
  const topSelect = el("select", {});
  const text = el("textarea", { className: "code-entry svin-text", spellcheck: false, rows: 12, ariaLabel: SVINPUT.systemverilogSource, placeholder: SVINPUT.pasteSystemVerilogHereOrOpen });
  text.setAttribute("autocapitalize", "off");
  text.setAttribute("wrap", "off");
  const status = el("p", { className: "svin-status" });
  status.setAttribute("role", "status");
  const progress = el("progress", { max: 1, value: 0, ariaLabel: SVINPUT.synthesisEngineDownload });
  const engineText = el("span", {});
  engineText.setAttribute("role", "status");
  const yes = button(SVINPUT.download), no = button(SVINPUT.notNow), cancel = button(SVINPUT.cancel, () => abort?.abort());
  const engine = el("div", { className: "svin-bar", hidden: true }, progress, engineText, yes, no, cancel);
  const stored = el("p", { className: "svin-hint", hidden: true, textContent: SVINPUT.keptInThisBrowserSo });
  const problems = el("ol", { className: "svin-problems" });
  const loadButton = button(SVINPUT.loadModule, () => run());

  const note = el("p", { className: "svin-hint", textContent: noteText ?? fill(SVINPUT.theImportRunsInThis, { MAX_INPUT_BYTES: MAX_INPUT_BYTES / 1024 }) });
  const root = el("div", { className: "svin" }, note,
    el("div", { className: "svin-bar" }, openButton, fileInput, whichLabel, el("label", {}, SVINPUT.topModule, topSelect)),
    text, el("div", { className: "svin-bar" }, loadButton), engine, stored, status, problems);
  host.append(root);

  const say = (message, error = false) => { status.textContent = message; status.classList.toggle("svin-error", error); };
  const listFiles = () => {
    which.replaceChildren(...files.map((f, i) => el("option", { value: String(i), textContent: f.name, selected: i === current })));
    whichLabel.hidden = files.length < 2;
  };
  const fillTops = (names, chosen) => topSelect.replaceChildren(
    el("option", { value: "", textContent: "automatic" }), ...names.map((n) => el("option", { value: n, textContent: n, selected: n === chosen })));
  /** The source changed: the last run's problems no longer point at it. */
  const clearResult = () => { problems.replaceChildren(); say(""); };
  const hideEngine = () => { engine.hidden = true; yes.hidden = no.hidden = true; progress.value = 0; };

  function showLine(file, line) {
    const i = keys.indexOf(file);
    if (i >= 0 && i !== current) { current = i; text.value = files[i].text; listFiles(); }
    const [a, b] = lineRange(text.value, line);
    text.focus();
    text.setSelectionRange(a, b);
    const lineHeight = parseFloat(getComputedStyle(text).lineHeight) || 18;
    text.scrollTop = Math.max(0, (line - 3) * lineHeight);
  }
  function showProblems(list) {
    problems.replaceChildren(...list.map((p) => {
      if (!(p.file && p.line)) return el("li", { textContent: formatProblem(p) });
      const b = button(formatProblem(p), () => showLine(p.file, p.line));
      b.setAttribute("data-tip", SVINPUT.selectThisLine);
      return el("li", {}, b);
    }));
  }

  /** The engine's download and the run after it: a bar, the numbers, and Cancel. */
  function onProgress(e) {
    engine.hidden = false;
    if (e.kind === "download") {
      const whole = e.totalAll > 0 && e.doneAll >= e.totalAll;
      progress.value = e.totalAll ? e.doneAll / e.totalAll : 0;
      engineText.textContent = whole ? SVINPUT.preparingTheSynthesisEngine : fill(SVINPUT.downloadingTheSynthesisEngineOf, { doneAll: mb(e.doneAll), totalAll: e.totalAll ? mb(e.totalAll) : "?" });
    } else if (e.kind === "cache") {
      stored.hidden = false;
      if (e.state === "hit") { progress.removeAttribute("value"); engineText.textContent = SVINPUT.preparingTheSynthesisEngine; }
    } else if (e.kind === "ready") {
      progress.value = 1;
      engineText.textContent = SVINPUT.synthesising;
    }
  }
  /** Data Saver: ask before spending 18 MB; otherwise just go on. */
  function onAsk(bytes) {
    if (!navigator.connection?.saveData) return Promise.resolve(true);
    return new Promise((resolve) => {
      engine.hidden = false;
      progress.value = 0;
      engineText.textContent = fill(SVINPUT.theSynthesisEngineIsMB, { e6: Math.round(bytes / 1e6) });
      yes.hidden = no.hidden = false;
      const answer = (ok) => { yes.hidden = no.hidden = true; yes.onclick = no.onclick = null; resolve(ok); };
      yes.onclick = () => answer(true);
      no.onclick = () => answer(false);
    });
  }

  async function run() {
    const mine = ++token;
    keys = [];
    clearResult();
    hideEngine();
    loadButton.disabled = true;
    say(SVINPUT.importing);
    abort = new AbortController();
    const top = topSelect.value || undefined;
    let r;
    try {
      r = await load(files, { top }, { signal: abort.signal, onProgress, onAsk });
    } catch (e) {
      r = { ok: false, kind: "import", tops: [], files: {}, problems: [{ file: null, line: null, column: null, construct: "import", message: e.message }] };
    }
    if (mine !== token) return;
    keys = Object.keys(r.files ?? {});
    hideEngine();
    loadButton.disabled = false;
    if (r.ok) {
      const modules = Object.keys(r.imported.modules ?? {});
      fillTops([r.top, ...modules].filter((n, i, a) => n && a.indexOf(n) === i), top ?? null);
      showProblems(r.problems ?? []);   // the import's warnings, if any
      say(fill(SVINPUT.loadedModule, { top: r.top }));
      onCircuit(r);
      return;
    }
    showProblems(r.problems);
    if (r.kind === "refused" || r.kind === "import") onRefused(r);   // the host takes down what it showed for an earlier module
    if (r.kind === "cancel") say(SVINPUT.theImportWasCancelled);
    else if (r.kind === "input") { problems.replaceChildren(); say(r.problems[0].message, true); }
    else if (r.kind === "engine") say(fill(SVINPUT.theSynthesisEngineCouldNot, { message: reasonOf(r.problems.find((p) => p.construct === "engine" || /synthesis engine/.test(p.message))) }), true);
    else if (r.kind === "top") { fillTops(r.tops, null); say(SVINPUT.moreThanOneModuleCould, true); }
    else if (r.sequential) say(SVINPUT.refusedThisIsASequential, true);
    else if (r.kind === "refused") say(SVINPUT.refusedThisModuleIsNot, true);
    else say(fill(SVINPUT.nothingWasLoaded, { count: plural(r.problems.length, "problem") }), true);
  }

  async function open(chosen) {
    const list = [...chosen];
    if (!list.length) return;
    const big = list.find((f) => f.size > MAX_INPUT_BYTES);
    if (big) { say(fill(SVINPUT.isTooLargeKBAnd, { name: big.name, count: Math.ceil(big.size / 1024), MAX_INPUT_BYTES: MAX_INPUT_BYTES / 1024 }), true); return; }
    files = await Promise.all(list.map(async (f) => ({ name: f.name, text: await f.text() })));
    current = 0;
    text.value = files[0].text;
    listFiles();
    fillTops([], null);
    await run();
  }

  text.addEventListener("input", () => { files[current].text = text.value; });
  which.addEventListener("change", () => { current = Number(which.value); text.value = files[current].text; });
  fileInput.addEventListener("change", () => { const chosen = [...fileInput.files]; fileInput.value = ""; open(chosen); });
  listFiles();
  fillTops([], null);

  return {
    el: root,
    open,
    load: run,
    /** Put source in the box (one file). */
    set(source, name = "pasted.sv") { files = [{ name, text: source }]; current = 0; text.value = source; listFiles(); fillTops([], null); clearResult(); },
    destroy() { token++; abort?.abort(); endWarmWorker(); root.remove(); },
  };
}
