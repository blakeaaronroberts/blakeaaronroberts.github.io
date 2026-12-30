// Conway's rules with the page's two extra settings, oscillation and aging. Pure; the random number is passed in.
/** The oscillation slider's level (0 to 100) as a percentage: the chance that a cell's result is flipped. */
export function oscillationFlipChance(level) {
  return level / 300;
}

/** The aging slider's level (0 to 100) as a probability per generation that a recognised pattern is removed (removeAgedAutomata). */
export function agingDeathProbability(level) {
  return level / 10000;
}

/** A percentage for the page, to four decimals, with "≈" when rounding changed it. */
export function formatOscillationChance(chance) {
  const rounded = Number(chance.toFixed(4));
  return `${rounded === chance ? '' : '≈'}${rounded}%`;
}

/** One cell's next state: born on 3 neighbours, survives on 2 or 3; flipped when `randomValue` is under `flipProbability`. */
export function nextLifeCell(alive, neighbors, flipProbability = 0, randomValue = 1) {
  const next = neighbors === 3 || (alive && neighbors === 2);
  return randomValue < flipProbability ? !next : next;
}
