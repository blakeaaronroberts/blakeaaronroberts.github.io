// Conway's rules with oscillation and aging.
import { agingDeathProbability, formatOscillationChance, nextLifeCell, oscillationFlipChance } from "../../assets/js/life-rules.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };

Deno.test("Life applies B3/S23 to each possible Moore neighbor count", () => {
  for (let neighbors = 0; neighbors <= 8; neighbors++) {
    assert(nextLifeCell(true, neighbors) === (neighbors === 2 || neighbors === 3),
      `incorrect live-cell transition with ${neighbors} neighbors`);
    assert(nextLifeCell(false, neighbors) === (neighbors === 3),
      `incorrect dead-cell transition with ${neighbors} neighbors`);
  }
});

Deno.test("aging death probability rises from zero to one percent", () => {
  for (const [level, probability] of [[0, 0], [50, 0.005], [100, 0.01]]) {
    assert(agingDeathProbability(level) === probability, `incorrect aging chance at ${level}%`);
  }
});

Deno.test("oscillation maps the old 5% setting to 75% with finer steps", () => {
  for (const [level, chance] of [[0, 0], [1, 1 / 300], [5, 1 / 60], [75, 0.25], [100, 1 / 3]]) {
    assert(Math.abs(oscillationFlipChance(level) - chance) < 1e-12, `incorrect chance at ${level}%`);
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
  assert(formatOscillationChance(0.25) === '0.25%', "exact chance was rounded");
  assert(formatOscillationChance(oscillationFlipChance(100)) === '≈0.3333%', "repeating chance was not labeled as approximate");
  assert(formatOscillationChance(oscillationFlipChance(1)) === '≈0.0033%', "smallest setting displayed incorrectly");
});

const conwayPage = Deno.readTextFileSync(new URL("../conway.qmd", import.meta.url)).replace(/\r\n/g, "\n");
const pageFunction = (name) => conwayPage.match(new RegExp(`function ${name}\\([\\s\\S]*?\\n}`))[0];

Deno.test("Conway speed setting is met on average at 60 Hz", () => {
  const nextDue = new Function(`${pageFunction("nextDue")}; return nextDue;`)();
  for (const speed of [1, 6, 21, 25, 29, 32]) {
    let last = 0, steps = 0;
    for (let f = 1; f <= 6000; f++) {
      const now = f * 1000 / 60;
      if (now - last >= 1000 / speed) { steps++; last = nextDue(last, now, 1000 / speed); }
    }
    if (Math.abs(steps / 100 - speed) > 0.05) throw new Error(`${speed}: ${steps / 100}`);
  }
});

Deno.test("Conway slider drag keeps one run in the history", () => {
  const drag = new Function(`
    let sliderDragging = false, nextRunNumber = 2, currentRun = { number: 1, startedBy: "Page open", startedAt: "2026-01-01" };
    const historyRecords = [currentRun];
    ${pageFunction("dropSliderRun")}
    for (let i = 0; i < 14; i++) {
      dropSliderRun("Initial density"); sliderDragging = true;
      currentRun = { number: nextRunNumber++, startedBy: "Initial density", startedAt: "2026-01-01" };
      historyRecords.push(currentRun);
    }
    sliderDragging = false; dropSliderRun("Initial density");
    return historyRecords.map((r) => r.number);`);
  if (drag().join() !== "1,2") throw new Error(drag().join());
});
