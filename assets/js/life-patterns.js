// Named Conway patterns and how they are found on the grid. Pure; no DOM.
import { nextLifeCell } from './life-rules.js';

// The library: id, name, description and the cells of one phase; `period` for patterns that repeat.
export const patterns = [
  {
    id: 'block', name: 'Block', kind: 'Still life', period: 1,
    description: 'Four living cells form a square that remains unchanged in an undisturbed grid.',
    cells: [[0, 0], [1, 0], [0, 1], [1, 1]],
  },
  {
    id: 'beehive', name: 'Beehive', kind: 'Still life', period: 1,
    description: 'Six living cells form a still life with an empty center.',
    cells: [[1, 0], [2, 0], [0, 1], [3, 1], [1, 2], [2, 2]],
  },
  {
    id: 'loaf', name: 'Loaf', kind: 'Still life', period: 1,
    description: 'Seven living cells form an asymmetric still life.',
    cells: [[1, 0], [2, 0], [0, 1], [3, 1], [1, 2], [3, 2], [2, 3]],
  },
  {
    id: 'boat', name: 'Boat', kind: 'Still life', period: 1,
    description: 'Five living cells form a small still life.',
    cells: [[0, 0], [1, 0], [0, 1], [2, 1], [1, 2]],
  },
  {
    id: 'tub', name: 'Tub', kind: 'Still life', period: 1,
    description: 'Four living cells surround an empty center and remain unchanged in an undisturbed grid.',
    cells: [[1, 0], [0, 1], [2, 1], [1, 2]],
  },
  {
    id: 'blinker', name: 'Blinker', kind: 'Oscillator', period: 2,
    description: 'Three living cells alternate between a horizontal and a vertical line every generation.',
    cells: [[0, 0], [1, 0], [2, 0]],
  },
  {
    id: 'toad', name: 'Toad', kind: 'Oscillator', period: 2,
    description: 'Six living cells alternate between two shapes, returning to the starting shape every two generations.',
    cells: [[1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1]],
  },
  {
    id: 'beacon', name: 'Beacon', kind: 'Oscillator', period: 2,
    description: 'Two groups of cells alternate between six and eight living cells every two generations.',
    cells: [[0, 0], [1, 0], [0, 1], [3, 2], [2, 3], [3, 3]],
  },
  {
    id: 'pulsar', name: 'Pulsar', kind: 'Oscillator', period: 3,
    description: 'A symmetric oscillator returns to its starting state every three generations.',
    cells: [[2,0],[3,0],[4,0],[8,0],[9,0],[10,0],[0,2],[5,2],[7,2],[12,2],[0,3],[5,3],[7,3],[12,3],[0,4],[5,4],[7,4],[12,4],[2,5],[3,5],[4,5],[8,5],[9,5],[10,5],[2,7],[3,7],[4,7],[8,7],[9,7],[10,7],[0,8],[5,8],[7,8],[12,8],[0,9],[5,9],[7,9],[12,9],[0,10],[5,10],[7,10],[12,10],[2,12],[3,12],[4,12],[8,12],[9,12],[10,12]],
  },
  {
    id: 'pentadecathlon', name: 'Pentadecathlon', kind: 'Oscillator', period: 15,
    description: 'This oscillator returns to its starting state after fifteen generations.',
    cells: [[2,0],[7,0],[0,1],[1,1],[3,1],[4,1],[5,1],[6,1],[8,1],[9,1],[2,2],[7,2]],
  },
  {
    id: 'glider', name: 'Glider', kind: 'Spaceship', period: 4,
    description: 'Five living cells cycle through four phases, moving one cell diagonally every four generations on an undisturbed grid.',
    cells: [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]],
  },
  {
    id: 'lwss', name: 'Lightweight spaceship', kind: 'Spaceship', period: 4,
    description: 'A spaceship that moves two cells horizontally or vertically every four generations.',
    cells: [[1,0],[4,0],[0,1],[0,2],[4,2],[0,3],[1,3],[2,3],[3,3]],
  },
  {
    id: 'mwss', name: 'Middleweight spaceship', kind: 'Spaceship', period: 4,
    description: 'A spaceship that moves two cells horizontally or vertically every four generations.',
    cells: [[3,0],[1,1],[5,1],[0,2],[0,3],[5,3],[0,4],[1,4],[2,4],[3,4],[4,4]],
  },
  {
    id: 'hwss', name: 'Heavyweight spaceship', kind: 'Spaceship', period: 4,
    description: 'A spaceship that moves two cells horizontally or vertically every four generations.',
    cells: [[3,0],[4,0],[1,1],[6,1],[0,2],[0,3],[6,3],[0,4],[1,4],[2,4],[3,4],[4,4],[5,4]],
  },
  {
    id: 'r-pentomino', name: 'R-pentomino', kind: 'Methuselah', period: null,
    description: 'This five-cell starting form evolves for 1,103 generations before stabilizing in an unbounded world.',
    cells: [[1,0],[2,0],[0,1],[1,1],[1,2]],
  },
  {
    id: 'diehard', name: 'Diehard', kind: 'Methuselah', period: null,
    description: 'This seven-cell starting form dies out after 130 generations in an unbounded world.',
    cells: [[6,0],[0,1],[1,1],[1,2],[5,2],[6,2],[7,2]],
  },
  {
    id: 'acorn', name: 'Acorn', kind: 'Methuselah', period: null,
    description: 'This seven-cell starting form evolves for 5,206 generations before stabilizing in an unbounded world.',
    cells: [[1,0],[3,1],[0,2],[1,2],[4,2],[5,2],[6,2]],
  },
  {
    id: 'gosper-gun', name: 'Gosper glider gun', kind: 'Gun', period: 30,
    description: 'A stationary source emits a glider every 30 generations in an unbounded world.',
    cells: [[24,0],[22,1],[24,1],[12,2],[13,2],[20,2],[21,2],[34,2],[35,2],[11,3],[15,3],[20,3],[21,3],[34,3],[35,3],[0,4],[1,4],[10,4],[16,4],[20,4],[21,4],[0,5],[1,5],[10,5],[14,5],[16,5],[17,5],[22,5],[24,5],[10,6],[16,6],[24,6],[11,7],[15,7],[12,8],[13,8]],
  },
  {
    id: 'simkin-gun', name: 'Simkin glider gun', kind: 'Gun', period: 120,
    description: 'A stationary source emits a glider every 120 generations in an unbounded world.',
    cells: [[0,0],[1,0],[7,0],[8,0],[0,1],[1,1],[7,1],[8,1],[4,3],[5,3],[4,4],[5,4],[22,9],[23,9],[25,9],[26,9],[21,10],[27,10],[21,11],[28,11],[31,11],[32,11],[21,12],[22,12],[23,12],[27,12],[31,12],[32,12],[26,13],[20,17],[21,17],[20,18],[21,19],[22,19],[23,19],[23,20]],
  },
];

const offsets = [];
for (let y = -1; y <= 1; y++) {
  for (let x = -1; x <= 1; x++) {
    if (x || y) offsets.push([x, y]);
  }
}

/** A pattern's cells moved to the origin and sorted, as text: equal for two copies of one shape. */
function key(cells) {
  const minX = Math.min(...cells.map(([x]) => x));
  const minY = Math.min(...cells.map(([, y]) => y));
  return cells.map(([x, y]) => `${x - minX},${y - minY}`).sort().join(';');
}

/** The next generation of a set of cells in an unbounded world. */
export function nextPhase(cells) {
  const alive = new Set(cells.map(([x, y]) => `${x},${y}`));
  const neighbors = new Map();
  for (const [x, y] of cells) {
    for (const [dx, dy] of offsets) {
      const position = `${x + dx},${y + dy}`;
      neighbors.set(position, (neighbors.get(position) || 0) + 1);
    }
  }
  return [...neighbors].filter(([position, count]) =>
    nextLifeCell(alive.has(position), count)
  ).map(([position]) => position.split(',').map(Number));
}

// Every phase of every pattern in all eight orientations, as offsets from its first cell in reading order. Templates are
// grouped by which four later neighbours of that cell are alive, so a grid cell is compared with one group only.
const templates = Array.from({ length: 16 }, () => []);
const maskOffsets = [[1, 0], [-1, 1], [0, 1], [1, 1]];
for (const pattern of patterns) {
  let phase = pattern.cells;
  const seen = new Set();
  for (let i = 0; i < (pattern.period || 1); i++) {
    for (const [swap, sx, sy] of [
      [false, 1, 1], [false, 1, -1], [false, -1, 1], [false, -1, -1],
      [true, 1, 1], [true, 1, -1], [true, -1, 1], [true, -1, -1],
    ]) {
      const transformed = phase.map(([x, y]) => swap ? [sx * y, sy * x] : [sx * x, sy * y]);
      const signature = key(transformed);
      if (seen.has(signature)) continue;
      seen.add(signature);
      const cells = signature.split(';').map(position => position.split(',').map(Number))
        .sort(([ax, ay], [bx, by]) => ay - by || ax - bx);
      const [anchorX, anchorY] = cells[0];
      const live = cells.slice(1).map(([x, y]) => [x - anchorX, y - anchorY]);
      const occupied = new Set(cells.map(([x, y]) => `${x},${y}`));
      const width = Math.max(...cells.map(([x]) => x)) + 1;
      const height = Math.max(...cells.map(([, y]) => y)) + 1;
      const empty = [];
      for (let y = -1; y <= height; y++) {
        for (let x = -1; x <= width; x++) {
          if (!occupied.has(`${x},${y}`)) empty.push([x - anchorX, y - anchorY]);
        }
      }
      const mask = maskOffsets.reduce((value, [dx, dy], bit) =>
        value | (occupied.has(`${anchorX + dx},${anchorY + dy}`) ? 1 << bit : 0), 0);
      templates[mask].push({ id: pattern.id, live, empty });
    }
    phase = nextPhase(phase);
  }
}

// Largest first, so a small pattern is not reported inside a larger one.
for (const bucket of templates) bucket.sort((a, b) => b.live.length - a.live.length);

/** Isolated patterns on a grid (rows of 0 or 1): how many of each, the cells of one example, and every match. */
export function findAutomata(grid) {
  const counts = Object.fromEntries(patterns.map(pattern => [pattern.id, 0]));
  const examples = {};
  const matches = [];
  const rows = grid.length;
  const columns = rows ? grid[0].length : 0;
  const covered = Array.from({ length: rows }, () => new Uint8Array(columns));

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      if (!grid[y][x] || covered[y][x]) continue;
      if (grid[y][x - 1] || grid[y - 1]?.[x - 1] || grid[y - 1]?.[x] || grid[y - 1]?.[x + 1]) continue;
      const mask = maskOffsets.reduce((value, [dx, dy], bit) =>
        value | (grid[y + dy]?.[x + dx] ? 1 << bit : 0), 0);
      for (const template of templates[mask]) {
        if (template.live.every(([dx, dy]) => grid[y + dy]?.[x + dx] === 1 && !covered[y + dy][x + dx]) &&
            template.empty.every(([dx, dy]) => !grid[y + dy]?.[x + dx])) {
          counts[template.id]++;
          examples[template.id] = [[x, y], ...template.live.map(([dx, dy]) => [x + dx, y + dy])];
          matches.push({ id: template.id, cells: examples[template.id] });
          for (const [cx, cy] of examples[template.id]) covered[cy][cx] = 1;
          break;
        }
      }
    }
  }
  return { counts, examples, matches };
}

/** A copy of the grid with each recognised pattern removed at the given probability. */
export function removeAgedAutomata(grid, probability, random = Math.random) {
  if (probability === 0) return grid;
  const { matches } = findAutomata(grid);
  const survivors = grid.map(row => row.slice());
  for (const match of matches) {
    if (random() < probability) {
      for (const [x, y] of match.cells) survivors[y][x] = 0;
    }
  }
  return survivors;
}

/** Only the counts of findAutomata. */
export const findPatterns = grid => findAutomata(grid).counts;
