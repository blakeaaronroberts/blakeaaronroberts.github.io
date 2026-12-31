// L1.1 and HF4.2: truth table generator page. Two ways in (expressions, or rows entered by hand), one table, every output's
// minterms, maxterms and forms (from ../../../shared/src/logic/termforms.js), copy and export.
// All text from the person typing goes in with textContent, never as HTML.

import { CAP, parseVariableList, fromExpressions, blank, nextCell, setCell, setVariables, setOutputNames, addOutput, removeOutput, groupOf, toFunctions, fromFunctions, markdownTable, latexTable, csvTable, shownCell, addInput, removeInput, retyping, fromPasted, idOfShown } from "../../../shared/src/logic/table.js";
import { functionFile, bestText } from "../../../shared/src/logic/export.js";
import { formsForState, formPieces, listPieces, buildExport, MISSING_EXPORTS, termsMarkdown, termsLatex } from "../../../shared/src/logic/termforms.js";
import { el, button, floatLabel, fileName, copyText, download, typesetWhenDrawn } from "../../../shared/src/logic/ui.js";
import { mountLogicOutput } from "../../../shared/src/logic/output.js";
import { toolButton } from "../../../shared/src/shell.js";
import { mountLogicShell } from "../../../shared/src/logic/chrome.js";
import { shows } from "../../../shared/src/tool.js";
import { S, fill, count } from "./strings.js";

const SAMPLES = Object.fromEntries(["F = A ^ B\n", "M = AB + AC + BC\n", "S = A ^ B\nC = AB\n", "X = (AB)'\nY = A' + B'\n"].map((t, i) => [S.samples[i], t]));

/** The copy buttons for the forms: [export id in termforms.js, label, tooltip]. */
const FORM_EXPORTS = [["forms-markdown", "markdown"], ["forms-latex", "latex"], ["forms-latex-all", "latexAll"], ["forms-csv", "csv"], ["forms-verilog", "verilog"]]
  .map(([id, k]) => [id, S.formExports[k].label, S.formExports[k].title]);

/** One labelled equation, given as TeX pieces: each is typeset on its own, so a long one wraps between them. */
const line = (label, pieces, cost) => el("li", {}, el("span", { className: "an-label", textContent: label }), " ",
  ...pieces.flatMap((p) => [el("span", { className: "an-math", textContent: `\\(${p}\\)` }), " "]),
  cost ? el("span", { className: "an-cost", textContent: cost }) : "");

/** One output's minterm and maxterm lists, canonical forms, every smallest form and the cheapest, as the analyzer shows them. */
function formCard(f) {
  const card = el("section", { className: "an-card tt-forms" }, el("h3", { textContent: f.name }));
  if (f.error) { card.append(el("p", { className: "an-error", role: "alert", textContent: f.error })); return card; }
  if (f.problems.length) card.append(el("p", { className: "an-error", role: "alert", textContent: fill(S.problems, { problems: f.problems.join("; ") }) }));
  const cost = (x) => fill(S.cost, { terms: count(S.terms, x.terms), literals: count(S.literals, x.literals), gates: count(S.gateInputs, x.gateInputs) });
  const termCost = (n) => fill(S.termCost, { terms: count(S.terms, n) });
  const list = el("ul", { className: "an-forms" });
  list.append(line(S.minterms, listPieces("\\sum m", f.ones, f.dontCares)), line(S.maxterms, listPieces("\\prod M", f.zeros, f.dontCares)));
  list.append(line(S.canonicalSop, formPieces(f.canonical.sop), termCost(f.canonical.sop.terms)), line(S.canonicalPos, formPieces(f.canonical.pos), termCost(f.canonical.pos.terms)));
  for (const [kind, covers] of [["SOP", f.minimal.sop], ["POS", f.minimal.pos]]) {
    covers.forEach((x, i) => list.append(line(fill(covers.length > 1 ? S.minimalOf : S.minimal, { kind, i: i + 1, n: covers.length }), formPieces(x), cost(x))));
  }
  card.append(list);
  if (f.minimal.sop.length > 1 || f.minimal.pos.length > 1) card.append(el("p", { className: "an-note", textContent: S.moreForms }));
  card.append(el("p", { className: "an-best" }, el("strong", { textContent: S.cheapest }), bestText(f)));
  return card;
}

/** The table. `onCell(output, row, button, value)` makes the output cells clickable (hand entry); without it they are plain text.
 *  A press steps the cell (no value); typing 0, 1, X or - on it sets that value. */
function tableView(state, onCell) {
  // A host's label is maths and is typeset; a name of the tool's own stays as text.
  const heading = (c, className = "") => el("th", { textContent: state.names?.[c.id] ? `\\(${c.tex}\\)` : c.shown, title: state.names?.[c.id] ? c.shown : "", scope: "col", className });
  const g = groupOf(state);
  const wrap = el("div", { className: "an-table-wrap" });
  const t = el("table", { className: "an-table" });
  t.append(el("thead", {},
    el("tr", {}, el("th", { rowSpan: 2, textContent: "#", scope: "col", title: S.rowNumber }), el("th", { colSpan: g.inputs.length, textContent: S.inputs, scope: "colgroup" }), el("th", { colSpan: g.outputs.length, textContent: S.outputs, scope: "colgroup", className: "an-out" })),
    el("tr", {}, ...g.inputs.map((c) => heading(c)), ...g.outputs.map((c) => heading(c, "an-out")))));
  const body = el("tbody");
  for (const row of g.rows) {
    const tr = el("tr", {}, el("td", { className: "an-row", textContent: String(row.index) }));
    row.inputs.forEach((b) => tr.append(el("td", { textContent: String(b) })));
    row.outputs.forEach((o, k) => {
      const shown = shownCell(o);
      const td = el("td", { className: o === "-" ? "an-out an-dc" : "an-out", title: o === "-" ? S.dontCareTitle : "" });
      if (onCell) {
        const b = el("button", { type: "button", className: "tt-cell", textContent: shown, ariaLabel: fill(S.cellAria, { row: row.index, output: g.outputs[k].shown, value: o === "-" ? S.dontCare : o }) });
        b.dataset.output = k; b.dataset.row = row.index;
        b.addEventListener("click", () => onCell(k, row.index, b));
        b.addEventListener("keydown", (e) => {
          const value = { 0: "0", 1: "1", x: "-", X: "-", "-": "-" }[e.key];
          if (value && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); onCell(k, row.index, b, value); }
        });
        td.append(b);
      } else td.textContent = shown;
      tr.append(td);
    });
    body.append(tr);
  }
  t.append(body);
  wrap.append(t);
  return wrap;
}

// The page mounts this through index.js, which passes the address bar's parameters (`params`) and listens through `onState`.
export function mount(root, { schemaUrl = "../../shared/src/logic/model/schema/function.schema.json", params = new URLSearchParams(), onState = null, features = null, chrome = false, embedded = false, links, storage, exportSlot = null } = {}) {
  const can = shows(features, "truth-table"), when = (name, ...nodes) => (can(name) ? nodes : []);   // what is left out is not drawn
  let mode = "expr", state = null, schema = null, notice = "", names = null;
  /** The state as shown and copied: with the host's display names, if it gave any. */
  const view = () => (names && state ? { ...state, names } : state);
  /** What was typed in a names field, as ids. */
  const idOf = (t) => idOfShown(names, t, state ? [...state.variables, ...state.outputs.map((o) => o.name)] : []);
  const idsIn = (text) => text.split(/[\s,;]+/).filter(Boolean).map(idOf).join(" ");
  const schemaReady = fetch(schemaUrl).then((r) => r.json()).then((s) => { schema = s; }).catch(() => { notice = S.noSchemaLoad; });

  // --- inputs ---
  const sample = el("select", { ariaLabel: S.sample }, el("option", { value: "", textContent: S.chooseSample }));
  for (const name of Object.keys(SAMPLES)) sample.append(el("option", { value: name, textContent: name }));
  const file = el("input", { type: "file", accept: ".json,application/json", multiple: true, hidden: true });
  const upload = toolButton(S.open, () => file.click(), S.openTitle);
  const shell = mountLogicShell(root, { current: "truth-table", chrome, options: { embedded, links, storage }, exports: can("export") ? () => exportItems() : null });
  /** Where the copy and export controls go: the host's element, else the Results pane; without either, under the table. */
  const slot = exportSlot ?? shell.outputs;
  const EXPR = S.fromExpressions, ROWS = S.enterRows;
  const modeTabs = shell.tabs(S.input, [[EXPR, () => setMode("expr")], [ROWS, () => setMode("rows")]]);
  const some = [...when("samples", sample), ...when("files", upload, file)];
  if (some.length) shell.group(S.sampleGroup, ...some);
  if (can("mode")) shell.group(S.input, modeTabs.el);

  const editor = el("textarea", { className: "an-editor", spellcheck: false, rows: 6, ariaLabel: S.expressions });
  editor.setAttribute("autocapitalize", "off");
  const inputsField = el("input", { type: "text", className: "tt-field", ariaLabel: S.inputsAria, placeholder: "A B C" });
  const outputsField = el("input", { type: "text", className: "tt-field", ariaLabel: S.outputNames, placeholder: "F" });
  const exprPane = el("div", {},
    el("p", { className: "an-hint", textContent: S.exprHint }),
    editor,
    floatLabel(S.inputsOptional, inputsField),
  );
  const rowsInputs = el("input", { type: "text", className: "tt-field", ariaLabel: S.inputsAria, value: "A B C" });
  const pasteBox = el("textarea", { className: "an-editor tt-paste", spellcheck: false, rows: 5, ariaLabel: S.pasted, placeholder: "A B F\n0 0 0\n0 1 1\n1 0 1\n1 1 0" });
  pasteBox.setAttribute("autocapitalize", "off");
  const usePasted = () => {
    const r = fromPasted(pasteBox.value, idOf);   // a table copied here carries the display names
    if (r.error) { say(r.error, true); return; }
    state = r.state; syncRowsFields(); say(""); draw();
  };
  const rowsPane = el("div", {},
    el("p", { className: "an-hint", textContent: S.rowsHint }),
    floatLabel(S.inputsField, rowsInputs),
    floatLabel(S.outputsField, outputsField),
    el("div", { className: "an-bar" }, button(S.addInput, () => change(addInput(now()))), button(S.removeInput, () => change(removeInput(now())), S.removeInputTitle)),
    el("div", { className: "an-bar" }, button(S.addOutput, () => change(addOutput(now(), ""))), button(S.removeOutput, () => change(removeOutput(now(), now().outputs.length - 1))), button(S.all0, () => fillCells("0")), button(S.all1, () => fillCells("1"))),
    el("details", { className: "tt-paste-box" }, el("summary", { textContent: S.paste }),
      el("p", { className: "an-hint", textContent: S.pasteHint }),
      pasteBox, el("div", { className: "an-bar" }, button(S.usePasted, usePasted))),
  );
  /** The table the row buttons act on: a blank one when nothing is shown yet. */
  const now = () => state ?? blank(["A", "B"], ["F"]);
  /** A new table state from a button: the fields follow it. */
  const change = (s) => { state = s; syncRowsFields(); say(""); draw(); };
  const fillCells = (ch) => { state = { ...now(), outputs: now().outputs.map((o) => ({ name: o.name, table: ch.repeat(o.table.length) })) }; draw(); };
  const status = el("p", { className: "an-status", role: "status" });
  const side = el("div", { className: "an-side" }, ...when("expression", exprPane), ...when("rows", rowsPane), status);
  const results = el("div", { className: "an-results" });
  if (shell.inputs) { shell.inputs.append(side); shell.main.append(results); }
  else shell.main.append(el("div", { className: "an-layout" }, side, results));
  const typesetting = typesetWhenDrawn(shell.main);   // the minterm and maxterm lists are maths; so is anything a later change draws

  const say = (msg, bad = false) => { status.textContent = msg; status.className = bad ? "an-error" : "an-status"; shell.say(msg, bad); };

  function draw() {
    onState?.(state);
    modeTabs.select(mode === "expr" ? EXPR : ROWS);
    exprPane.hidden = mode !== "expr"; rowsPane.hidden = mode !== "rows";
    results.replaceChildren();
    slot?.replaceChildren();
    if (!state) { results.append(el("p", { className: "an-note", textContent: mode === "expr" ? S.typeExpression : S.nameInputs })); return; }
    const g = groupOf(view());
    results.append(el("p", { className: "an-info", textContent: fill(S.summary, { inputs: count(S.inputCount, g.inputs.length), outputs: count(S.outputCount, g.outputs.length), rows: g.rows.length }) + (g.dontCares ? fill(S.summaryDontCares, { cells: count(S.dontCareCells, g.dontCares) }) : "") }));
    const table = tableView(view(), mode === "rows" && can("rows") ? (k, r, b, value) => {
      state = setCell(state, k, r, value ?? nextCell(state.outputs[k].table[r])); draw();
      // A typed value moves on to the next row, so a column can be typed from the keyboard.
      const next = value === undefined ? r : Math.min(r + 1, state.outputs[k].table.length - 1);
      results.querySelector(`.tt-cell[data-output="${k}"][data-row="${next}"]`)?.focus();
    } : null);
    results.append(table);
    mountLogicOutput(table, { label: S.tableLabel, slides: `${view().outputs.map((o) => o.name).join(" ")} ${S.tableLabel}`, formats: () => ({ latex: latexTable(view()), markdown: markdownTable(view()) }) });
    // In the chrome the "Enter rows" tab does this.
    if (mode === "expr" && can("rows") && !(shell.inputs && can("mode"))) results.append(el("div", { className: "an-bar" }, button(S.editRows, () => { state = { variables: state.variables, outputs: state.outputs.map((o) => ({ name: o.name, table: o.table })) }; mode = "rows"; syncRowsFields(); draw(); }, S.editRowsTitle)));
    if (can("export")) (slot ?? results).append(exportView());
    const forms = can("forms") ? formsForState(view(), schema) : { outputs: [] };
    if (forms.error) results.append(el("p", { className: "an-error", role: "alert", textContent: forms.error }));
    else for (const o of forms.outputs) {
      const card = formCard(o.forms);
      results.append(card);
      if (!o.forms.error) mountLogicOutput(card, { label: fill(S.formsLabel, { name: o.name }), formats: () => ({ latex: termsLatex([o]), markdown: termsMarkdown([o]) }) });
    }
  }

  function exportView() {
    const box = el("section", { className: "an-export" }, el("h3", { textContent: S.export }));
    const g = groupOf(state);
    const bar = el("div", { className: "an-bar" });
    bar.append(
      button(S.copyMarkdown, (b) => copyText(markdownTable(view()), b)),
      button(S.copyLatexTable, (b) => copyText(latexTable(view()), b), S.copyLatexTableTitle),
      button(S.copyCsv, (b) => copyText(csvTable(view()), b)),
      button(S.download, () => {
        try { toFunctions(state, schema).forEach((fn) => download(`${fileName(fn.output ?? fn.id)}.function.json`, functionFile(fn))); }
        catch (e) { say(fill(S.noFunctionFiles, { message: e.message }), true); }
      }, S.downloadTitle),
    );
    const formsBar = el("div", { className: "an-bar" });
    for (const [id, label, title] of FORM_EXPORTS) {
      formsBar.append(button(label, (b) => {
        const files = buildExport(id, view(), { schema });
        if (files.error) { say(files.error, true); return; }
        copyText(files[0].text, b);
      }, title));
    }
    box.append(bar, formsBar, ...MISSING_EXPORTS.map((m) => el("p", { className: "an-hint", textContent: fill(S.notAvailable, { label: m.label, reason: m.reason }) })));
    try { toFunctions(state, schema); } catch (e) { box.append(el("p", { className: "an-error", role: "alert", textContent: fill(S.noFunctionFiles, { message: e.message }) })); }
    box.append(el("p", { className: "an-hint", textContent: S.opensIn }));
    return box;
  }

  /** What the Export window offers: the same texts the buttons under the table copy, as files. */
  function exportItems() {
    if (!state) return [];
    const stem = () => fileName(groupOf(view()).outputs[0]?.shown ?? "table");
    const one = (id, label, suffix, text) => ({ id, label, files: () => [{ name: `${stem()}${suffix}`, text: text() }] });
    const form = (id, label, suffix) => one(id, label, suffix, () => { const f = buildExport(id, view(), { schema }); if (f.error) throw new Error(f.error); return f[0].text; });
    const [md, tex, texAll, csv, verilog] = FORM_EXPORTS.map((f) => f[1]);
    return [
      one("markdown", S.copyMarkdown, ".table.md", () => markdownTable(view())),
      one("latex", S.copyLatexTable, ".table.tex", () => latexTable(view())),
      one("csv", S.copyCsv, ".table.csv", () => csvTable(view())),
      { id: "function", label: S.download, files: () => toFunctions(state, schema).map((fn) => ({ name: `${fileName(fn.output ?? fn.id)}.function.json`, text: functionFile(fn) })) },
      form("forms-markdown", md, ".forms.md"), form("forms-latex", tex, ".forms.tex"), form("forms-latex-all", texAll, ".all-forms.tex"),
      form("forms-csv", csv, ".forms.csv"), form("forms-verilog", verilog, ".v"),
    ];
  }

  function syncRowsFields() {
    rowsInputs.value = groupOf(view()).inputs.map((c) => c.shown).join(" ");
    outputsField.value = groupOf(view()).outputs.map((c) => c.shown).join(" ");
  }

  // --- events ---
  let timer = 0;
  const retype = retyping();
  const runExpr = () => {
    let variables;
    if (inputsField.value.trim()) {
      const p = parseVariableList(inputsField.value);
      if (p.error) { state = null; draw(); say(p.error, true); return; }
      variables = p.variables;
    }
    const r = fromExpressions(editor.value, { variables });
    if (r.error) { state = null; draw(); say(r.error, true); return; }
    state = r.state ?? null;
    draw();
    say(notice);
  };
  const soon = () => { clearTimeout(timer); timer = setTimeout(runExpr, 150); };
  editor.addEventListener("input", soon);
  inputsField.addEventListener("input", soon);

  const applyRowsFields = () => {
    const v = parseVariableList(idsIn(rowsInputs.value));
    if (v.error) { say(v.error, true); return; }
    // A new count adds or drops inputs at the end, keeping the rows (addInput, removeInput); then the names are set.
    let problem;
    state = retype(now(), (base) => {
      let grown = base;
      while (grown.variables.length < v.variables.length) grown = addInput(grown, v.variables[grown.variables.length]);
      while (grown.variables.length > v.variables.length) grown = removeInput(grown);
      let s = setVariables(grown, v.variables);
      const names = idsIn(outputsField.value).split(" ").filter(Boolean);
      // More or fewer names than columns: add or drop columns to match.
      while (s.outputs.length < names.length) s = addOutput(s, names[s.outputs.length]);
      while (s.outputs.length > names.length && names.length) s = removeOutput(s, s.outputs.length - 1);
      const r = setOutputNames(s, names.length ? names : s.outputs.map((o) => o.name));
      problem = r.error;
      return r.error ? s : r.state;
    });
    if (problem) { say(problem, true); return; }
    say("");
    draw();
  };
  rowsInputs.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(applyRowsFields, 250); });
  outputsField.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(applyRowsFields, 250); });

  const setMode = (m) => {
    if (m === mode) return;
    mode = m;
    if (m === "rows") { state ??= blank(["A", "B", "C"]); syncRowsFields(); draw(); }
    else runExpr();
  };

  sample.addEventListener("change", () => {
    if (!sample.value) return;
    editor.value = SAMPLES[sample.value]; inputsField.value = "";
    mode = "expr"; runExpr(); sample.value = "";
  });
  file.addEventListener("change", async () => {
    await schemaReady;
    const list = [];
    for (const f of file.files) {
      try { list.push(JSON.parse(await f.text())); } catch (e) { say(fill(S.badJson, { file: f.name, message: e.message }), true); file.value = ""; return; }
    }
    file.value = "";
    if (!schema) { say(S.noSchema, true); return; }
    const r = fromFunctions(list, schema);
    if (r.error) { say(r.error, true); return; }
    state = r.state; mode = "rows"; syncRowsFields(); say(fill(S.opened, { files: count(S.files, list.length) })); draw();
  });

  // ?expr=... fills the editor (for links and screenshots); ?mode=rows starts in hand entry.
  if (params.get("expr")) editor.value = params.get("expr");
  if (params.get("mode") === "rows") { mode = "rows"; state = blank(["A", "B", "C"], ["F"]); syncRowsFields(); draw(); }
  else runExpr();
  return {
    state: () => state,
    /** The files the Export window offers now, for a host's own. */
    exports: () => (can("export") ? exportItems() : []),
    /** Display names for the inputs and outputs ({ id: { text, tex } }), from a host; null for the tool's own. */
    setNames: (n) => { names = n; if (state) syncRowsFields(); draw(); },
    setExpressions: (t) => { editor.value = t; runExpr(); },
    /** Show a table state (as a function file opens: in hand entry), with no message. */
    setState: (s) => { clearTimeout(timer); state = s; mode = can("rows") ? "rows" : "expr"; syncRowsFields(); say(""); draw(); },
    ready: schemaReady,
    schema: () => schema,
    destroy: () => { clearTimeout(timer); typesetting.stop(); slot?.replaceChildren(); shell.destroy(); },
  };
}
