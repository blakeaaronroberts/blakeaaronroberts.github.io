// L1.3: Boolean solver page. Every line shown has been checked against the truth table in solver.js before it gets here.
// "Your turn": the student picks the law for the next line; lines appear as they are got right (or hinted, or shown).

import { latexExpr, plainExpr } from "../../../shared/src/logic/forms.js";
import { pieces } from "../../../shared/src/logic/wrap.js";
import { plainText, latexText, stepsMarkdown, reductionsMarkdown } from "./markdown.js";
import { solve, prove, checkChoice, GOALS, LAWS, outputNameOf, groupLines, lhsLine, canonicalSop } from "./solver.js";
import { S, fill, count } from "./strings.js";
import { el, button, copyText, download, fileName, typesetWhenDrawn } from "../../../shared/src/logic/ui.js";
import { mountLogicOutput } from "../../../shared/src/logic/output.js";
import { toolButton } from "../../../shared/src/shell.js";
import { mountLogicShell } from "../../../shared/src/logic/chrome.js";
import { shows } from "../../../shared/src/tool.js";
import { functionsFromExpressions } from "../../../shared/src/logic/table.js";
import { functionText } from "../../../shared/src/logic/functions.js";
import { expressionOfFunction } from "../../../shared/src/logic/handoff.js";
import { fromExpression, checkFunction, RULES } from "../../../shared/src/logic/model/logic/index.mjs";

const SAMPLES = Object.fromEntries([
  { goal: "sop", a: "(A + B)(A + C)" },
  { goal: "sop", a: "AB + A'C + BC" },
  { goal: "pos", a: "AB + A'C" },
  { goal: "nand", a: "AB + C'" },
  { goal: "nor", a: "(A + B)C'" },
  { goal: "prove", a: "(AB)'", b: "A' + B'" },
  { goal: "prove", a: "A + B", b: "AB" },
].map((x, i) => [S.samples[i], x]));

// The page mounts this through index.js, which passes the address bar's parameters (`params`).
export function mount(root, { schemaUrl = "../../shared/src/logic/model/schema/function.schema.json", params = new URLSearchParams(), features = null, bus = null, chrome = false, embedded = false, links, storage } = {}) {
  // INT5: with "solver.input" the expression box is a source: typing writes the function (every line; `;` also separates) as a change.
  const input = !!features?.includes("solver.input");
  const can0 = shows(features, "solver"), can = (name) => can0(name) || (input && name === "expression"), when = (name, ...nodes) => (can(name) ? nodes : []);   // what is left out is not drawn
  let schema = null, current = null, names = null;
  /** The working in the host's display names (labels), when it gave any; the work itself stays in the variables. */
  const named = (lines) => (names ? lines.map((l) => ({ ...l, expression: plainExpr(l.tree, names), latex: latexExpr(l.tree, names),
    part: l.part && !l.part.whole ? { ...l.part, beforeLatex: latexExpr(l.part.beforeTree, names), ...(l.part.afterTree ? { afterLatex: latexExpr(l.part.afterTree, names) } : {}) } : l.part })) : lines);
  const schemaReady = fetch(schemaUrl).then((r) => r.json()).then((s) => { schema = s; }).catch(() => {});

  const sample = el("select", { ariaLabel: S.sample }, el("option", { value: "", textContent: S.chooseSample }));
  for (const name of Object.keys(SAMPLES)) sample.append(el("option", { value: name, textContent: name }));
  const file = el("input", { type: "file", accept: ".json,application/json", hidden: true });
  const upload = toolButton(S.open, () => file.click(), S.openTitle);
  const first = el("textarea", { className: "an-editor", spellcheck: false, rows: 3, ariaLabel: S.expression });
  const second = el("textarea", { className: "an-editor", spellcheck: false, rows: 3, ariaLabel: S.secondExpression });
  for (const t of [first, second]) t.setAttribute("autocapitalize", "off");
  const goal = el("select", { ariaLabel: S.goal });
  for (const [k, label] of Object.entries(GOALS)) goal.append(el("option", { value: k, textContent: label }));
  if (can("expression")) goal.append(el("option", { value: "prove", textContent: S.prove }));   // it needs a second expression
  const turn = el("input", { type: "checkbox", ariaLabel: S.yourTurn });
  const subs = el("input", { type: "checkbox", ariaLabel: S.includeSubsteps.trim() });
  const withSubs = () => ({ substeps: subs.checked });
  const secondBox = el("div", {}, el("p", { className: "an-hint", textContent: S.secondHint }), second);
  const status = el("p", { className: "an-status", role: "status" });
  const shell = mountLogicShell(root, { current: "solver", chrome, options: { embedded, links, storage }, exports: can("export") ? () => exportItems() : null });
  const some = [...when("samples", sample), ...when("files", upload, file)];
  if (some.length) shell.group(S.sampleGroup, ...some);
  const working = [...when("goal", shell.labelled(S.goal, goal)), ...when("turn", el("label", {}, turn, S.turnLabel)), ...when("export", el("label", {}, subs, S.includeSubsteps))];
  if (working.length) shell.group(S.working, ...working);
  const side = el("div", { className: "an-side" },
    ...when("expression", el("p", { className: "an-hint", textContent: S.hint }), first, secondBox),
    status);
  const results = el("div", { className: "an-results" });
  if (shell.inputs) { shell.inputs.append(side); shell.main.append(el("div", { className: "sv-column" }, results)); }
  else shell.main.append(el("div", { className: "an-layout" }, side, el("div", { className: "sv-column" }, results)));   // the controls stay in the results column
  mountLogicOutput(results, { label: S.workingLabel, formats: () => {
    // A counterexample or a message is read from the page, and so is the LaTeX of two reductions.
    const name = outputName();
    if (current?.reductions) return { markdown: reductionsMarkdown(current.reductions.map(named), name, withSubs()) };
    if (!current?.lines) return {};
    const visible = named(turn.checked ? current.lines.slice(0, Math.max(1, results.querySelectorAll(".sv-steps li").length)) : current.lines);
    return { latex: `\\[\n${latexText(visible, name, withSubs())}\n\\]\n`, markdown: stepsMarkdown(visible, name, withSubs()) };
  } });
  const typesetting = typesetWhenDrawn(shell.main);   // every line, hint and "your turn" reveal is typeset, however it was drawn

  const say = (m, bad = false) => { status.textContent = m; status.className = bad ? "an-error" : "an-status"; shell.say(m, bad); };
  const isProve = () => goal.value === "prove";
  /** The line being worked on (input mode: the first), and the function name its lines carry. */
  const workingText = () => (input ? first.value.split(/;|\r?\n/).find((l) => l.trim()) ?? "" : first.value);
  const outputName = () => outputNameOf(workingText());

  // ---- one line of a working ----
  function partView(l) {
    const p = l.part;
    if (!p) return null;
    const box = el("span", { className: "sv-part" });
    if (l.reversed) box.append(S.backwards);
    if (p.whole) { box.append(S.wholeLine); return box; }
    box.append(p.after === null ? S.removed : S.appliedTo, el("span", { className: "sv-inline", textContent: `\\(${p.beforeLatex}\\)` }));
    if (p.after !== null) box.append(S.giving, el("span", { className: "sv-inline", textContent: `\\(${p.afterLatex}\\)` }));
    return box;
  }
  /** The expression as `F = ...`, in pieces the browser can wrap between. */
  function mathView(l) {
    const render = names ? (t) => latexExpr(t, names) : undefined;
    const lhs = lhsLine({ expression: "", latex: "" }, outputName()).latex.replace(/ = $/, "");
    return el("span", { className: "sv-math" }, ...pieces(l.tree, lhs, render).flatMap((p) => [el("span", { textContent: `\\(${p}\\)` }), " "]));
  }
  function lineView(l, last, { group = 0, part: showPart = true } = {}) {
    const li = el("li", { className: last ? "sv-final" : "" });
    li.append(mathView(l));
    const why = el("span", { className: "sv-why" });
    if (l.rule === "given") why.append(el("span", { className: "sv-rule", textContent: S.given }));
    else {
      why.append(el("span", { className: "sv-rule", textContent: l.rule + (group > 1 ? fill(S.times, { n: group }) : "") }));
      if (l.law) why.append(el("span", { className: "sv-law", textContent: l.law }));
      const part = showPart && partView(l);
      if (part) why.append(part);
    }
    li.append(why);
    return li;
  }
  /** The working. A law used several times in a row is one step, its substeps folded away; `flat` (your turn) shows every line. */
  const stepsList = (lines, upto = lines.length, { flat = false } = {}) => {
    const shownLines = named(lines).slice(0, upto);
    const groups = flat ? shownLines.map((line) => ({ line, subs: [] })) : groupLines(shownLines);
    return el("ol", { className: "sv-steps" }, ...groups.map((g, i) => {
      const last = i === groups.length - 1 && upto === lines.length && i > 0;
      const li = lineView(g.line, last, { group: g.subs.length, part: !g.subs.length });
      if (g.subs.length) li.append(el("details", { className: "sv-subs" }, el("summary", { textContent: count(S.substeps, g.subs.length) }), el("ol", { className: "sv-steps" }, ...g.subs.map((l) => lineView(l, false)))));
      return li;
    }));
  };

  /** BUG5: from the canonical sum of minterms to the minimal form, built when the reader opens it. */
  function canonicalView(r) {
    const box = el("details", { className: "sv-canonical" }, el("summary", { textContent: S.canonical }));
    box.addEventListener("toggle", () => {
      if (!box.open || box.childElementCount > 1) return;
      const c = solve(canonicalSop(r.variables, r.table), r.goal === "pos" || r.goal === "nor" ? "pos" : "sop");
      box.append(c.error ? el("p", { className: "an-error", role: "alert", textContent: c.error }) : stepsList(c.lines));
    });
    return box;
  }

  /** What the Export window offers: the working as text, LaTeX and Markdown, and the function file. "Your turn" keeps its answer. */
  function exportItems() {
    if (!current || current.error || turn.checked) return [];
    const stem = current.goal ? fileName(outputNameOf(first.value)) : "working";
    if (current.reductions) return [{ id: "markdown", label: S.markdown, files: () => [{ name: `${stem}.md`, text: reductionsMarkdown(current.reductions.map(named), outputName(), withSubs()) }] }];
    if (!current.lines) return [];
    const lines = named(current.lines), name = outputName(), one = (id, label, name, text) => ({ id, label, files: () => [{ name, text: text() }] });
    return [
      one("steps", S.copySteps, `${stem}.steps.txt`, () => plainText(lines, name, withSubs())),
      one("latex", S.copyLatex, `${stem}.tex`, () => latexText(lines, name, withSubs()) + "\n"),
      one("markdown", S.markdown, `${stem}.md`, () => stepsMarkdown(lines, name, withSubs())),
      ...(current.goal ? [one("function", S.download, `${stem}.function.json`, () => {
        const name = outputNameOf(first.value), f = fromExpression(current.final, { id: name, output: name, variables: current.variables });
        const p = schema ? checkFunction(schema, f) : [];
        if (p.length) throw new Error(p[0]);
        return JSON.stringify(f, null, 2) + "\n";
      })] : []),
    ];
  }

  // ---- one expression, one goal ----
  function showSolution(r, text) {
    const out = [];
    if (r.minimal === false) out.push(el("p", { className: "an-note", textContent: S.notSmallest }));
    if (can("canonical") && r.variables.length <= 6) out.push(canonicalView(r));
    out.push(el("p", { className: "sv-checked", textContent: fill(S.checked, { rows: count(S.rows, r.rows) }) }));
    if (r.note) out.push(el("p", { className: "an-note", textContent: r.note }));
    return out;
  }

  function actions(r, text) {
    const bar = el("div", { className: "an-bar" });
    if (!can("export")) return bar;
    const name = outputNameOf(text);
    const fn = () => fromExpression(r.final, { id: name, output: name, variables: r.variables });
    bar.append(
      button(S.copySteps, (b) => copyText(plainText(named(r.lines), name, withSubs()), b)),
      button(S.copyLatex, (b) => copyText(latexText(named(r.lines), name, withSubs()) + "\n", b), S.copyLatexTitle),
      button(S.download, () => {
        try { const f = fn(); if (schema) { const p = checkFunction(schema, f); if (p.length) throw new Error(p[0]); } download(`${fileName(name)}.function.json`, JSON.stringify(f, null, 2) + "\n"); }
        catch (e) { say(fill(S.noFunctionFile, { message: e.message }), true); }
      }, S.downloadTitle),
    );
    return bar;
  }

  // ---- your turn ----
  function turnView(r) {
    const wrap = el("div", { className: "sv-turn-wrap" });
    let shown = 1;
    const list = el("div"), controls = el("div", { className: "sv-turn" });
    const msg = el("p", { className: "sv-msg", role: "status" });
    const pick = el("select", { ariaLabel: S.lawPick });
    for (const k of LAWS) pick.append(el("option", { value: k, textContent: k, title: RULES[k] }));
    const check = button(S.check, () => {
      const r2 = checkChoice(r.lines, shown, pick.value);
      if (r2.correct) { msg.textContent = fill(S.correct, { law: pick.value }); reveal(); }
      else msg.textContent = S.notThatLaw;
    });
    const hint = button(S.hintButton, () => { msg.textContent = fill(S.nextUses, { law: `${r.lines[shown].rule}${r.lines[shown].law ? `: ${r.lines[shown].law}` : ""}` }); });
    const showNext = button(S.showNext, () => reveal());
    const reveal = () => { shown++; draw(); };
    const draw = () => {
      list.replaceChildren(stepsList(r.lines, shown, { flat: true }));
      if (shown >= r.lines.length) { controls.replaceChildren(el("p", { className: "sv-msg", textContent: S.lastLine })); wrap.append(...showSolution(r), actions(r, first.value)); return; }
      controls.replaceChildren(el("p", { className: "sv-msg", textContent: fill(S.whichLaw, { from: shown, to: shown + 1 }) }), el("div", { className: "an-bar" }, pick, check, hint, showNext), msg);
    };
    wrap.append(list, controls);
    draw();
    return wrap;
  }

  function counterexample(r) {
    const box = el("section", { className: "an-verdict", role: "status" });
    box.dataset.tone = "no";
    box.append(el("h2", {}, el("span", { className: "an-mark", textContent: "✕" }), fill(S.notEqual, { rows: count(S.rows, r.total), total: r.rows })));
    const t = el("table", { className: "an-table an-diff" });
    t.append(el("thead", {}, el("tr", {}, ...r.variables.map((v) => el("th", { textContent: v })), el("th", { textContent: S.first, className: "an-out" }), el("th", { textContent: S.second, className: "an-out" }))));
    t.append(el("tbody", {}, ...r.differing.map((d) => el("tr", {}, ...r.variables.map((v) => el("td", { textContent: d.values[v] })), el("td", { textContent: d.a, className: "an-out" }), el("td", { textContent: d.b, className: "an-out" })))));
    box.append(el("p", { textContent: fill(S.counterexample, { values: r.variables.map((v) => `${v} = ${r.differing[0].values[v]}`).join(", "), a: r.differing[0].a, b: r.differing[0].b }) }), el("div", { className: "an-table-wrap" }, t));
    if (r.total > r.differing.length) box.append(el("p", { className: "an-note", textContent: fill(S.listed, { n: r.differing.length }) }));
    return box;
  }

  function draw() {
    secondBox.hidden = !isProve();
    results.replaceChildren();
    const text = workingText();
    if (!text.trim() || (isProve() && !second.value.trim())) { results.append(el("p", { className: "an-note", textContent: isProve() ? S.typeTwo : S.typeOne })); current = null; return; }
    if (isProve()) {
      const r = prove(text, second.value);
      current = r;
      if (r.error) { results.append(el("p", { className: "an-error", role: "alert", textContent: r.error })); return; }
      if (!r.equal) { results.append(counterexample(r)); return; }
      const head = el("section", { className: "an-verdict", role: "status" });
      head.dataset.tone = "yes";
      head.append(el("h2", {}, el("span", { className: "an-mark", textContent: "✓" }), S.equal));
      results.append(head);
      if (r.lines) {
        const wantLines = r.lines;
        const sol = { lines: wantLines, final: wantLines.at(-1).expression, variables: r.variables, goal: "prove", rows: r.rows };
        results.append(turn.checked ? turnView(sol) : stepsList(wantLines), ...(turn.checked ? [] : [el("p", { className: "sv-checked", textContent: fill(S.checkedBoth, { rows: count(S.rows, r.rows) }) })]));
        if (!turn.checked && can("export")) results.append(el("div", { className: "an-bar" }, button(S.copySteps, (b) => copyText(plainText(wantLines, outputName(), withSubs()), b)), button(S.copyLatex, (b) => copyText(latexText(wantLines, outputName(), withSubs()) + "\n", b))));
        results.append(el("p", { className: "an-note", textContent: S.chain }));
      } else {
        results.append(el("p", { className: "an-note", textContent: r.note }));
        r.reductions.forEach((lines, i) => results.append(el("h3", { textContent: i ? S.secondExpressionHeading : S.firstExpression }), stepsList(lines)));
        results.append(el("p", { className: "sv-checked", textContent: fill(S.checkedOwn, { rows: count(S.rows, r.rows) }) }));
      }
      return;
    }
    const r = solve(text, goal.value);
    current = r;
    if (r.error) { results.append(el("p", { className: "an-error", role: "alert", textContent: r.error })); return; }
    results.append(el("p", { className: "an-info", textContent: fill(S.summary, { goal: GOALS[r.goal], steps: count(S.steps, r.lines.length - 1), inputs: r.variables.join(", ") }) }));
    if (turn.checked) results.append(turnView(r));
    else results.append(stepsList(r.lines), ...showSolution(r, text), actions(r, text));
  }

  let timer = 0;
  const soon = () => { clearTimeout(timer); timer = setTimeout(() => { draw(); if (input) announce(); }, 200); };
  /** Input mode: the typed expressions as a function change; an invalid one says why and changes nothing. */
  function announce() {
    if (isProve() || !first.value.trim()) return;
    const r = functionsFromExpressions(first.value, schema);
    if (r.error) { if (!current?.error) say(r.error, true); return; }
    if (r.functions) { say(""); bus?.emit("change", { format: "function", text: functionText(r.functions) }); }
  }
  first.addEventListener("input", soon); second.addEventListener("input", soon);
  goal.addEventListener("change", draw); turn.addEventListener("change", draw);
  sample.addEventListener("change", () => {
    const s = SAMPLES[sample.value]; if (!s) return;
    goal.value = s.goal; first.value = s.a; second.value = s.b ?? ""; sample.value = ""; draw();
  });
  file.addEventListener("change", async () => {
    const f = file.files[0]; file.value = "";
    if (!f) return;
    await schemaReady;
    let fn;
    try { fn = JSON.parse(await f.text()); } catch (e) { say(fill(S.badJson, { file: f.name, message: e.message }), true); return; }
    if (!schema) { say(S.noSchema, true); return; }
    const problems = checkFunction(schema, fn);
    if (problems.length) { say(`${f.name}: ${problems[0]}`, true); return; }
    const text = expressionOfFunction(fn);
    if (!text) { say(fill(S.noForm, { file: f.name }), true); return; }
    first.value = `${fn.output ?? fn.id} = ${text}`; goal.value = "sop"; say(fill(fn.table.includes("-") ? S.openedDontCares : S.opened, { file: f.name })); draw();
  });

  // ?expr=... &goal=sop|pos|nand|nor|prove &expr2=... &turn=1 fill the page (for links from the other tools, and for screenshots).
  const p = params;
  if (p.get("expr")) first.value = p.get("expr");
  if (p.get("expr2")) second.value = p.get("expr2");
  if (p.get("goal") && (p.get("goal") in GOALS || p.get("goal") === "prove")) goal.value = p.get("goal");
  if (p.get("turn")) turn.checked = true;
  draw();
  return {
    draw, first, second, goal, current: () => current,
    /** Display names for the variables ({ id: { text, tex } }), from a host; null for the tool's own. */
    setNames: (n) => { names = n; draw(); },
    /** Work on `name = expression` towards a sum of products (as a function file opens), with no message. */
    setExpression: (text) => { clearTimeout(timer); first.value = text; goal.value = "sop"; say(""); draw(); },
    ready: schemaReady,
    schema: () => schema,
    destroy: () => { clearTimeout(timer); typesetting.stop(); shell.destroy(); },
  };
}
