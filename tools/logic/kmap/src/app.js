// L1.2: K-map page. A map you can type into (expression) or click (cells step 0, 1, X), with the groups of the library's minimal
// covers drawn on it. Every cover shown has been checked against the table in kmap.js.

import { MAX_VARS, mapOf, coverCount } from "./kmap.js";
import { S, fill, count } from "./strings.js";
import { LATEX_KINDS, kmapLatex } from "./latex.js";
import { shownName, latexExpr } from "../../../shared/src/logic/forms.js";
import { pieces } from "../../../shared/src/logic/wrap.js";
import { parse } from "../../../shared/src/logic/model/logic/index.mjs";
import { parseVariableList, fromExpressions, blank, nextCell, setCell, setVariables, retyping, toFunctions, fromFunctions, shownCell } from "../../../shared/src/logic/table.js";
import { stepsView } from "../../../shared/src/logic/stepsview.js";
import { el, button, floatLabel, copyText, download, fileName, typesetWhenDrawn } from "../../../shared/src/logic/ui.js";
import { outputFileName } from "../../../shared/src/output-actions.js";
import { mountLogicOutput } from "../../../shared/src/logic/output.js";
import { toolButton } from "../../../shared/src/shell.js";
import { mountLogicShell } from "../../../shared/src/logic/chrome.js";
import { shows } from "../../../shared/src/tool.js";

const SAMPLES = Object.fromEntries(["M = AB + AC + BC", "F = B'D' + AC", "F = A'B' + BC' + AC", "F = AB + CD"].map((t, i) => [S.samples[i], t]));
const CELL = 56, SVGNS = "http://www.w3.org/2000/svg";
const DASH = ["", "7 4", "2 4", "9 3 2 3", "4 3"];
const svg = (tag, attrs = {}, ...kids) => {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  for (const k of kids) e.append(k);
  return e;
};
const text = (x, y, s, cls = "", anchor = "middle", size = 16) => { const t = svg("text", { x, y, "text-anchor": anchor, "font-size": size, class: cls }); t.textContent = s; return t; };

/** Draw the map. `onCell(row, col)` is called when a cell is pressed. */
function drawMap(m, onCell) {
  const left = 74, top = 64, W = left + m.cols * CELL + 12, H = top + m.rows * CELL + 12;
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: W, class: "km-svg", role: "group", "aria-label": fill(S.mapAria, { names: [...m.shownVariables.row, ...m.shownVariables.col].join(", ") }) });
  const run = (list) => list.join(list.every((n) => n.length === 1) ? "" : " ");
  const rv = run(m.shownVariables.row), cv = run(m.shownVariables.col);
  s.append(text(left - 8, top - 8, rv ? `${rv} \\ ${cv}` : cv, "km-muted", "end", 14));
  m.colCodes.forEach((code, c) => s.append(text(left + c * CELL + CELL / 2, top - 22, code, "km-muted", "middle", 14)));
  m.rowCodes.forEach((code, r) => s.append(text(left - 8, top + r * CELL + CELL / 2 + 5, code, "km-muted", "end", 14)));
  m.cells.forEach((row, r) => row.forEach((cell, c) => {
    const g = svg("g", { class: "km-cell", tabindex: 0, role: "button", "aria-label": fill(S.cellAria, { row: m.rowCodes[r], col: m.colCodes[c], minterm: cell.minterm, value: cell.value === "-" ? `${shownCell(cell.value)}, ${S.dontCare}` : cell.value }) });
    g.append(svg("rect", { x: left + c * CELL, y: top + r * CELL, width: CELL, height: CELL }));
    g.append(text(left + c * CELL + CELL / 2, top + r * CELL + CELL / 2 + 7, shownCell(cell.value), cell.value === "-" ? "km-x km-muted" : "", "middle", 22));
    g.addEventListener("click", () => onCell(r, c));
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onCell(r, c); } });
    // The minterm number is drawn beside the button, not in it: the button's visible text is its value, which its name says too.
    const number = text(left + c * CELL + CELL - 5, top + r * CELL + 13, String(cell.minterm), "km-muted km-minterm", "end", 10);
    number.setAttribute("aria-hidden", "true");
    s.append(g, number);
  }));
  // The groups: one colour and dash each, nested outlines inset a little more each time. A side that runs off the map's edge (a group that
  // wraps round) is left open, so the pieces read as one group.
  for (const grp of m.groups) {
    const cls = `km-g${(grp.number - 1) % 5}`, dash = DASH[(grp.number - 1) % 5];
    const inset = 4 + 3 * ((grp.number - 1) % 4);
    const lines = svg("g", { class: `km-line ${cls}`, "stroke-dasharray": dash, "aria-hidden": "true" });
    grp.rects.forEach((r, i) => {
      const x1 = left + r.col * CELL + inset, y1 = top + r.row * CELL + inset, x2 = left + (r.col + r.cols) * CELL - inset, y2 = top + (r.row + r.rows) * CELL - inset;
      const seg = (a, b, c2, d) => lines.append(svg("line", { x1: a, y1: b, x2: c2, y2: d }));
      if (!r.open.top) seg(x1, y1, x2, y1);
      if (!r.open.bottom) seg(x1, y2, x2, y2);
      if (!r.open.left) seg(x1, y1, x1, y2);
      if (!r.open.right) seg(x2, y1, x2, y2);
      if (i === 0) s.append(text(x1 + 3, y2 - 5, String(grp.number), `km-badge ${cls}`, "start", 11));
    });
    s.append(lines);
  }
  return s;
}

function legendSwatch(n) {
  const s = svg("svg", { viewBox: "0 0 42 14", "aria-hidden": "true" });
  s.append(svg("line", { x1: 2, y1: 7, x2: 40, y2: 7, class: `km-line km-g${(n - 1) % 5}`, "stroke-dasharray": DASH[(n - 1) % 5] }));
  return s;
}

/** BUG5: the map's equation in pieces, so a long one wraps. */
const equationPieces = (expression, texName, names) => pieces(parse(expression), texName, names ? (t) => latexExpr(t, names) : undefined);

// The page mounts this through index.js, which passes the address bar's parameters (`params`) and listens through `onState`.
export function mount(root, { schemaUrl = "../../shared/src/logic/model/schema/function.schema.json", params = new URLSearchParams(), onState = null, features = null, chrome = false, embedded = false, links, storage, exportSlot = null } = {}) {
  const can = shows(features, "kmap"), when = (name, ...nodes) => (can(name) ? nodes : []);   // what is left out is not drawn
  let state = blank(["A", "B", "C"], ["F"]), out = 0, kind = "sop", cover = 0, schema = null, fromHand = false, names = null;
  const view = () => (names ? { ...state, names } : state);
  const schemaReady = fetch(schemaUrl).then((r) => r.json()).then((x) => { schema = x; }).catch(() => {});

  const sample = el("select", { ariaLabel: S.sample }, el("option", { value: "", textContent: S.chooseSample }));
  for (const name of Object.keys(SAMPLES)) sample.append(el("option", { value: name, textContent: name }));
  const file = el("input", { type: "file", accept: ".json,application/json", multiple: true, hidden: true });
  const upload = toolButton(S.open, () => file.click(), S.openTitle);
  const editor = el("textarea", { className: "an-editor", spellcheck: false, rows: 3, ariaLabel: S.expressions, placeholder: "F = AB + A'C" });
  editor.setAttribute("autocapitalize", "off");
  const inputs = el("input", { type: "text", className: "km-field", ariaLabel: S.inputsLabel, placeholder: "A B C" });
  const outSel = el("select", { ariaLabel: S.output });
  const kindSel = el("select", { ariaLabel: S.whatToGroup }, el("option", { value: "sop", textContent: S.groupOnes }), el("option", { value: "pos", textContent: S.groupZeros }));
  const coverSel = el("select", { ariaLabel: S.coverLabel });
  const latexSel = el("select", { ariaLabel: S.latexExport }, ...LATEX_KINDS.map((k) => el("option", { value: k.id, textContent: k.label })));
  const shell = mountLogicShell(root, { current: "kmap", chrome, options: { embedded, links, storage }, exports: can("export") ? () => exportItems() : null });
  /** Where the copy and export controls go: the host's element, else the Results pane; without either, under the map. */
  const slot = exportSlot ?? shell.outputs;
  const coverBox = shell.labelled(S.form, coverSel);
  const outBox = shell.labelled(S.output, outSel);
  const some = [...when("samples", sample), ...when("files", upload, file), ...when("clear", toolButton(S.clear, () => { state = blank(state.variables, state.outputs.map((o) => o.name)); fromHand = true; draw(); }))];
  if (some.length) shell.group(S.sampleGroup, ...some);
  shell.group(S.mapGroup, outBox, ...when("group", shell.labelled(S.group, kindSel), coverBox));
  const status = el("p", { className: "an-status", role: "status" });
  const side = el("div", { className: "an-side" },
    ...when("expression",
      el("p", { className: "an-hint", textContent: fill(S.hint, { max: MAX_VARS }) }),
      editor,
      floatLabel(S.inputsField, inputs)),
    status);
  const results = el("div", { className: "an-results" });
  if (shell.inputs) { shell.inputs.append(side); shell.main.append(results); }
  else shell.main.append(el("div", { className: "an-layout" }, side, results));
  const typesetting = typesetWhenDrawn(shell.main);   // every redraw of the map and its equations is typeset, whichever control caused it
  const say = (m, bad = false) => { status.textContent = m; status.className = bad ? "an-error" : "an-status"; shell.say(m, bad); };

  function draw() {
    onState?.(state);
    outSel.replaceChildren(...state.outputs.map((o, i) => el("option", { value: i, textContent: shownName(names, o.name) })));
    out = Math.min(out, state.outputs.length - 1); outSel.value = out; outBox.hidden = state.outputs.length < 2;
    const n = state.variables.length <= MAX_VARS ? coverCount(state, out, kind) : 1;
    cover = Math.min(cover, n - 1);
    coverSel.replaceChildren(...[...Array(n)].map((_, i) => el("option", { value: i, textContent: fill(S.coverOption, { i: i + 1, n }) })));
    coverSel.value = cover; coverBox.hidden = n < 2;
    kindSel.value = kind; inputs.placeholder = state.variables.map((v) => shownName(names, v)).join(" ");
    results.replaceChildren();
    slot?.replaceChildren();
    const m = mapOf(view(), out, kind, cover);
    if (m.error) { results.append(el("p", { className: "an-error", role: "alert", textContent: m.error })); return; }
    const figure = drawMap(m, (r, c) => {
      const minterm = m.cells[r][c].minterm;
      state = setCell(state, out, minterm, nextCell(state.outputs[out].table[minterm]));
      fromHand = true; draw();
      document.querySelectorAll(".km-cell")[r * m.cols + c]?.focus();
    });
    results.append(figure);
    const id = state.outputs[out].name, name = shownName(names, id), texName = names?.[id]?.tex ?? (name === "F" || /^[A-Za-z]$/.test(name) ? name : `\\mathrm{${name}}`);
    mountLogicOutput(figure, { label: fill(S.mapLabel, { name }), slides: fill(S.mapLabel, { name }), formats: () => ({
      latex: kmapLatex(m, "circled", name, texName),
      markdown: `![${fill(S.markdownAlt, { name })}](${outputFileName(`${name} K-map`, "svg")})\n\n${texName} = ${m.expressionLatex}\n`,
    }) });
    const want = kind === "sop" ? "1" : "0";
    results.append(el("p", { className: "an-info", textContent: fill(S.summary, { groups: count(S.groups, m.groups.length), literals: count(S.literals, m.groups.reduce((k, g) => k + g.cube.replace(/-/g, "").length, 0)), kind: kind === "sop" ? S.sop : S.pos }) + (m.dontCaresUsed.length ? fill(S.xUsed, { want, cells: m.dontCaresUsed.map((r) => `m${r}`).join(", ") }) : "") }));
    const list = el("ul", { className: "km-legend" });
    for (const g of m.groups) {
      list.append(el("li", {}, legendSwatch(g.number), el("span", { textContent: `\\(${g.termLatex}\\)` }), el("span", { className: "km-cells", textContent: fill(S.groupLine, { number: g.number, cells: count(S.cells, g.size), minterms: g.minterms.map((r) => `m${r}`).join(", ") }) + (g.wraps ? S.wraps : "") + (g.dontCaresUsed.length ? fill(S.usesX, { cells: g.dontCaresUsed.map((r) => `m${r}`).join(", ") }) : "") + `, ${g.status}` })));
    }
    if (!m.groups.length) list.append(el("li", {}, el("span"), el("span", { textContent: kind === "sop" ? S.noOnes : S.noZeros })));
    results.append(list);
    const equation = el("div", { className: "km-eq" }, ...equationPieces(m.expression, texName, names).flatMap((p) => [el("span", { textContent: `\\(${p}\\)` }), " "]));
    results.append(equation);
    mountLogicOutput(equation, { label: fill(S.equationLabel, { name }), formats: () => ({ latex: `\\[${texName} = ${m.expressionLatex}\\]\n`, markdown: `$${texName} = ${m.expressionLatex}$\n` }) });
    if (can("steps")) {
      const steps = stepsView(m.steps, { mark: (p) => (p.group ? legendSwatch(p.group) : null) });
      results.append(steps);
      mountLogicOutput(steps, { label: fill(S.stepsLabel, { name }) });
    }
    if (m.covers > 1) results.append(el("p", { className: "an-note", textContent: fill(S.equallySmall, { forms: count(S.forms, m.covers) }) }));
    if (can("export")) (slot ?? results).append(exportBar(m, name));
  }

  /** What the Export window offers: the map's expression, its LaTeX and the function file. */
  function exportItems() {
    const m = mapOf(view(), out, kind, cover);
    if (m.error) return [];
    const id = state.outputs[out].name, name = shownName(names, id), stem = fileName(name);
    return [
      { id: "expression", label: S.copyExpression, files: () => [{ name: `${stem}.expression.txt`, text: `${name} = ${m.expression}\n` }] },
      ...LATEX_KINDS.map((k) => ({ id: k.id, label: k.label, files: () => [{ name: `${stem}.${k.id}.${k.id === "answer" ? "txt" : "tex"}`, text: kmapLatex(m, k.id, name, names?.[id]?.tex ?? name) }] })),
      { id: "function", label: S.downloadFunction, files: () => [{ name: `${stem}.function.json`, text: JSON.stringify(toFunctions(state, schema)[out], null, 2) + "\n" }] },
    ];
  }

  function exportBar(m, name) {
    const box = el("section", { className: "an-export" }, el("h3", { textContent: S.export }));
    const bar = el("div", { className: "an-bar" }), latexBar = el("div", { className: "an-bar" });
    const text = `${name} = ${m.expression}`;
    bar.append(
      button(S.copyExpression, (b) => copyText(text, b)),
      button(S.downloadFunction, () => {
        try { const fn = toFunctions(state, schema)[out]; download(`${fileName(name)}.function.json`, JSON.stringify(fn, null, 2) + "\n"); }
        catch (e) { say(fill(S.noFunctionFile, { message: e.message }), true); }
      }, S.downloadFunctionTitle),
    );
    latexBar.append(
      el("label", { className: "km-latex" }, S.latex, latexSel),
      button(S.copyLatex, (b) => copyText(kmapLatex(m, latexSel.value, name, names?.[state.outputs[out].name]?.tex ?? name), b)),
      button(S.downloadLatex, () => download(`${fileName(name)}.${latexSel.value}.${latexSel.value === "answer" ? "txt" : "tex"}`, kmapLatex(m, latexSel.value, name, names?.[state.outputs[out].name]?.tex ?? name))),
    );
    box.append(bar, latexBar);
    return box;
  }

  // ---- events ----
  let timer = 0;
  const retype = retyping();
  const fromExpr = () => {
    const v = inputs.value.trim() ? parseVariableList(inputs.value) : {};
    if (v.error) { say(v.error, true); return; }
    const r = fromExpressions(editor.value, { variables: v.variables });
    if (r.empty) { say(""); return; }
    if (r.error) { say(r.error, true); return; }
    state = r.state; fromHand = false; out = 0; cover = 0; say(""); draw();
  };
  editor.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(fromExpr, 200); });
  inputs.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!inputs.value.trim()) { if (editor.value.trim() && !fromHand) fromExpr(); return; }
      const v = parseVariableList(inputs.value);
      if (v.error) { say(v.error, true); return; }
      if (editor.value.trim() && !fromHand) { fromExpr(); return; }
      state = retype(state, (base) => setVariables(base, v.variables)); cover = 0; say(v.variables.length > MAX_VARS ? "" : ""); draw();
    }, 250);
  });
  outSel.addEventListener("change", () => { out = +outSel.value; cover = 0; draw(); });
  kindSel.addEventListener("change", () => { kind = kindSel.value; cover = 0; draw(); });
  coverSel.addEventListener("change", () => { cover = +coverSel.value; draw(); });
  sample.addEventListener("change", () => { if (SAMPLES[sample.value]) { editor.value = SAMPLES[sample.value]; sample.value = ""; inputs.value = ""; fromExpr(); } });
  file.addEventListener("change", async () => {
    await schemaReady;
    const list = [];
    for (const f of file.files) { try { list.push(JSON.parse(await f.text())); } catch (e) { say(fill(S.badJson, { file: f.name, message: e.message }), true); file.value = ""; return; } }
    file.value = "";
    if (!schema) { say(S.noSchema, true); return; }
    const r = fromFunctions(list, schema);
    if (r.error) { say(r.error, true); return; }
    state = r.state; fromHand = true; out = 0; cover = 0; inputs.value = "";
    say(state.variables.length > MAX_VARS ? fill(S.openedTooBig, { n: state.variables.length, max: MAX_VARS }) : fill(S.opened, { files: count(S.files, list.length) })); draw();
  });

  const p = params;
  if (p.get("kind") === "pos") kind = "pos";
  if (p.get("expr")) { editor.value = p.get("expr"); fromExpr(); }
  else draw();
  return {
    draw,
    state: () => state,
    /** The files the Export window offers now, for a host's own. */
    exports: () => (can("export") ? exportItems() : []),
    /** Display names for the inputs and outputs ({ id: { text, tex } }), from a host; null for the tool's own. */
    setNames: (n) => { names = n; draw(); },
    /** Show a table state (as a function file opens: from hand, first output, first form), with no message. */
    setState: (s) => { clearTimeout(timer); state = s; fromHand = true; out = 0; cover = 0; inputs.value = ""; say(""); draw(); },
    ready: schemaReady,
    schema: () => schema,
    destroy: () => { clearTimeout(timer); typesetting.stop(); slot?.replaceChildren(); shell.destroy(); },
  };
}
