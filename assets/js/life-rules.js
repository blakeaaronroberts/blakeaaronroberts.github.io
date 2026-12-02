export function oscillationFlipChance(level) {
  return level / 20;
}

export function nextLifeCell(alive, neighbors, flipProbability = 0, randomValue = 1) {
  const next = neighbors === 3 || (alive && neighbors === 2);
  return randomValue < flipProbability ? !next : next;
}
