// The SystemVerilog input panel (HF5.1), browser only. Any tool page mounts it into an element of its own:
//
//   import { mountSvInput } from "../../../shared/src/svinput-panel.js";      // and load shared/svinput.css
//   const sv = mountSvInput(host, { onCircuit: (r) => ... });                  // r: loadCombinational's ok result
//   sv.open(fileList)                                                          // files chosen elsewhere: shown and loaded
//   sv.destroy()                                                               // stops a run and the kept engine Worker
//
// It reads, imports and checks (svinput.js); what to do with a combinational circuit is the host's. All text from the
// person or the importer goes in with textContent, never as HTML.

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
  const openButton = button("Open .sv…", () => fileInput.click());
  const which = el("select", {});
  const whichLabel = el("label", { hidden: true }, "File ", which);
  const topSelect = el("select", {});
  const text = el("textarea", { className: "code-entry svin-text", spellcheck: false, rows: 12, ariaLabel: "SystemVerilog source", placeholder: "Paste SystemVerilog here, or open a .sv file." });
  text.setAttribute("autocapitalize", "off");
  text.setAttribute("wrap", "off");
  const status = el("p", { className: "svin-status" });
  status.setAttribute("role", "status");
  const progress = el("progress", { max: 1, value: 0, ariaLabel: "Synthesis engine download" });
  const engineText = el("span", {});
  engineText.setAttribute("role", "status");
  const yes = button("Download"), no = button("Not now"), cancel = button("Cancel", () => abort?.abort());
  const engine = el("div", { className: "svin-bar", hidden: true }, progress, engineText, yes, no, cancel);
  const stored = el("p", { className: "svin-hint", hidden: true, textContent: "Kept in this browser so it downloads once. Clearing site data removes it." });
  const problems = el("ol", { className: "svin-problems" });
  const loadButton = button("Load module", () => run());

  const note = el("p", { className: "svin-hint", textContent: noteText ?? `The import runs in this browser; nothing is uploaded. Code with always_comb loads a synthesis engine (18 MB, once) when you load it. Combinational modules only. The limit is ${MAX_INPUT_BYTES / 1024} KB in all.` });
  const root = el("div", { className: "svin" }, note,
    el("div", { className: "svin-bar" }, openButton, fileInput, whichLabel, el("label", {}, "Top module ", topSelect)),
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
      b.setAttribute("data-tip", "Select this line");
      return el("li", {}, b);
    }));
  }

  /** The engine's download and the run after it: a bar, the numbers, and Cancel. */
  function onProgress(e) {
    engine.hidden = false;
    if (e.kind === "download") {
      const whole = e.totalAll > 0 && e.doneAll >= e.totalAll;
      progress.value = e.totalAll ? e.doneAll / e.totalAll : 0;
      engineText.textContent = whole ? "Preparing the synthesis engine" : `Downloading the synthesis engine, ${mb(e.doneAll)} of ${e.totalAll ? mb(e.totalAll) : "?"} MB (once)`;
    } else if (e.kind === "cache") {
      stored.hidden = false;
      if (e.state === "hit") { progress.removeAttribute("value"); engineText.textContent = "Preparing the synthesis engine"; }
    } else if (e.kind === "ready") {
      progress.value = 1;
      engineText.textContent = "Synthesising";
    }
  }
  /** Data Saver: ask before spending 18 MB; otherwise just go on. */
  function onAsk(bytes) {
    if (!navigator.connection?.saveData) return Promise.resolve(true);
    return new Promise((resolve) => {
      engine.hidden = false;
      progress.value = 0;
      engineText.textContent = `The synthesis engine is ${Math.round(bytes / 1e6)} MB. Download it now?`;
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
    say("Importing…");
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
      say(`Loaded module ${r.top}.`);
      onCircuit(r);
      return;
    }
    showProblems(r.problems);
    if (r.kind === "refused" || r.kind === "import") onRefused(r);   // the host takes down what it showed for an earlier module
    if (r.kind === "cancel") say("The import was cancelled.");
    else if (r.kind === "input") { problems.replaceChildren(); say(r.problems[0].message, true); }
    else if (r.kind === "engine") say(`The synthesis engine could not be loaded (${reasonOf(r.problems.find((p) => p.construct === "engine" || /synthesis engine/.test(p.message)))}). Structural code still loads; code with always_comb needs it. Try again.`, true);
    else if (r.kind === "top") { fillTops(r.tops, null); say("More than one module could be the top. Choose one, then load again.", true); }
    else if (r.sequential) say("Refused: this is a sequential module. It has state, so it has no truth table; the analyzer takes combinational logic only.", true);
    else if (r.kind === "refused") say("Refused: this module is not combinational.", true);
    else say(`${plural(r.problems.length, "problem")}; nothing was loaded.`, true);
  }

  async function open(chosen) {
    const list = [...chosen];
    if (!list.length) return;
    const big = list.find((f) => f.size > MAX_INPUT_BYTES);
    if (big) { say(`${big.name} is too large: ${Math.ceil(big.size / 1024)} KB, and the limit is ${MAX_INPUT_BYTES / 1024} KB in all.`, true); return; }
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
