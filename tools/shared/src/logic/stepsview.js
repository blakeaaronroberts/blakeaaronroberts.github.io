// B1: draws the steps of steps.js (canonical form to minimal form). The words are labels and numbers only; equations are \( \) text for
// MathJax (the page's typesetWhenDrawn). Everything from the function goes in with textContent, never as HTML.
// `mark(prime)` may return a node put in front of a prime (the K-map puts the group's outline there); `heading` is the section's title.

import { S, fill, plural as many } from "./strings.js";
import { el } from "./ui.js";
import { splitLatex } from "./wrap.js";

const rowName = (steps, r) => `${steps.kind === "sop" ? "m" : "M"}${r}`;
const statusName = (s) => S.steps.status[s === "not used" ? "unused" : s];
const rowList = (steps, rows) => rows.map((r) => rowName(steps, r)).join(", ");
const math = (latex) => el("span", { className: "st-math" }, ...splitLatex(latex).flatMap((p) => [el("span", { textContent: String.raw`\(${p}\)` }), " "]));
const row = (label, ...kids) => el("li", { className: "st-step" }, el("span", { className: "st-label", textContent: label }), el("div", { className: "st-body" }, ...kids.filter(Boolean)));
const plain = (text, cls = "st-note") => el("p", { className: cls, textContent: text });

function combineTable(steps, col) {
  const t = el("table", { className: "st-table" });
  t.append(el("thead", {}, el("tr", {}, ...[S.steps.ones, S.steps.rows, S.steps.cube, ""].map((h) => el("th", { scope: "col", textContent: h })))));
  const body = el("tbody");
  for (const g of col.groups) g.entries.forEach((e, i) => {
    const tr = el("tr", i === 0 ? { className: "st-first" } : {});
    tr.append(
      el("td", { textContent: i === 0 ? String(g.ones) : "" }),
      el("td", { textContent: e.minterms.join(", ") + (e.dontCare ? S.steps.dontCare : "") }),
      el("td", { className: "st-cube", textContent: e.cube }),
      el("td", { textContent: e.used ? S.steps.combined : S.steps.prime }),
    );
    body.append(tr);
  });
  t.append(body);
  return el("div", { className: "st-wrap" }, t);
}

function chartTable(steps) {
  const c = steps.chart;
  const t = el("table", { className: "st-table st-chart" });
  t.append(el("thead", {}, el("tr", {}, el("th", { scope: "col", textContent: S.steps.primeHead }), ...c.rows.map((r) => el("th", { scope: "col", textContent: rowName(steps, r) })), el("th", { scope: "col", textContent: "" }))));
  const body = el("tbody");
  for (const p of steps.primes) {
    const cells = c.rows.map((r) => el("td", { className: p.only.includes(r) ? "st-only" : "", textContent: c.cover[r].includes(p.cube) ? (p.only.includes(r) ? S.steps.only : "×") : "" }));
    body.append(el("tr", {}, el("th", { scope: "row", className: "st-cube", textContent: p.cube }), ...cells, el("td", { textContent: statusName(p.status) })));
  }
  t.append(body);
  return el("div", { className: "st-wrap" }, t);
}

function primeList(steps, mark) {
  const list = el("ul", { className: "st-primes" });
  for (const p of steps.primes) {
    list.append(el("li", {},
      mark?.(p) ?? el("span"),
      math(p.termLatex),
      el("span", { className: "st-cells", textContent: fill(S.steps.cubeRows, { cube: p.cube, rows: p.minterms.join(", ") }) }),
      el("span", { className: "st-status", textContent: statusName(p.status) + (p.group && mark ? fill(S.steps.group, { group: p.group }) : "") + (p.status === "essential" && p.only.length ? fill(S.steps.onlyCovering, { rows: rowList(steps, p.only) }) : "") }),
    ));
  }
  return list;
}

/** The steps as an ordered list of labelled lines. `steps` is stepsOf's result. */
export function stepsView(steps, { mark = null, heading = null } = {}) {
  const box = el("section", { className: "st-steps" });
  if (steps.error) { box.append(el("p", { className: "an-error", role: "alert", textContent: steps.error })); return box; }
  const sop = steps.kind === "sop", L = steps.labels;
  if (heading !== false) box.append(el("h3", { textContent: heading ?? fill(S.steps.heading, { kind: sop ? "SOP" : "POS" }) }));
  const list = el("ol", { className: "st-list" });
  const dcLatex = steps.dontCares.length ? ` + d(${steps.dontCares.join(", ")})` : "";

  list.append(row(`${L.list}`, math(`${sop ? String.raw`\sum m` : String.raw`\prod M`}(${steps.rows.join(", ")})${dcLatex}`),
    steps.rows.length ? null : plain(sop ? S.steps.noMinterms : S.steps.noMaxterms)));
  list.append(row(L.canonical, steps.rows.length ? math(steps.canonical.latex) : plain(`${steps.canonical.text}`, "st-note")));

  if (steps.columns.length) {
    const body = [];
    for (const col of steps.columns) body.push(el("h4", { textContent: col.pass === 0 ? S.steps.byOnes : fill(S.steps.pass, { pass: col.pass }) }), combineTable(steps, col));
    list.append(row(S.steps.combine, ...body));
  }
  list.append(row(S.steps.primes, steps.primes.length ? primeList(steps, mark) : plain(S.steps.none)));
  if (steps.chart.rows.length && steps.primes.length) list.append(row(S.steps.chart, chartTable(steps)));
  list.append(row(S.steps.essentialRow, steps.essential.length ? el("p", {}, ...steps.essential.flatMap((p, i) => [i ? ", " : "", math(p.termLatex)])) : plain(S.steps.none)));
  list.append(row(S.steps.chosenRow, steps.chosen.length ? el("p", {}, ...steps.chosen.flatMap((p, i) => [i ? ", " : "", math(p.termLatex)])) : plain(S.steps.noneNeeded),
    steps.covers > 1 ? plain(fill(S.steps.covers, { n: steps.covers, i: steps.coverIndex + 1 })) : null));
  list.append(row(L.minimal, math(steps.latex), el("span", { className: "st-cost", textContent: fill(S.steps.cost, { terms: many(S.steps.terms, steps.terms), literals: many(S.steps.literals, steps.literals) }) })));
  box.append(list);
  return box;
}
