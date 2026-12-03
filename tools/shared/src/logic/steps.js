// B1: the path from the canonical form to the minimal form of one output, as data. No DOM.
//
// Nothing is worked out again here. The library's minimize() (logic/qm.mjs: Quine-McCluskey combining columns, the prime-implicant
// chart, essentials, then Petrick's method for every smallest cover) already returns each step; this file only names them for a
// student: the rows listed, the combining table grouped by number of 1s, the primes with their status, the chart, the cover chosen.
// Each prime that is in the cover shown carries `group`, its number on the K-map (cover cubes are in the order the map numbers its
// groups). A cover is checked against the table before it is returned; a mismatch gives { error } and no steps.
//
// kind "sop" works on the 1s (product terms, cubes read "1" = the variable); "pos" works on the 0s (sum terms, cubes read "1" = the
// variable's complement). X rows join the combining table but never have to be covered.

import { minimize, rowsOf, cubeMinterms, literalCount, sopFromCubes, posFromCubes, toString, parse, truthTable } from "./model/logic/index.mjs";
import { latexExpr, plainExpr, renameVars } from "./forms.js";

const names3 = { sop: ["Minterms", "Canonical SOP", "Minimal SOP"], pos: ["Maxterms", "Canonical POS", "Minimal POS"] };

/** "A'B'C" or "(A + B)(C)" in display names, plain and LaTeX. */
function shown(e, names) {
  return { text: names ? plainExpr(e, names) : toString(e), latex: latexExpr(e, names) };
}

/**
 * The steps for the table `table` over `variables`. `cover` picks among equally small covers; `names` is { id: { text, tex } } or null.
 * Returns { kind, labels, rows, dontCares, canonical: {text, latex}, columns: [{ pass, groups: [{ ones, entries: [{ cube, minterms,
 * dontCare, used }] }] }], primes: [{ cube, term, termLatex, minterms, only, status, group }], chart: { rows, primes, cover },
 * essential, chosen, covers, coverIndex, expression, latex, terms, literals, constant: "zero" | "one" | null }, or { error }.
 */
export function stepsOf(variables, table, kind = "sop", cover = 0, names = null) {
  const n = variables.length, build = kind === "sop" ? sopFromCubes : posFromCubes;
  const { on, off, dc } = rowsOf(table), listed = kind === "sop" ? on : off;
  let q;
  try { q = minimize(table)[kind]; } catch (e) { return { error: `Could not find the smallest form: ${e.message}` }; }
  const index = Math.min(cover, q.covers.length - 1), chosenCubes = q.covers[index];
  const term = (cube) => shown(build([cube], variables), names);
  const dcSet = new Set(dc);
  const cubeOf = (r) => [...Array(n)].map((_, i) => String((r >> (n - 1 - i)) & 1)).join("");
  const whole = shown(build(chosenCubes, variables), names);

  // The check: the cover agrees with the table everywhere that is not X, and every row it uses beyond the listed ones is an X.
  const t = truthTable(build(chosenCubes, variables), variables);
  for (let r = 0; r < table.length; r++) if (table[r] !== "-" && table[r] !== t[r]) return { error: `The form ${whole.text} did not match the table (row ${r}), so its steps are not shown. This is a fault in the tool; please report the table.` };

  // The combining table: each pass lists its entries by the number of 1s in the cube, with whether the entry combined into the next pass.
  const columns = q.columns.map((col, i) => {
    const groups = new Map();
    for (const e of col) {
      const ones = [...e.cube].filter((ch) => ch === "1").length;
      if (!groups.has(ones)) groups.set(ones, []);
      groups.get(ones).push({ cube: e.cube, minterms: e.minterms, dontCare: i === 0 && dcSet.has(e.minterms[0]), used: e.used });
    }
    return { pass: i, groups: [...groups].sort((a, b) => a[0] - b[0]).map(([ones, entries]) => ({ ones, entries: entries.sort((a, b) => a.minterms[0] - b.minterms[0] || a.minterms.length - b.minterms.length) })) };
  });

  const care = Object.keys(q.chart).map(Number).sort((a, b) => a - b);
  const essentialSet = new Set(q.essentials), chosenSet = new Set(chosenCubes);
  const primes = q.primes.map((cube) => {
    const only = care.filter((r) => q.chart[r].length === 1 && q.chart[r][0] === cube);
    const status = essentialSet.has(cube) ? "essential" : chosenSet.has(cube) ? "chosen" : "not used";
    const g = chosenCubes.indexOf(cube);
    const tm = term(cube);
    return { cube, term: tm.text, termLatex: tm.latex, minterms: cubeMinterms(cube), only, status, group: g < 0 ? null : g + 1 };
  });
  const constant = whole.text === "0" ? "zero" : whole.text === "1" ? "one" : null;
  return {
    kind, labels: { list: names3[kind][0], canonical: names3[kind][1], minimal: names3[kind][2] },
    rows: listed, dontCares: dc,
    canonical: shown(build(listed.map(cubeOf), variables), names),
    columns, primes,
    chart: { rows: care, primes: q.primes, cover: q.chart },
    essential: primes.filter((p) => p.status === "essential"), chosen: primes.filter((p) => p.status === "chosen"),
    covers: q.covers.length, coverIndex: index,
    expression: whole.text, latex: whole.latex, terms: chosenCubes.length, literals: chosenCubes.reduce((k, c) => k + literalCount(c), 0),
    constant,
  };
}
