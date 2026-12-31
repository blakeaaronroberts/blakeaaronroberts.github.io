// History on-screen strings (STR1). Edit strings.md beside this file, then /updatestrings.
export const S = {
  unavailable: "Session history unavailable.",
  extinct: "Extinct",
  ended: "Ended: {by}",
  away: "Away",
  run: "Run {number}",
  runs: "Runs",
  extinctions: "Extinctions",
  started: "Started",
  startedBy: "Started by",
  elapsed: "Elapsed",
  generations: "Generations",
  startingCells: "Starting cells",
  peakCells: "Peak cells",
  finalCells: "Final cells",
  stability: "Stability",
  grid: "Grid",
  density: "Density",
  speed: "Speed",
  speedUnit: " gen/sec",
  neighborhood: "Neighborhood",
  aging: "Aging",
  oscillation: "Oscillation",
};

/** Puts values into the {name} slots of a template. */
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (slot, name) => (name in values ? String(values[name]) : slot));
