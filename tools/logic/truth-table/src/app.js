// L1.1 and HF4.2: truth table generator page. Two ways in (expressions, or rows entered by hand), one table, every output's
// minterms, maxterms and forms (from ../../../shared/src/logic/termforms.js), copy and export.
// All text from the person typing goes in with textContent, never as HTML.

import { CAP, parseVariableList, fromExpressions, blank, nextCell, setCell, setVariables, setOutputNames, addOutput, removeOutput, groupOf, toFunctions, fromFunctions, markdownTable, latexTable, csvTable, shownCell, addInput, removeInput, fromPasted, idOfShown } from "../../../shared/src/logic/table.js";
import { functionFile, bestText } from "../../../shared/src/logic/export.js";
import { formsForState, formPieces, listPieces, buildExport, MISSING_EXPORTS, termsMarkdown, termsLatex } from "../../../shared/src/logic/termforms.js";
import { el, button, fileName, plural, copyText, download, typesetWhenDrawn } from "../../../shared/src/logic/ui.js";
import { mountOutputActions } from "../../../shared/src/logic/output.js";
import { mountShell, toolButton } from "../../../shared/src/shell.js";
import { shows } from "../../../shared/src/tool.js";

const SAMPLES = {
  "Exclusive OR": "F = A ^ B\n",
  "Majority of three": "M = AB + AC + BC\n",
  "Half adder (two outputs)": "S = A ^ B\nC = AB\n",
  "De Morgan: (AB)' and A' + B'": "X = (AB)'\nY = A' + B'\n",
};

/** The copy buttons for the forms: [export id in termforms.js, label, tooltip]. */
const FORM_EXPORTS = [
  ["forms-markdown", "Copy forms (Markdown)", "Minterms, maxterms and every form, one section per output"],
  ["forms-latex", "Copy LaTeX equations", "One aligned block for each output"],
  ["forms-latex-all", "Copy LaTeX, all outputs in one block", ""],
  ["forms-csv", "Copy forms (CSV)", "One row per list or form"],
  ["forms-verilog", "Copy Verilog assign", "From the minimal form that costs least"],
];

/** One labelled equation, given as TeX pieces: each is typeset on its own, so a long one wraps between them. */
const line = (label, pieces, cost) => el("li", {}, el("span", { className: "an-label", textContent: label }), " ",
  ...pieces.flatMap((p) => [el("span", { className: "an-math", textContent: `\\(${p}\\)` }), " "]),
  cost ? el("span", { className: "an-cost", textContent: cost }) : "");

/** One output's minterm and maxterm lists, canonical forms, every smallest form and the cheapest, as the analyzer shows them. */
function formCard(f) {
  const card = el("section", { className: "an-card tt-forms" }, el("h3", { textContent: f.name }));
  if (f.error) { card.append(el("p", { className: "an-error", role: "alert", textContent: f.error })); return card; }
  if (f.problems.length) card.append(el("p", { className: "an-error", role: "alert", textContent: `A form did not match the table, so it is not shown as an answer: ${f.problems.join("; ")}` }));
  const cost = (x) => `(${plural(x.terms, "term")}, ${plural(x.literals, "literal")}, ${plural(x.gateInputs, "gate input")})`;
  const list = el("ul", { className: "an-forms" });
  list.append(line("Minterms", listPieces("\\sum m", f.ones, f.dontCares)), line("Maxterms", listPieces("\\prod M", f.zeros, f.dontCares)));
  list.append(line("Canonical SOP", formPieces(f.canonical.sop), `(${plural(f.canonical.sop.terms, "term")})`), line("Canonical POS", formPieces(f.canonical.pos), `(${plural(f.canonical.pos.terms, "term")})`));
  for (const [kind, covers] of [["SOP", f.minimal.sop], ["POS", f.minimal.pos]]) {
    covers.forEach((x, i) => list.append(line(covers.length > 1 ? `Minimal ${kind}, form ${i + 1} of ${covers.length}` : `Minimal ${kind}`, formPieces(x), cost(x))));
  }
  card.append(list);
  if (f.minimal.sop.length > 1 || f.minimal.pos.length > 1) card.append(el("p", { className: "an-note", textContent: "More than one form is equally small, so all are listed. None of them can be reduced further." }));
  card.append(el("p", { className: "an-best" }, el("strong", { textContent: "Cheapest: " }), bestText(f)));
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
    el("tr", {}, el("th", { rowSpan: 2, textContent: "#", scope: "col", title: "Row number" }), el("th", { colSpan: g.inputs.length, textContent: "Inputs", scope: "colgroup" }), el("th", { colSpan: g.outputs.length, textContent: "Outputs", scope: "colgroup", className: "an-out" })),
    el("tr", {}, ...g.inputs.map((c) => heading(c)), ...g.outputs.map((c) => heading(c, "an-out")))));
  const body = el("tbody");
  for (const row of g.rows) {
    const tr = el("tr", {}, el("td", { className: "an-row", textContent: String(row.index) }));
    row.inputs.forEach((b) => tr.append(el("td", { textContent: String(b) })));
    row.outputs.forEach((o, k) => {
      const shown = shownCell(o);
      const td = el("td", { className: o === "-" ? "an-out an-dc" : "an-out", title: o === "-" ? "Don't care (X)" : "" });
      if (onCell) {
        const b = el("button", { type: "button", className: "tt-cell", textContent: shown, ariaLabel: `Row ${row.index}, ${g.outputs[k].shown}: ${o === "-" ? "don't care" : o}. Press to change.` });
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
export function mount(root, { schemaUrl = "../../shared/src/logic/model/schema/function.schema.json", params = new URLSearchParams(), onState = null, features = null } = {}) {
  const can = shows(features, "truth-table"), when = (name, ...nodes) => (can(name) ? nodes : []);   // what is left out is not drawn
  let mode = "expr", state = null, schema = null, notice = "", names = null;
  /** The state as shown and copied: with the host's display names, if it gave any. */
  const view = () => (names && state ? { ...state, names } : state);
  /** What was typed in a names field, as ids. */
  const idOf = (t) => idOfShown(names, t, state ? [...state.variables, ...state.outputs.map((o) => o.name)] : []);
  const idsIn = (text) => text.split(/[\s,;]+/).filter(Boolean).map(idOf).join(" ");
  const schemaReady = fetch(schemaUrl).then((r) => r.json()).then((s) => { schema = s; }).catch(() => { notice = "Could not load the function schema, so function files are not checked."; });

  // --- inputs ---
  const sample = el("select", { ariaLabel: "Sample" }, el("option", { value: "", textContent: "Choose a sample…" }));
  for (const name of Object.keys(SAMPLES)) sample.append(el("option", { value: name, textContent: name }));
  const file = el("input", { type: "file", accept: ".json,application/json", multiple: true, hidden: true });
  const upload = toolButton("Open function file(s)…", () => file.click(), "Read function/0.1 files, for example from the analyzer or the Boolean solver");
  const shell = mountShell(root, { current: "truth-table" });
  const EXPR = "From expressions", ROWS = "Enter rows";
  const modeTabs = shell.tabs("Input", [[EXPR, () => setMode("expr")], [ROWS, () => setMode("rows")]]);
  const some = [...when("samples", sample), ...when("files", upload, file)];
  if (some.length) shell.group("Sample and files", ...some);
  if (can("mode")) shell.group("Input", modeTabs.el);

  const editor = el("textarea", { className: "an-editor", spellcheck: false, rows: 6, ariaLabel: "Expressions" });
  editor.setAttribute("autocapitalize", "off");
  const inputsField = el("input", { type: "text", className: "tt-field", ariaLabel: "Inputs, most significant first", placeholder: "A B C" });
  const outputsField = el("input", { type: "text", className: "tt-field", ariaLabel: "Output names", placeholder: "F" });
  const exprPane = el("div", {},
    el("p", { className: "an-hint", textContent: "One output per line, as  name = expression . A line with no name is called F. A' or ~A is NOT, AB or A*B is AND, + is OR, ^ is XOR." }),
    editor,
    el("label", { className: "tt-label" }, "Inputs (optional, most significant first) ", inputsField),
  );
  const rowsInputs = el("input", { type: "text", className: "tt-field", ariaLabel: "Inputs, most significant first", value: "A B C" });
  const pasteBox = el("textarea", { className: "an-editor tt-paste", spellcheck: false, rows: 5, ariaLabel: "Pasted table", placeholder: "A B F\n0 0 0\n0 1 1\n1 0 1\n1 1 0" });
  pasteBox.setAttribute("autocapitalize", "off");
  const usePasted = () => {
    const r = fromPasted(pasteBox.value, idOf);   // a table copied here carries the display names
    if (r.error) { say(r.error, true); return; }
    state = r.state; syncRowsFields(); say(""); draw();
  };
  const rowsPane = el("div", {},
    el("p", { className: "an-hint", textContent: "Press a cell in the table to step it through 0, 1 and X (don't care), or type 0, 1 or X on it. The first input is the most significant bit." }),
    el("label", { className: "tt-label" }, "Inputs ", rowsInputs),
    el("label", { className: "tt-label" }, "Outputs ", outputsField),
    el("div", { className: "an-bar" }, button("Add input", () => change(addInput(now()))), button("Remove last input", () => change(removeInput(now())), "Keeps the rows where the last input is 0")),
    el("div", { className: "an-bar" }, button("Add output", () => change(addOutput(now(), ""))), button("Remove last output", () => change(removeOutput(now(), now().outputs.length - 1))), button("All 0", () => fill("0")), button("All 1", () => fill("1"))),
    el("details", { className: "tt-paste-box" }, el("summary", { textContent: "Paste a table" }),
      el("p", { className: "an-hint", textContent: "A heading row of names, then one row per input combination; columns split by commas, tabs, spaces or |. The first columns are the inputs: 4 rows means 2 inputs, 8 rows 3." }),
      pasteBox, el("div", { className: "an-bar" }, button("Use this table", usePasted))),
  );
  /** The table the row buttons act on: a blank one when nothing is shown yet. */
  const now = () => state ?? blank(["A", "B"], ["F"]);
  /** A new table state from a button: the fields follow it. */
  const change = (s) => { state = s; syncRowsFields(); say(""); draw(); };
  const fill = (ch) => { state = { ...now(), outputs: now().outputs.map((o) => ({ name: o.name, table: ch.repeat(o.table.length) })) }; draw(); };
  const status = el("p", { className: "an-status", role: "status" });
  const side = el("div", { className: "an-side" }, ...when("expression", exprPane), ...when("rows", rowsPane), status);
  const results = el("div", { className: "an-results" });
  shell.main.append(el("div", { className: "an-layout" }, side, results));
  const typesetting = typesetWhenDrawn(shell.main);   // the minterm and maxterm lists are maths; so is anything a later change draws

  const say = (msg, bad = false) => { status.textContent = msg; status.className = bad ? "an-error" : "an-status"; };

  function draw() {
    onState?.(state);
    modeTabs.select(mode === "expr" ? EXPR : ROWS);
    exprPane.hidden = mode !== "expr"; rowsPane.hidden = mode !== "rows";
    results.replaceChildren();
    if (!state) { results.append(el("p", { className: "an-note", textContent: mode === "expr" ? "Type one or more expressions, or choose a sample." : "Name the inputs and press cells." })); return; }
    const g = groupOf(view());
    results.append(el("p", { className: "an-info", textContent: `${plural(g.inputs.length, "input")}, ${plural(g.outputs.length, "output")}, ${g.rows.length} rows${g.dontCares ? `, ${plural(g.dontCares, "don't-care cell")} (shown as X)` : ""}` }));
    const table = tableView(view(), mode === "rows" && can("rows") ? (k, r, b, value) => {
      state = setCell(state, k, r, value ?? nextCell(state.outputs[k].table[r])); draw();
      // A typed value moves on to the next row, so a column can be typed from the keyboard.
      const next = value === undefined ? r : Math.min(r + 1, state.outputs[k].table.length - 1);
      results.querySelector(`.tt-cell[data-output="${k}"][data-row="${next}"]`)?.focus();
    } : null);
    results.append(table);
    mountOutputActions(table, { label: "Truth table", formats: () => ({ latex: latexTable(view()), markdown: markdownTable(view()) }) });
    if (mode === "expr" && can("rows")) results.append(el("div", { className: "an-bar" }, button("Edit as rows", () => { state = { variables: state.variables, outputs: state.outputs.map((o) => ({ name: o.name, table: o.table })) }; mode = "rows"; syncRowsFields(); draw(); }, "Switch to hand entry with this table, so cells can be changed or set to don't care")));
    if (can("export")) results.append(exportView());
    const forms = can("forms") ? formsForState(view(), schema) : { outputs: [] };
    if (forms.error) results.append(el("p", { className: "an-error", role: "alert", textContent: forms.error }));
    else for (const o of forms.outputs) {
      const card = formCard(o.forms);
      results.append(card);
      if (!o.forms.error) mountOutputActions(card, { label: `${o.name} Boolean forms`, formats: () => ({ latex: termsLatex([o]), markdown: termsMarkdown([o]) }) });
    }
  }

  function exportView() {
    const box = el("section", { className: "an-export" }, el("h3", { textContent: "Copy and export" }));
    const g = groupOf(state);
    const bar = el("div", { className: "an-bar" });
    bar.append(
      button("Copy Markdown", (b) => copyText(markdownTable(view()), b)),
      button("Copy LaTeX table", (b) => copyText(latexTable(view()), b), "A tabular with one column per input and output"),
      button("Copy CSV", (b) => copyText(csvTable(view()), b)),
      button("Download function files", () => {
        try { toFunctions(state, schema).forEach((fn) => download(`${fileName(fn.output ?? fn.id)}.function.json`, functionFile(fn))); }
        catch (e) { say(`Could not make the function files: ${e.message}`, true); }
      }, "One function/0.1 file per output, for the other logic tools"),
    );
    const formsBar = el("div", { className: "an-bar" });
    for (const [id, label, title] of FORM_EXPORTS) {
      formsBar.append(button(label, (b) => {
        const files = buildExport(id, view(), { schema });
        if (files.error) { say(files.error, true); return; }
        copyText(files[0].text, b);
      }, title));
    }
    box.append(bar, formsBar, ...MISSING_EXPORTS.map((m) => el("p", { className: "an-hint", textContent: `${m.label}: not available. ${m.reason}` })));
    try { toFunctions(state, schema); } catch (e) { box.append(el("p", { className: "an-error", role: "alert", textContent: `Could not make the function files: ${e.message}` })); }
    box.append(el("p", { className: "an-hint", textContent: "Function files made here open in the K-map tool and the analyzer." }));
    return box;
  }

  function syncRowsFields() {
    rowsInputs.value = groupOf(view()).inputs.map((c) => c.shown).join(" ");
    outputsField.value = groupOf(view()).outputs.map((c) => c.shown).join(" ");
  }

  // --- events ---
  let timer = 0;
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
    let grown = now();
    while (grown.variables.length < v.variables.length) grown = addInput(grown, v.variables[grown.variables.length]);
    while (grown.variables.length > v.variables.length) grown = removeInput(grown);
    state = setVariables(grown, v.variables);
    const names = idsIn(outputsField.value).split(" ").filter(Boolean);
    if (names.length !== state.outputs.length) {
      // More or fewer names than columns: add or drop columns to match.
      let s = state;
      while (s.outputs.length < names.length) s = addOutput(s, names[s.outputs.length]);
      while (s.outputs.length > names.length && names.length) s = removeOutput(s, s.outputs.length - 1);
      state = s;
    }
    const r = setOutputNames(state, names.length ? names : state.outputs.map((o) => o.name));
    if (r.error) { say(r.error, true); return; }
    state = r.state;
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
      try { list.push(JSON.parse(await f.text())); } catch (e) { say(`${f.name} is not valid JSON: ${e.message}`, true); file.value = ""; return; }
    }
    file.value = "";
    if (!schema) { say("The function schema did not load, so the file cannot be checked.", true); return; }
    const r = fromFunctions(list, schema);
    if (r.error) { say(r.error, true); return; }
    state = r.state; mode = "rows"; syncRowsFields(); say(`Opened ${plural(list.length, "function file")}.`); draw();
  });

  // ?expr=... fills the editor (for links and screenshots); ?mode=rows starts in hand entry.
  if (params.get("expr")) editor.value = params.get("expr");
  if (params.get("mode") === "rows") { mode = "rows"; state = blank(["A", "B", "C"], ["F"]); syncRowsFields(); draw(); }
  else runExpr();
  return {
    state: () => state,
    /** Display names for the inputs and outputs ({ id: { text, tex } }), from a host; null for the tool's own. */
    setNames: (n) => { names = n; if (state) syncRowsFields(); draw(); },
    setExpressions: (t) => { editor.value = t; runExpr(); },
    /** Show a table state (as a function file opens: in hand entry), with no message. */
    setState: (s) => { clearTimeout(timer); state = s; mode = can("rows") ? "rows" : "expr"; syncRowsFields(); say(""); draw(); },
    ready: schemaReady,
    schema: () => schema,
    destroy: () => { clearTimeout(timer); typesetting.stop(); root.replaceChildren(); },
  };
}
