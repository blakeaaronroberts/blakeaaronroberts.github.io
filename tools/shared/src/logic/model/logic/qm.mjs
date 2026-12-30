// Quine-McCluskey minimisation, with a cover step that finds every minimal
// cover (Petrick's method), for sum of products and product of sums.
//
// A cube is a string with one character per variable, in variable order:
// "1" (the variable), "0" (its complement) or "-" (absent). "1-0" over A, B, C
// is the product AC' in SOP, and the sum A' + C in POS (a POS cube describes a
// zero of the function, so its literals are complemented).
//
// "Minimal" means the fewest terms, then the fewest literals. All covers with
// that cost are returned; `covers.length > 1` means the choice is not unique.

const rank = (s) => s.replace(/1/g, "a").replace(/0/g, "b").replace(/-/g, "c");

/** Order cubes: "1" before "0" before "-", position by position. */
export function compareCubes(a, b) {
  const ra = rank(a);
  const rb = rank(b);
  return ra < rb ? -1 : ra > rb ? 1 : 0;
}

export const literalCount = (cube) => cube.replace(/-/g, "").length;

/** Rows (minterm numbers) a cube covers, ascending. */
export function cubeMinterms(cube) {
  const n = cube.length;
  let rows = [0];
  for (let i = 0; i < n; i++) {
    const bit = 1 << (n - 1 - i);
    if (cube[i] === "1") rows = rows.map((r) => r | bit);
    else if (cube[i] === "-") rows = rows.flatMap((r) => [r, r | bit]);
  }
  return rows.sort((a, b) => a - b);
}

function toCube(bits, mask, n) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const b = 1 << (n - 1 - i);
    s += mask & b ? "-" : bits & b ? "1" : "0";
  }
  return s;
}

const popcount = (x) => { let k = 0; for (; x; x &= x - 1) k++; return k; };

/**
 * Minimise the function whose rows in `on` are 1 and in `dc` are don't-care,
 * over n variables. Returns the steps as data, for a tool to show:
 *   columns     the combining columns: [{ cube, minterms, used }]
 *   primes      every prime implicant (cubes, sorted)
 *   essentials  primes that are the only cover of some row
 *   chart       { row: [primes covering it] } for the rows that must be 1
 *   covers      every minimal cover (each a sorted list of cubes)
 */
export function quineMcCluskey(n, on, dc = []) {
  const careOn = [...new Set(on)].sort((a, b) => a - b);
  const all = [...new Set([...on, ...dc])].sort((a, b) => a - b);

  // Combining columns.
  let current = all.map((m) => ({ bits: m, mask: 0 }));
  const columns = [];
  const primes = new Map(); // cube -> { bits, mask }
  while (current.length > 0) {
    const used = new Set();
    const next = new Map();
    const byKey = (x) => `${x.mask}:${x.bits}`;
    for (let i = 0; i < current.length; i++) {
      for (let j = i + 1; j < current.length; j++) {
        const a = current[i];
        const b = current[j];
        if (a.mask !== b.mask) continue;
        const diff = a.bits ^ b.bits;
        if (popcount(diff) !== 1) continue;
        used.add(byKey(a));
        used.add(byKey(b));
        const merged = { bits: a.bits & ~diff, mask: a.mask | diff };
        next.set(byKey(merged), merged);
      }
    }
    const column = current
      .map((x) => ({ cube: toCube(x.bits, x.mask, n), x, used: used.has(byKey(x)) }))
      .sort((p, q) => popcount(p.x.bits) - popcount(q.x.bits) || compareCubes(p.cube, q.cube));
    columns.push(column.map(({ cube, used: u }) => ({ cube, minterms: cubeMinterms(cube), used: u })));
    for (const { cube, x, used: u } of column) if (!u) primes.set(cube, x);
    current = [...next.values()];
  }

  const primeList = [...primes.keys()].sort(compareCubes);
  const covering = new Map(primeList.map((p) => [p, new Set(cubeMinterms(p))]));
  const chart = {};
  for (const m of careOn) chart[m] = primeList.filter((p) => covering.get(p).has(m));

  const essentials = primeList.filter((p) => careOn.some((m) => chart[m].length === 1 && chart[m][0] === p));
  const coveredByEssentials = new Set(essentials.flatMap((p) => [...covering.get(p)]));
  const remaining = careOn.filter((m) => !coveredByEssentials.has(m));

  // Every minimal way to cover the remaining rows.
  const lits = primeList.map(literalCount);
  const solved = solveChart(remaining.map((m) => chart[m].map((p) => primeList.indexOf(p))), lits);
  const covers = solved.sets
    .map((set) => [...essentials, ...set.map((i) => primeList[i])].sort(compareCubes))
    .map((cover) => ({ cover, key: rank(cover.join(",")) }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    .map((x) => x.cover);
  const result = { columns, primes: primeList, essentials, chart, covers };
  if (!solved.optimal) result.optimal = false;
  if (!solved.complete) result.complete = false;
  return result;
}

/** Search limits. Counts, not times, so every run (and the Python twin) agrees. */
const NODE_LIMIT = 20000;
const COVER_LIMIT = 2048;

/**
 * Every cheapest set of columns (fewest, then fewest literals) that covers all
 * rows. `rows[r]` lists the columns covering row r; `lits[c]` is c's cost.
 * Row and strict column dominance first, then branch and bound, seeded with a
 * greedy cover. `optimal` is false if the node limit stopped the search (the
 * sets are then the best found); `complete` is false if ties may be missing.
 */
function solveChart(rows, lits) {
  let table = rows.map((options) => new Set(options));
  const subset = (a, b) => { for (const x of a) if (!b.has(x)) return false; return true; };
  for (let changed = true; changed;) {
    changed = false;
    // A row whose columns include another row's is covered with it.
    const kept = [];
    for (const row of [...table].sort((a, b) => a.size - b.size)) {
      if (kept.some((k) => subset(k, row))) changed = true;
      else kept.push(row);
    }
    table = kept;
    // A column covering no more than a strictly cheaper one is in no minimal cover.
    const covered = new Map();
    table.forEach((row, r) => { for (const c of row) (covered.get(c) ?? covered.set(c, new Set()).get(c)).add(r); });
    for (const [c, mine] of covered) {
      for (const [d, theirs] of covered) {
        if (lits[d] < lits[c] && subset(mine, theirs)) {
          for (const row of table) row.delete(c);
          covered.delete(c);
          changed = true;
          break;
        }
      }
    }
  }

  const options = table.map((row) => [...row].sort((a, b) => a - b));
  const rowsBy = new Map();
  options.forEach((row, r) => { for (const c of row) rowsBy.set(c, (rowsBy.get(c) ?? 0n) | (1n << BigInt(r))); });
  const all = (1n << BigInt(options.length)) - 1n;

  // Greedy cover: most new rows, then fewest literals.
  const greedy = [];
  for (let left = all; left !== 0n;) {
    let best = -1;
    let gain = 0;
    for (const [c, mask] of rowsBy) {
      const k = popcountBig(mask & left);
      if (k > gain || (k === gain && k > 0 && lits[c] < lits[best])) { best = c; gain = k; }
    }
    greedy.push(best);
    left &= ~rowsBy.get(best);
  }
  for (let i = greedy.length - 1; i >= 0; i--) {
    const others = greedy.reduce((m, c, j) => (j === i ? m : m | rowsBy.get(c)), 0n);
    if (others === all) greedy.splice(i, 1);
  }

  let bestTerms = greedy.length;
  let bestLits = greedy.reduce((k, c) => k + lits[c], 0);
  let sets = [];
  let complete = true;
  let nodes = 0;
  let stopped = false;
  // A node costs about one pass over the rows: fewer nodes for big charts.
  const limit = Math.floor((NODE_LIMIT * 32) / Math.max(32, options.length));
  const chosen = [];
  const excluded = new Set();

  const search = (left, cost) => {
    if (stopped) return;
    if (++nodes > limit) { stopped = true; return; }
    if (left === 0n) {
      if (chosen.length < bestTerms || (chosen.length === bestTerms && cost < bestLits)) {
        bestTerms = chosen.length;
        bestLits = cost;
        sets = [];
        complete = true;
      }
      if (chosen.length === bestTerms && cost === bestLits) {
        if (sets.length < COVER_LIMIT) sets.push([...chosen]);
        else complete = false;
      }
      return;
    }
    // Rows sharing no column each need their own: a lower bound.
    const open = [];
    for (let r = 0; r < options.length; r++) {
      if ((left >> BigInt(r)) & 1n) {
        const free = options[r].filter((c) => !excluded.has(c));
        if (free.length === 0) return;
        open.push(free);
      }
    }
    open.sort((a, b) => a.length - b.length);
    const taken = new Set();
    let terms = chosen.length;
    let low = cost;
    for (const free of open) {
      if (free.some((c) => taken.has(c))) continue;
      for (const c of free) taken.add(c);
      terms++;
      low += Math.min(...free.map((c) => lits[c]));
    }
    if (terms > bestTerms || (terms === bestTerms && low > bestLits)) return;
    // Branch on the row with fewest columns; each set is reached once.
    const tried = [];
    for (const c of open[0]) {
      chosen.push(c);
      search(left & ~rowsBy.get(c), cost + lits[c]);
      chosen.pop();
      excluded.add(c);
      tried.push(c);
    }
    for (const c of tried) excluded.delete(c);
  };
  search(all, 0);

  if (sets.length === 0) sets = [greedy];
  return { sets, optimal: !stopped, complete: complete && !stopped };
}

function popcountBig(x) {
  let k = 0;
  for (; x; x &= x - 1n) k++;
  return k;
}

/** Rows of a table string ("0", "1", "-") by their value. */
export function rowsOf(table) {
  const on = [];
  const off = [];
  const dc = [];
  [...table].forEach((ch, r) => (ch === "1" ? on : ch === "0" ? off : dc).push(r));
  return { on, off, dc };
}

/** Minimal SOP and POS of a table. POS minimises the zeros the same way. */
export function minimize(table) {
  const n = Math.log2(table.length);
  if (!Number.isInteger(n)) throw new Error("table length must be a power of 2");
  const { on, off, dc } = rowsOf(table);
  return { sop: quineMcCluskey(n, on, dc), pos: quineMcCluskey(n, off, dc) };
}
