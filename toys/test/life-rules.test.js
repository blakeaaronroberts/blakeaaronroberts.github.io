import { nextLifeCell, oscillationFlipChance } from "../../assets/js/life-rules.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };

Deno.test("Life applies B3/S23 to each possible Moore neighbor count", () => {
  for (let neighbors = 0; neighbors <= 8; neighbors++) {
    assert(nextLifeCell(true, neighbors) === (neighbors === 2 || neighbors === 3),
      `incorrect live-cell transition with ${neighbors} neighbors`);
    assert(nextLifeCell(false, neighbors) === (neighbors === 3),
      `incorrect dead-cell transition with ${neighbors} neighbors`);
  }
});

Deno.test("oscillation scales from zero to a five-percent flip chance", () => {
  for (const [level, chance] of [[0, 0], [5, 0.25], [50, 2.5], [100, 5]]) {
    assert(oscillationFlipChance(level) === chance, `incorrect chance at ${level}%`);
    const probability = oscillationFlipChance(level) / 100;
    for (const alive of [false, true]) {
      const standard = nextLifeCell(alive, 2);
      assert(nextLifeCell(alive, 2, probability, probability) === standard,
        `flipped at the threshold for ${level}%`);
      if (probability > 0) {
        assert(nextLifeCell(alive, 2, probability, probability - 0.000001) === !standard,
          `failed to flip below the threshold for ${level}%`);
      } else {
        assert(nextLifeCell(alive, 2, probability, 0) === standard, "zero chance flipped");
      }
    }
  }
});
