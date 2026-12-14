// L5.2: the analyzer's page. A text editor (type or paste a circuit, or one `output = expression` per line), a verdict,
// and the truth table. All text from the person typing goes in with textContent, never as HTML.

import { analyzeText, CAP, machineOnlyMessage, sequentialMessage } from "./analyze.js";
import { shownCell, bestText, circuitFile, csv, functionFile, latexEquations, latexTable, markdown, verilogAssign } from "../../../shared/src/logic/export.js";
import { checkAnswer } from "./check.js";
import { termsMarkdown } from "../../../shared/src/logic/termforms.js";
import { typesetWhenDrawn } from "../../../shared/src/logic/ui.js";
import { mountLogicOutput } from "../../../shared/src/logic/output.js";
import { stepsOf } from "../../../shared/src/logic/steps.js";
import { stepsView } from "../../../shared/src/logic/stepsview.js";
import { toolButton } from "../../../shared/src/shell.js";
import { mountLogicShell } from "../../../shared/src/logic/chrome.js";
import { shows } from "../../../shared/src/tool.js";
import { SV_FILE, mountSvInput } from "../../../shared/src/svinput-panel.js";
import { loadModule } from "../../../shared/src/svinput.js";
import { flatten } from "../../../shared/src/logic/model/sim/flatten.mjs";
import { toCircuit } from "../../../shared/src/logic/model/fsm/circuit.mjs";
import { fsmText, kindText } from "../../../shared/src/logic/machine.js";
import { machineView } from "./machineview.js";

const EXPRESSION_SAMPLES = {
  "Half adder (expressions)": "S = A ^ B\nC = AB\n",
  "Majority of three (expressions)": "M = AB + AC + BC\n",
  "2-to-4 decoder (expressions)": "Y0 = A'B'\nY1 = A'B\nY2 = AB'\nY3 = AB\n",
};
const CIRCUIT_SAMPLES = {
  "Full adder from gates (circuit)": "full_adder_gates",
  "2-bit comparator (circuit)": "comparator_2bit",
  "BCD to 7-segment (circuit)": "bcd_to_7seg",
  "NAND SR latch (circuit, not combinational)": "nand_sr_latch",
  "D flip-flop (circuit, a state machine)": "d_flipflop",
};
// Clocked circuits that toCircuit builds from the model's fsm examples (WB1.2).
const FSM_SAMPLES = {
  "1011 detector (clocked circuit, Mealy)": "fsm/detector_1011",
  "Traffic light (clocked circuit, Moore)": "fsm/traffic_light",
};

const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  for (const k of kids) e.append(k);
  return e;
};

function verdictView(r) {
  const v = r.verdict;
  const box = el("section", { className: "an-verdict" });
  box.setAttribute("aria-live", "polite");
  const [mark, word, tone] = v.stateMachine ? ["✓", "Sequential: a state machine", "yes"] : v.undecided ? ["?", "Cannot decide", "unsure"] : v.combinational ? ["✓", "Combinational", "yes"] : ["✕", "Not combinational", "no"];
  box.dataset.tone = tone;
  box.append(el("h2", {}, el("span", { className: "an-mark", textContent: mark }), ` ${word}`));
  if (v.from === "expressions") box.append(el("p", { textContent: "An expression has no memory and no loops, so what you typed is combinational." }));
  if (v.combinational && v.from !== "expressions") box.append(el("p", { textContent: "No memory, no feedback loop, no tri-state, and every input and output is connected. Every input combination was simulated." }));
  const reasons = v.reasons.filter((x) => x.kind !== "sequential" && !(v.stateMachine && x.kind === "loop"));   // the note below says it
  if (reasons.length) {
    const list = el("ul", { className: "an-reasons" });
    for (const x of reasons) list.append(el("li", {}, el("code", { textContent: x.kind }), ` ${x.message}`));
    box.append(list);
  }
  if (v.stateMachine) {
    const m = r.machine, w = m.storage.length;
    box.append(
      el("p", { textContent: `${w} state bit${w === 1 ? "" : "s"}: ${m.storage.map((b) => `${b.variable} (${b.element})`).join(", ")}. Clock ${m.clock.port}, ${m.clock.edge} edge.` }),
      el("p", { textContent: kindText(m) }));
    const stored = m.verdict.reasons.map((x) => x.message);
    if (stored.length) box.append(el("ul", { className: "an-reasons" }, ...stored.map((t) => el("li", { textContent: t }))));
  } else if (v.sequential) box.append(el("p", { className: "an-note", textContent: sequentialMessage(r) }));
  if (!r.groups.length && !v.combinational && !v.stateMachine) box.append(el("p", { className: "an-note", textContent: "No table is shown for this circuit." }));
  if (r.groups.length && !v.combinational) box.append(el("p", { className: "an-note", textContent: "The table below is the simulator's answer for reference; the reasons above say why it does not describe a combinational circuit." }));
  return box;
}

function tableView(g) {
  const wrap = el("div", { className: "an-table-wrap" });
  const t = el("table", { className: "an-table" });
  const head1 = el("tr", {}, el("th", { rowSpan: 2, textContent: "#", scope: "col", title: "Row number" }), el("th", { colSpan: g.inputs.length, textContent: "Inputs", scope: "colgroup" }), el("th", { colSpan: g.outputs.length, textContent: "Outputs", scope: "colgroup", className: "an-out" }));
  const head2 = el("tr", {});
  g.inputs.forEach((c) => head2.append(el("th", { textContent: c.shown, scope: "col" })));
  g.outputs.forEach((c) => head2.append(el("th", { textContent: c.shown, scope: "col", className: "an-out" })));
  t.append(el("thead", {}, head1, head2));
  const body = el("tbody");
  for (const row of g.rows) {
    const tr = el("tr", {}, el("td", { className: "an-row", textContent: String(row.index) }));
    row.inputs.forEach((b) => tr.append(el("td", { textContent: String(b) })));
    row.outputs.forEach((o) => tr.append(el("td", { className: o === "-" ? "an-out an-dc" : "an-out", textContent: shownCell(o), title: o === "-" ? "X or Z on this row: a don't care" : "" })));
    body.append(tr);
  }
  t.append(body);
  wrap.append(t);
  return wrap;
}

function resultView(r, exporting = true, ctx = {}) {
  const out = el("div", { className: "an-result" });
  if (r.empty) { out.append(el("p", { className: "an-note", textContent: "Type or paste a circuit, or write one line per output such as  Y = A'B + C , or choose a sample." })); return out; }
  if (r.error) { out.append(el("p", { className: "an-error", role: "alert", textContent: r.error })); return out; }
  out.append(verdictView(r));
  if (r.verdict.stateMachine) out.append(machineView(r, { ...ctx, exporting }, { el, button, copyText, download, formCard }));
  if (r.renames?.length) out.append(el("p", { className: "an-info", textContent: `In expressions and equations the inputs are named ${r.renames.map((c) => `${c.id} (${c.shown})`).join(", ")}.` }));
  for (const g of r.groups) {
    const cells = g.rows.length;
    const info = `${g.inputs.length} input${g.inputs.length === 1 ? "" : "s"}, ${g.outputs.length} output${g.outputs.length === 1 ? "" : "s"}, ${cells} rows` + (g.dontCares ? `, ${g.dontCares} don't-care cell${g.dontCares === 1 ? "" : "s"} (X or Z in the simulation, shown as X)` : "");
    out.append(el("p", { className: "an-info", textContent: info }));
    const table = tableView(g);
    out.append(table);
    mountLogicOutput(table, { label: "Truth table" });
  }
  if (r.groups.length) {
    if (exporting) out.append(exportView(r));
    for (const g of r.groups) g.forms.forEach((f, i) => out.append(formCard(f, g.functions[i], r)));
    if (!exporting) for (const bar of out.querySelectorAll(".an-card .an-bar")) bar.remove();
  }
  return out;
}

// ---- L5.3 to L5.5: forms, copy and export ----

function copyText(text, button) {
  const done = () => { const was = button.textContent; button.textContent = "Copied"; setTimeout(() => { button.textContent = was; }, 1200); };
  const fallback = () => { const t = el("textarea", { value: text }); document.body.append(t); t.select(); try { document.execCommand("copy"); done(); } catch { button.textContent = "Copy failed"; } t.remove(); };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
}
function download(name, text, type = "application/json") {
  const a = el("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const button = (label, onclick, title = "") => el("button", { type: "button", textContent: label, title, onclick: (e) => onclick(e.currentTarget) });

/** The assign for the form that costs least: the minimal SOP unless the minimal POS is cheaper. */
function verilogFor(r) {
  return r.groups.flatMap((g) => g.forms.map((f, i) => {
    if (f.error) return `// ${f.name}: ${f.error}`;
    const pos = f.best === "pos";
    return verilogAssign(f, (pos ? f.minimal.pos : f.minimal.sop)[0], g.functions[i], r, pos ? "pos" : "sop");
  })).join("\n") + "\n";
}

function exportView(r) {
  const box = el("section", { className: "an-export" }, el("h3", { textContent: "Copy and export" }));
  const bar = el("div", { className: "an-bar" });
  const all = (fn) => r.groups.map(fn).join("\n\n");
  bar.append(
    button("Copy Markdown", (b) => copyText(markdown(r), b), "The verdict, the table and every form"),
    button("Copy LaTeX table", (b) => copyText(all((g) => latexTable(g, r)), b), "A tabular with one column per bit"),
    button("Copy LaTeX equations", (b) => copyText(all((g) => latexEquations(g.forms)), b), "One aligned block for each output"),
    button("Copy LaTeX, all outputs in one block", (b) => copyText(all((g) => latexEquations(g.forms, { all: true })), b)),
    button("Copy CSV", (b) => copyText(all(csv), b)),
    button("Copy Verilog assign", (b) => copyText(verilogFor(r), b), "From the minimal form that costs least"),
    button("Download function files", () => r.groups.forEach((g) => g.functions.forEach((fn) => download(`${(fn.output ?? fn.id).replace(/[^A-Za-z0-9_-]/g, "_")}.function.json`, functionFile(fn)))), "One function/0.1 file per output bit, for the other logic tools"),
  );
  box.append(bar);
  return box;
}

const line = (label, latex, cost) => el("li", {}, el("span", { className: "an-label", textContent: label }), " ", el("span", { className: "an-math", textContent: `\\(${latex}\\)` }), cost ? el("span", { className: "an-cost", textContent: ` ${cost}` }) : "");
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** B1: the steps to the minimal SOP and to the minimal POS, each folded under its own heading. */
function stepsFor(fn, lazy = false) {
  return ["sop", "pos"].map((kind) => {
    const box = el("details", { className: "st-fold" }, el("summary", { textContent: `Steps to the minimal ${kind === "sop" ? "SOP" : "POS"}` }));
    const fill = () => box.append(stepsView(stepsOf(fn.variables, fn.table, kind, 0), { heading: false }));
    if (!lazy) fill();
    else box.addEventListener("toggle", () => { if (box.open && box.childElementCount === 1) fill(); });   // a machine has many equations: built when opened
    return box;
  });
}

function formCard(f, fn, r, opts = {}) {
  const card = el("section", { className: "an-card" }, el(opts.level === 4 ? "h4" : "h3", { textContent: opts.heading ?? f.name }));
  if (f.error) { card.append(el("p", { className: "an-error", role: "alert", textContent: f.error })); return card; }
  if (f.problems.length) card.append(el("p", { className: "an-error", role: "alert", textContent: `A form did not match the table, so it is not shown as an answer: ${f.problems.join("; ")}` }));
  const cost = (x) => `(${plural(x.terms, "term")}, ${plural(x.literals, "literal")}, ${plural(x.gateInputs, "gate input")})`;
  const list = el("ul", { className: "an-forms" });
  list.append(line("Minterms", f.sigmaLatex), line("Maxterms", f.piLatex));
  list.append(line("Canonical SOP", f.canonical.sop.latex, `(${plural(f.canonical.sop.terms, "term")})`), line("Canonical POS", f.canonical.pos.latex, `(${plural(f.canonical.pos.terms, "term")})`));
  for (const [kind, covers] of [["SOP", f.minimal.sop], ["POS", f.minimal.pos]]) {
    covers.forEach((x, i) => list.append(line(covers.length > 1 ? `Minimal ${kind}, form ${i + 1} of ${covers.length}` : `Minimal ${kind}`, x.latex, cost(x))));
  }
  card.append(list);
  card.append(...stepsFor(fn, opts.lazy));
  if (f.minimal.sop.length > 1 || f.minimal.pos.length > 1) card.append(el("p", { className: "an-note", textContent: "More than one form is equally small, so all are listed. None of them can be reduced further." }));
  card.append(el("p", { className: "an-best" }, el("strong", { textContent: "Cheapest: " }), bestText(f)));
  const bar = el("div", { className: "an-bar" });
  const pos = f.best === "pos";
  bar.append(
    button("Copy LaTeX", (b) => copyText(latexEquations([f]), b)),
    ...(opts.verilog === false ? [] : [button("Copy Verilog assign", (b) => copyText(verilogAssign(f, (pos ? f.minimal.pos : f.minimal.sop)[0], fn, r, pos ? "pos" : "sop") + "\n", b))]),
    button("Download function file", () => download(`${(fn.output ?? fn.id).replace(/[^A-Za-z0-9_-]/g, "_")}.function.json`, functionFile(fn))),
  );
  card.append(bar);
  mountLogicOutput(card, { label: `${f.name} Boolean forms`, formats: () => ({ latex: `${latexEquations([f])}\n`, markdown: termsMarkdown([{ name: opts.heading ?? f.name, forms: f }]) }) });
  return card;
}

// ---- L5.6: check my answer ----

function checkView(c) {
  const out = el("div", { className: "an-check-out" });
  if (c.empty) return out;
  if (c.error) { out.append(el("p", { className: "an-error", role: "alert", textContent: c.error })); return out; }
  for (const x of c.results) {
    const name = x.output ?? "The output";
    if (x.problem) { out.append(el("p", { className: "an-error", role: "alert", textContent: `${name}: ${x.problem}` })); continue; }
    const box = el("div", { className: "an-verdict", role: "status" });
    box.dataset.tone = x.equal ? "yes" : "no";
    box.append(el("h4", {}, el("span", { className: "an-mark", textContent: x.equal ? "✓" : "✕" }), x.equal ? ` ${name} matches on every row (don't cares match anything).` : ` ${name} differs on ${plural(x.total, "row")}${x.total > x.rows.length ? `; the first ${x.rows.length} are listed` : ""}.`));
    if (!x.equal) {
      const t = el("table", { className: "an-table an-diff" });
      const vars = Object.keys(x.rows[0].values);
      t.append(el("thead", {}, el("tr", {}, ...vars.map((v) => el("th", { textContent: v })), el("th", { textContent: "Yours", className: "an-out" }), el("th", { textContent: "Expected", className: "an-out" }))));
      t.append(el("tbody", {}, ...x.rows.map((row) => el("tr", {}, ...vars.map((v) => el("td", { textContent: row.values[v] })), el("td", { textContent: row.yours, className: "an-out" }), el("td", { textContent: row.expected, className: "an-out" })))));
      box.append(el("div", { className: "an-table-wrap" }, t));
    }
    out.append(box);
    mountLogicOutput(box, { label: `${name} answer check` });
  }
  return out;
}

// The page mounts this through index.js, which passes the address bar's parameters (`params`) and hears each analysis (`onResult`).
export function mount(root, { examples = "../../shared/src/logic/model/examples/", params = new URLSearchParams(), onResult = null, features = null, machineOnly = false, mode = null, chrome = false, embedded = false, links, storage } = {}) {
  const can = shows(features, "analyze"), when = (name, ...nodes) => (can(name) ? nodes : []);   // what is left out is not drawn
  const editor = el("textarea", { className: "code-entry an-editor", spellcheck: false, rows: 18, ariaLabel: "Circuit or expressions" });
  editor.setAttribute("autocapitalize", "off");
  const sample = el("select", { ariaLabel: "Sample" }, el("option", { value: "", textContent: "Choose a sample…" }));
  for (const name of [...Object.keys(EXPRESSION_SAMPLES), ...Object.keys(CIRCUIT_SAMPLES), ...Object.keys(FSM_SAMPLES)]) sample.append(el("option", { value: name, textContent: name }));
  const file = el("input", { type: "file", accept: ".json,.txt,.sv,.svh,.v,.vh,application/json,text/plain", multiple: true, hidden: true });
  const upload = toolButton("Open file…", () => file.click(), "A circuit, expressions as text, function files, or SystemVerilog");
  const clear = toolButton("Clear", () => { editor.value = ""; sample.value = ""; run(); editor.focus(); });
  const shell = mountLogicShell(root, { current: "analyze", chrome, options: { embedded, links, storage }, exports: can("export") ? () => exportItems() : null });
  const some = [...when("samples", sample), ...when("files", upload, clear, file)];
  if (some.length) shell.group("Sample and files", ...some);
  const status = el("span", { className: "an-status" });
  const results = el("div", { className: "an-results" });
  // HF5.1: SystemVerilog input, the shared panel. A combinational module becomes the circuit in the editor.
  const svBox = el("details", { className: "an-sv" }, el("summary", { textContent: "SystemVerilog input" }));
  const sv = mountSvInput(svBox, {
    load: loadModule,   // WB1.2: a sequential module is accepted too; the analysis says whether it is a combinational circuit or a state machine
    note: "The import runs in this browser; nothing is uploaded. Code with always_comb loads a synthesis engine (18 MB, once) when you load it. Combinational modules and clocked modules (always_ff) are read.",
    onCircuit: (r) => {
      let circuit = r.circuit;
      if (!circuit) { try { circuit = flatten(r.imported); } catch { circuit = r.imported; } }
      editor.value = `${JSON.stringify(circuit, null, 2)}\n`; sample.value = ""; start = undefined; run();
    },
    // A refused module must not sit above an earlier circuit's verdict and table; the editor's text is kept.
    onRefused: () => { clearTimeout(timer); last = null; results.replaceChildren(); status.textContent = ""; check(); },
  });
  const side = el("div", { className: "an-side" },
    ...when("sv", svBox),
    ...when("input", editor, el("p", { className: "an-hint", textContent: `Expressions: A' or ~A is NOT, AB or A*B is AND, + is OR, ^ is XOR. Circuits: the JSON the Schematic Editor saves. Up to ${CAP} inputs.` })),
    status);
  // L5.6: check my answer, under the editor.
  const expected = el("textarea", { className: "code-entry an-editor an-expected", spellcheck: false, rows: 4, ariaLabel: "Expected answer", placeholder: "Y = A'B + C\nor  Y(A,B,C) = 01101001" });
  const checkOut = el("div", { className: "an-check-out" });
  side.append(...when("check", el("section", { className: "an-check" }, el("h3", { textContent: "Check my answer" }),
    el("p", { className: "an-hint", textContent: "Type what the circuit should do, as an expression or a compact table (first input is the most significant bit, X is a don't care). The first rows where it differs are listed." }),
    expected, checkOut)));
  if (shell.inputs) { shell.inputs.append(side); shell.main.append(results); }
  else shell.main.append(el("div", { className: machineOnly ? "an-layout an-wide" : "an-layout" }, side, results));
  const typesetting = typesetWhenDrawn(shell.main);   // the equations, and the check's, are typeset after every run

  let timer = 0, last = null, start, dontCare = false;   // start: the start code chosen when there is no reset (D2); dontCare: D5
  /** What the Export window offers: the same texts as "Copy and export" under the tables. */
  function exportItems() {
    const r = last;
    if (!r?.groups?.length) return [];
    const all = (fn) => r.groups.map(fn).join("\n\n") + "\n";
    const one = (id, label, name, text) => ({ id, label, files: () => [{ name, text: text() }] });
    return [
      one("markdown", "Markdown", "analysis.md", () => markdown(r)),
      one("latex-table", "LaTeX table", "analysis.table.tex", () => all((g) => latexTable(g, r))),
      one("latex", "LaTeX equations", "analysis.tex", () => all((g) => latexEquations(g.forms))),
      one("latex-all", "LaTeX, all outputs in one block", "analysis.all.tex", () => all((g) => latexEquations(g.forms, { all: true }))),
      one("csv", "CSV", "analysis.csv", () => all(csv)),
      one("verilog", "Verilog assign", "analysis.v", () => verilogFor(r)),
      { id: "function", label: "Function files", files: () => r.groups.flatMap((g) => g.functions.map((fn) => ({ name: `${(fn.output ?? fn.id).replace(/[^A-Za-z0-9_-]/g, "_")}.function.json`, text: functionFile(fn) }))) },
    ];
  }
  const check = () => checkOut.replaceChildren(checkView(checkAnswer(last, expected.value)));
  let ctimer = 0;
  expected.addEventListener("input", () => { clearTimeout(ctimer); ctimer = setTimeout(check, 150); });
  const ctx = { get dontCare() { return dontCare; }, setDontCare: (on) => { dontCare = on; drawResult(); }, setStart: (code) => { start = code; run(); } };
  const drawResult = () => results.replaceChildren(machineOnly && last && !last.empty && !last.error && !last.verdict.stateMachine
    ? el("p", { className: "an-note", textContent: machineOnlyMessage(last, typeof mode === "function" ? mode() : mode) ?? "" })
    : resultView(last, can("export"), ctx));
  const run = () => {
    const r = analyzeText(editor.value, { start });
    last = r;
    drawResult();
    check();
    status.textContent = r.error ? "" : r.empty ? "" : `${r.mode === "circuit" ? "Circuit" : "Expressions"}${r.title ? `: ${r.title}` : ""}`;
    root.dispatchEvent(new CustomEvent("analyzed", { detail: r }));
    shell.say(r.error ?? status.textContent, !!r.error);
    onResult?.(r);
  };
  const soon = () => { clearTimeout(timer); timer = setTimeout(run, 150); };
  editor.addEventListener("input", soon);
  sample.addEventListener("change", async () => {
    const name = sample.value;
    if (!name) return;
    if (name in EXPRESSION_SAMPLES) editor.value = EXPRESSION_SAMPLES[name];
    else if (name in FSM_SAMPLES) {
      try { editor.value = JSON.stringify(toCircuit(await (await fetch(`${examples}${FSM_SAMPLES[name]}.json`)).json()), null, 2) + "\n"; }
      catch { status.textContent = "Could not load the sample."; shell.say(status.textContent, true); return; }
    } else {
      try { editor.value = await (await fetch(`${examples}${CIRCUIT_SAMPLES[name]}.json`)).text(); }
      catch { status.textContent = "Could not load the sample."; shell.say(status.textContent, true); return; }
    }
    run();
  });
  file.addEventListener("change", async () => {
    const files = [...file.files]; file.value = "";
    if (!files.length) return;
    if (files.some((f) => SV_FILE.test(f.name))) { svBox.open = true; sv.open(files); return; }
    const texts = await Promise.all(files.map((f) => f.text()));
    // L1.4: function/0.1 files (from the truth table generator or the solver) become one `output = expression` line each.
    const lines = texts.map((t) => { try { const fn = JSON.parse(t); return fn?.schema === "function/0.1" ? `${fn.output ?? fn.id} = ${expressionOfFunction(fn) ?? "0"}` : null; } catch { return null; } });
    if (lines.every(Boolean)) editor.value = lines.join("\n") + "\n";
    else if (files.length === 1) editor.value = texts[0];
    else { status.textContent = "Open one circuit at a time, or several function files together."; shell.say(status.textContent, true); return; }
    sample.value = ""; run();
  });
  run();
  if (params.get("expected")) { expected.value = params.get("expected"); check(); }   // ?expected=... fills the answer box (for links and screenshots)
  const first = params.get("sample");   // ?sample=2 opens the second sample
  if (first && sample.options[+first]) { sample.selectedIndex = +first; sample.dispatchEvent(new Event("change")); }
  return {
    set: (text) => { editor.value = text; run(); }, run, editor,
    /** The state machine as an fsm/0.1 file (text), or null when the circuit is not a state machine. */
    fsm: () => (last?.machine?.verdict.stateMachine ? fsmText(last.machine) : null),
    /** Show this text (as opening a file does) and return the analysis. */
    load: (text) => { clearTimeout(timer); editor.value = text; sample.value = ""; start = undefined; run(); return last; },
    result: () => last,
    destroy: () => { clearTimeout(timer); clearTimeout(ctimer); typesetting.stop(); shell.destroy(); },
  };
}
