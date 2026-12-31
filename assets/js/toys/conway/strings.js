// Conway's Game of Life on-screen strings (STR1). Edit strings.md beside this file, then /updatestrings.
export const S = {
  "controls": {
    "show": "Show controls",
    "minimize": "Minimize controls"
  },
  "button": {
    "pause": "Pause",
    "resume": "Resume",
    "showOnBoard": "Show on board"
  },
  "stability": {
    "chaotic": "Chaotic",
    "stable": "Stable",
    "settling": "Settling"
  },
  "notice": {
    "generation": "{name} · generation {generation}",
    "unavailable": "{name} · last-seen location unavailable after resize",
    "current": "{name} · current match, generation {generation}",
    "lastSeen": "{name} · last seen in generation {generation}",
    "historyUnavailable": "Session history unavailable."
  },
  "observed": {
    "seen": "First matched at generation {first}; last matched at generation {last}, near row {row}, column {column}. {sightings} sightings in this run.",
    "unknown": "Unknown",
    "none": "Not observed in this simulation."
  },
  "kind": {
    "Still life": "Still life",
    "Oscillator": "Oscillator",
    "Spaceship": "Spaceship",
    "Methuselah": "Methuselah",
    "Gun": "Gun"
  },
  "kindHeading": {
    "Still life": "Still lifes",
    "Oscillator": "Oscillators",
    "Spaceship": "Spaceships",
    "Methuselah": "Methuselahs",
    "Gun": "Guns"
  },
  "pattern": {
    "period": "{kind} · Period {period}",
    "starting": "{kind} · Starting form",
    "matches": "Matches in the current generation:",
    "requires": "Automata recognition requires the Moore neighborhood and 0% oscillation.",
    "now": "{count} now",
    "unavailableNow": "Unavailable now",
    "observed": "Observed",
    "notObserved": "Not observed",
    "count": "{seen} · {current} · {sightings} sightings",
    "countLabel": "{seen}; {current}; {sightings} sightings"
  },
  "world": {
    "noPopulation": "Population history is not available for this older run.",
    "noPopulationLabel": "Population history unavailable",
    "populationNote": "Generations 0–{generations}; population 0–{max}. Sampling interval: {stride} generation(s).",
    "populationLabel": "Population over generations 0 to {generations}, from 0 to {max} living cells",
    "noAutomata": "Automata history is not available for this older run.",
    "noneObserved": "No automata have been observed in this run.",
    "lowerBound": "For older runs, ≥ marks a lower bound from retained events and snapshots.",
    "timeline": "Generations 0–{generations}.{truncated}",
    "truncated": " Earlier events were discarded; unknown intervals are blank.",
    "scale": "{name} · scale 0–{max}",
    "chartLabel": "{name} matches over generations 0 to {generations}; scale 0 to {max}. Exact recorded changes follow in the event log.",
    "currentRun": "Current run ({number})",
    "run": "Run {number}",
    "typesObserved": "{count} automata types observed",
    "historyUnavailable": "Automata history unavailable",
    "summary": "Generation {generation} · Living cells {living} · Peak {peak} · {seen}",
    "recognition": "Automata recognition",
    "matched": "Generation {generation}: {name} · {count} matched",
    "resumed": "Generation {generation}: recognition resumed",
    "unavailable": "Generation {generation}: recognition unavailable",
    "showing": "Showing {start}–{end} of {total} changes.{truncated}",
    "logTruncated": " Earlier changes were discarded to limit storage.",
    "noChanges": "No automata changes recorded for this run."
  },
  "patterns": {
    "block": {
      "name": "Block",
      "description": "Four living cells form a square that remains unchanged in an undisturbed grid."
    },
    "beehive": {
      "name": "Beehive",
      "description": "Six living cells form a still life with an empty center."
    },
    "loaf": {
      "name": "Loaf",
      "description": "Seven living cells form an asymmetric still life."
    },
    "boat": {
      "name": "Boat",
      "description": "Five living cells form a small still life."
    },
    "tub": {
      "name": "Tub",
      "description": "Four living cells surround an empty center and remain unchanged in an undisturbed grid."
    },
    "blinker": {
      "name": "Blinker",
      "description": "Three living cells alternate between a horizontal and a vertical line every generation."
    },
    "toad": {
      "name": "Toad",
      "description": "Six living cells alternate between two shapes, returning to the starting shape every two generations."
    },
    "beacon": {
      "name": "Beacon",
      "description": "Two groups of cells alternate between six and eight living cells every two generations."
    },
    "pulsar": {
      "name": "Pulsar",
      "description": "A symmetric oscillator returns to its starting state every three generations."
    },
    "pentadecathlon": {
      "name": "Pentadecathlon",
      "description": "This oscillator returns to its starting state after fifteen generations."
    },
    "glider": {
      "name": "Glider",
      "description": "Five living cells cycle through four phases, moving one cell diagonally every four generations on an undisturbed grid."
    },
    "lwss": {
      "name": "Lightweight spaceship",
      "description": "A spaceship that moves two cells horizontally or vertically every four generations."
    },
    "mwss": {
      "name": "Middleweight spaceship",
      "description": "A spaceship that moves two cells horizontally or vertically every four generations."
    },
    "hwss": {
      "name": "Heavyweight spaceship",
      "description": "A spaceship that moves two cells horizontally or vertically every four generations."
    },
    "r-pentomino": {
      "name": "R-pentomino",
      "description": "This five-cell starting form evolves for 1,103 generations before stabilizing in an unbounded world."
    },
    "diehard": {
      "name": "Diehard",
      "description": "This seven-cell starting form dies out after 130 generations in an unbounded world."
    },
    "acorn": {
      "name": "Acorn",
      "description": "This seven-cell starting form evolves for 5,206 generations before stabilizing in an unbounded world."
    },
    "gosper-gun": {
      "name": "Gosper glider gun",
      "description": "A stationary source emits a glider every 30 generations in an unbounded world."
    },
    "simkin-gun": {
      "name": "Simkin glider gun",
      "description": "A stationary source emits a glider every 120 generations in an unbounded world."
    }
  }
};

/** Puts values into the {name} slots of a template. */
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (slot, name) => (name in values ? String(values[name]) : slot));
