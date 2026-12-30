// Finding named patterns on a grid, in every phase and orientation.
import { findAutomata, findPatterns, nextPhase, patterns, removeAgedAutomata } from "../../assets/js/life-patterns.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const gridWith = cells => {
  const grid = Array.from({ length: 100 }, () => Array(100).fill(0));
  for (const [x, y] of cells) grid[y][x] = 1;
  return grid;
};
const step = grid => grid.map((row, y) => row.map((cell, x) => {
  let count = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx || dy) count += grid[y + dy]?.[x + dx] || 0;
    }
  }
  return count === 3 || (cell && count === 2) ? 1 : 0;
}));
const translated = (cells, x, y) => cells.map(([cx, cy]) => [cx + x, cy + y]);
const liveCells = grid => grid.flatMap((row, y) => row.flatMap((cell, x) => cell ? [[x, y]] : []));
const shape = cells => {
  const minX = Math.min(...cells.map(([x]) => x));
  const minY = Math.min(...cells.map(([, y]) => y));
  return cells.map(([x, y]) => `${x - minX},${y - minY}`).sort().join(';');
};

Deno.test("the catalog contains all 19 named Wikipedia examples", () => {
  const ids = ['block', 'beehive', 'loaf', 'boat', 'tub', 'blinker', 'toad', 'beacon',
    'pulsar', 'pentadecathlon', 'glider', 'lwss', 'mwss', 'hwss', 'r-pentomino',
    'diehard', 'acorn', 'gosper-gun', 'simkin-gun'];
  assert(ids.every(id => patterns.some(item => item.id === id)), "missing a named example");
});

Deno.test("each starting form and its reflected and rotated forms are recognized", () => {
  for (const pattern of patterns) {
    for (const swap of [false, true]) {
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          const cells = pattern.cells.map(([x, y]) =>
            swap ? [45 + sx * y, 45 + sy * x] : [45 + sx * x, 45 + sy * y]
          );
          const result = findAutomata(gridWith(cells));
          assert(result.counts[pattern.id] === 1, `${pattern.name} not recognized after transform`);
          assert(shape(result.examples[pattern.id]) === shape(cells), `${pattern.name} snapshot differs`);
        }
      }
    }
  }
});

Deno.test("still lifes, oscillators and spaceships match each phase and stated period", () => {
  for (const pattern of patterns.filter(item => ['Still life', 'Oscillator', 'Spaceship'].includes(item.kind))) {
    const original = gridWith(translated(pattern.cells, 30, 30));
    let grid = original;
    for (let phase = 0; phase < pattern.period; phase++) {
      const counts = findPatterns(grid);
      assert(counts[pattern.id] === 1, `${pattern.name} phase ${phase} not recognized`);
      assert(Object.values(counts).reduce((a, b) => a + b, 0) === 1, `${pattern.name} matched fragments`);
      grid = step(grid);
    }
    assert(shape(liveCells(grid)) === shape(liveCells(original)), `${pattern.name} has an incorrect period`);
    if (pattern.kind !== 'Spaceship') {
      assert(JSON.stringify(grid) === JSON.stringify(original), `${pattern.name} unexpectedly moved`);
    } else {
      assert(JSON.stringify(grid) !== JSON.stringify(original), `${pattern.name} did not move`);
    }
  }
});

Deno.test("larger shapes and nearby cells are not mistaken for an isolated block", () => {
  const block = [[0, 0], [1, 0], [0, 1], [1, 1]];
  assert(findPatterns(gridWith(block)).block === 1, "edge block not recognized");
  assert(findPatterns(gridWith([...block, [2, 2]])).block === 0, "matched a block with a live border cell");
  assert(Object.values(findPatterns([])).every(count => count === 0), "empty grid matched an automaton");
});

Deno.test("aging independently removes whole recognized automata without mutating the grid", () => {
  const block = [[0, 0], [1, 0], [0, 1], [1, 1]];
  const first = translated(block, 3, 3);
  const second = translated(block, 12, 12);
  const grid = gridWith([...first, ...second, [30, 30]]);
  const matches = findAutomata(grid).matches;
  assert(matches.filter(match => match.id === 'block').length === 2, "missing a block instance");
  assert(removeAgedAutomata(grid, 0, () => { throw new Error("zero aging sampled randomness"); }) === grid,
    "zero aging changed the grid");
  const draws = [0.009, 0.01];
  const result = removeAgedAutomata(grid, 0.01, () => draws.shift());
  assert(first.every(([x, y]) => result[y][x] === 0), "selected block survived");
  assert(second.every(([x, y]) => result[y][x] === 1), "block at threshold died");
  assert(result[30][30] === 1, "unrecognized cell was removed");
  assert(first.every(([x, y]) => grid[y][x] === 1), "input grid was mutated");
});

Deno.test("gun snapshots match computed early phases and their real cells", () => {
  for (const gun of patterns.filter(item => item.kind === 'Gun')) {
    let cells = translated(gun.cells, 30, 30);
    for (let generation = 0; generation < 15; generation++) {
      const result = findAutomata(gridWith(cells));
      assert(result.counts[gun.id] === 1, `${gun.name} generation ${generation} not recognized`);
      assert(shape(result.examples[gun.id]) === shape(cells), `${gun.name} snapshot differs`);
      cells = nextPhase(cells);
    }
  }
});
