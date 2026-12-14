// BUG5: a shorter chain of laws than the library's, when one exists. No DOM.
// No new minimiser: the goal is one of the library's own minimal covers (qm), and every line is one application of one law.
// A breadth-first search, so the first chain found is a shortest one among these moves; it gives up after BUDGET trees and
// the library's chain is kept. solver.js checks every line against the truth table.

import { toString, key, minimize, cubesOfSop, variablesOf } from "../../../shared/src/logic/model/logic/index.mjs";
import { c, v, not, and, or } from "../../../shared/src/logic/model/logic/expr.mjs";
import { sopFromCubes } from "../../../shared/src/logic/model/logic/function.mjs";
import { compareCubes } from "../../../shared/src/logic/model/logic/qm.mjs";

const BUDGET = 1500, MAX_LITERALS = 16;

const mk = (op, a) => (a.length === 0 ? c(op === "and" ? 1 : 0) : a.length === 1 ? a[0] : (op === "and" ? and : or)(...a));
const flat = (op, a) => mk(op, a.flatMap((x) => (x.t === op ? x.args : [x])));
const isNot = (a, b) => (a.t === "not" && key(a.a) === key(b)) || (b.t === "not" && key(b.a) === key(a));
const literals = (e) => (e.t === "var" || e.t === "const" ? 1 : e.t === "not" ? literals(e.a) : e.args.reduce((k, a) => k + literals(a), 0));
const partsOf = (term, op) => (term.t === op ? term.args : [term]);
const other = { and: "or", or: "and" };

/** Every single-law rewrite of the node itself: [tree, rule, law?]. */
function here(n, vars) {
  const out = [];
  const add = (tree, rule, law) => out.push([tree, rule, law]);
  if (n.t === "not") {
    if (n.a.t === "const") add(c(1 - n.a.v), "complement of a constant");
    if (n.a.t === "not") add(n.a.a, "involution");
    if (n.a.t === "and" || n.a.t === "or") add(flat(other[n.a.t], n.a.args.map((x) => not(x))), "De Morgan");
    return out;
  }
  if (n.t === "xor") {
    const [a, b] = n.args;
    add(or(flat("and", [a, not(b)]), flat("and", [not(a), b])), "XOR definition");
    return out;
  }
  if (n.t !== "and" && n.t !== "or") return out;
  const op = n.t, inner = other[op], args = n.args;
  const drop = (...gone) => args.filter((_, i) => !gone.includes(i));
  const unit = op === "and" ? 1 : 0;
  if (args.some((a) => a.t === op)) add(flat(op, args), "associative");
  if (args.some((a) => a.t === "const" && a.v === unit)) add(mk(op, args.filter((a) => !(a.t === "const" && a.v === unit))), "identity");
  if (args.some((a) => a.t === "const" && a.v !== unit)) add(c(1 - unit), "null element");
  const unique = args.filter((a, i) => args.findIndex((b) => key(b) === key(a)) === i);
  if (unique.length < args.length) add(mk(op, unique), "idempotent");
  if (args.some((a) => args.some((b) => isNot(a, b)))) add(c(1 - unit), "complement");
  const sets = args.map((a) => new Set(partsOf(a, inner).map(key)));
  const within = (a, b) => [...a].every((k) => b.has(k));
  for (let i = 0; i < args.length; i++) {
    for (let j = 0; j < args.length; j++) {
      if (i === j) continue;
      const a = partsOf(args[i], inner), b = partsOf(args[j], inner);
      if (sets[i].size < sets[j].size && within(sets[i], sets[j])) add(mk(op, drop(j)), "absorption");
      for (const l of a) {   // X + X'Y = X + Y
        const lc = b.find((x) => isNot(x, l));
        if (!lc) continue;
        const rest = a.filter((x) => x !== l).map(key), bRest = b.filter((x) => x !== lc);
        const kb = new Set(bRest.map(key));
        if (rest.every((k) => kb.has(k))) add(mk(op, args.map((x, k) => (k === j ? mk(inner, bRest) : x))), "simplification");
      }
      if (j < i) continue;
      const onlyA = a.filter((x) => !sets[j].has(key(x))), onlyB = b.filter((x) => !sets[i].has(key(x)));
      const common = a.filter((x) => sets[j].has(key(x)));
      if (a.length === b.length && onlyA.length === 1 && onlyB.length === 1 && isNot(onlyA[0], onlyB[0])) add(mk(op, args.map((x, k) => (k === i ? mk(inner, common) : x)).filter((_, k) => k !== j)), "combining");
      // (X + Y)(X + Z) = X + YZ, the distributive law read towards the sum of products.
      if (op === "and" && args[i].t === "or" && args[j].t === "or" && common.length && onlyA.length && onlyB.length) {
        const joined = flat("or", [...common, flat("and", [mk("or", onlyA), mk("or", onlyB)])]);
        add(flat(op, args.map((x, k) => (k === i ? joined : x)).filter((_, k) => k !== j)), "distributive", "(X + Y)(X + Z) = X + YZ");
      }
      // consensus: XY + X'Z + YZ = XY + X'Z
      const clash = a.filter((x) => b.some((y) => isNot(x, y)));
      if (clash.length === 1) {
        const merged = new Set([...a, ...b].filter((x) => !(isNot(x, clash[0]) || x === clash[0])).map(key));
        for (let k = 0; k < args.length; k++) if (k !== i && k !== j && within(merged, sets[k])) add(mk(op, drop(k)), "consensus");
      }
    }
  }
  if (op === "and") {
    args.forEach((a, i) => {
      if (a.t === "or") add(mk("or", a.args.map((t) => flat("and", [...args.slice(0, i), t, ...args.slice(i + 1)]))), "distributive");
    });
  }
  return out;
}

/** Every single-law rewrite anywhere in the tree. */
function moves(tree, vars) {
  const out = here(tree, vars);
  if (tree.t === "not") for (const [t, rule, law] of moves(tree.a, vars)) out.push([not(t), rule, law]);
  else if (tree.args) tree.args.forEach((a, i) => {
    for (const [t, rule, law] of moves(a, vars)) out.push([{ ...tree, args: tree.args.map((x, k) => (k === i ? t : x)) }, rule, law]);
  });
  return out;
}

/** Expanding one term of the whole sum by a missing variable: X = XY + XY'. Tried because it can open a shorter way. */
function expansions(tree, vars) {
  const terms = tree.t === "or" ? tree.args : [tree];
  const out = [];
  terms.forEach((term, i) => {
    const lits = partsOf(term, "and");
    if (!lits.every((l) => l.t === "var" || (l.t === "not" && l.a.t === "var"))) return;
    const used = new Set(lits.map((l) => (l.t === "var" ? l.name : l.a.name)));
    for (const name of vars.filter((x) => !used.has(x))) {
      const two = [flat("and", [...lits, v(name)]), flat("and", [...lits, not(v(name))])];
      out.push([mk("or", [...terms.slice(0, i), ...two, ...terms.slice(i + 1)]), "combining", "X = XY + XY'"]);
    }
  });
  return out;
}

/** The cube ("1-0") of a product of distinct literals, or null. */
function cubeOfTerm(term, vars) {
  const q = vars.map(() => "-");
  for (const l of partsOf(term, "and")) {
    const name = l.t === "var" ? l.name : l.t === "not" && l.a.t === "var" ? l.a.name : null;
    const i = vars.indexOf(name);
    if (i < 0 || q[i] !== "-") return null;
    q[i] = l.t === "var" ? "1" : "0";
  }
  return q.join("");
}

/**
 * A chain of at most `most` law applications from `start` to a minimal sum of products:
 * [{ tree, rule, law? }] (the start not included), or null when none is found.
 */
export function shortestRoute(start, vars, table, most) {
  if (most < 1 || literals(start) > MAX_LITERALS || variablesOf(start).length === 0) return null;
  const covers = minimize(table).sop.covers.map((cv) => [...cv].sort().join("|"));
  const isGoal = (t) => {
    if (t.t === "const") return true;
    const cubes = (t.t === "or" ? t.args : [t]).map((x) => cubeOfTerm(x, vars));
    return cubes.every(Boolean) && covers.includes([...cubes].sort().join("|"));
  };
  // The library writes its answer with terms and letters in order; a last commutative line does the same here.
  const ordered = (t) => {
    if (t.t === "const") return t;
    return sopFromCubes([...cubesOfSop(t, vars)].sort(compareCubes), vars);
  };
  const limit = literals(start) + 4;
  const seen = new Set([toString(start)]);
  let level = [{ tree: start, path: [] }], made = 0;
  for (let depth = 1; depth <= most && level.length; depth++) {
    const next = [];
    for (const node of level) {
      for (const [tree, rule, law] of [...moves(node.tree, vars), ...expansions(node.tree, vars)]) {
        const id = toString(tree);
        if (seen.has(id)) continue;
        seen.add(id);
        const path = [...node.path, { tree, rule, law }];
        if (isGoal(tree)) {
          const sorted = ordered(tree);
          if (toString(sorted) === toString(tree)) return path;
          if (depth < most) return [...path, { tree: sorted, rule: "commutative" }];
          continue;
        }
        if (depth < most && literals(tree) <= limit) next.push({ tree, path });
        if (++made > BUDGET) return null;
      }
    }
    level = next;
  }
  return null;
}
