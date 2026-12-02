export function oscillationFlipChance(level) {
  return level / 300;
}

export function agingDeathProbability(level) {
  return level / 10000;
}

export function formatOscillationChance(chance) {
  const rounded = Number(chance.toFixed(4));
  return `${rounded === chance ? '' : '≈'}${rounded}%`;
}

export function nextLifeCell(alive, neighbors, flipProbability = 0, randomValue = 1) {
  const next = neighbors === 3 || (alive && neighbors === 2);
  return randomValue < flipProbability ? !next : next;
}
