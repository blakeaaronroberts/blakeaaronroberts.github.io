// The messages toys send each other through Playbench (toys/README.md, "Toy embedding"). Pure; no DOM.
export const TOY_PROTOCOL = "toybench-v1";

/** Live cells counted in `bandCount` equal vertical bands, left to right. `grid` is rows of 0 or 1. */
export function lifeBands(grid, columns, bandCount = 8) {
  const bands = Array(bandCount).fill(0);
  for (const row of grid) {
    for (let x = 0; x < columns; x++) {
      if (row[x]) bands[Math.min(bandCount - 1, Math.floor(x * bandCount / columns))]++;
    }
  }
  return bands;
}

/** The MIDI note of eight band counts: the fullest band picks a step of C major from C3 (48), the leftmost on a tie. Null for an empty world or bad input. */
export function lifeNote(bands) {
  if (!Array.isArray(bands) || bands.length !== 8 ||
      bands.some(n => !Number.isSafeInteger(n) || n < 0)) return null;
  const peak = Math.max(...bands);
  if (!peak) return null;
  return 48 + [0, 2, 4, 5, 7, 9, 11, 12][bands.indexOf(peak)];
}
