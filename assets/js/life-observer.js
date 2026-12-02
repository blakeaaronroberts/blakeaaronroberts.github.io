export function recordSighting(previous, generation, count, cells) {
  const sameGeneration = previous?.countGeneration === generation;
  const priorCount = sameGeneration ? previous.generationCount : 0;
  return {
    firstGeneration: previous?.firstGeneration ?? generation,
    lastGeneration: generation,
    column: Math.min(...cells.map(([x]) => x)),
    row: Math.min(...cells.map(([, y]) => y)),
    cells,
    sightings: (previous?.sightings ?? 0) + Math.max(0, count - priorCount),
    peakCount: Math.max(previous?.peakCount ?? 0, count),
    countGeneration: generation,
    generationCount: Math.max(priorCount, count),
  };
}

export function populationHistogram(samples, binCount = 8) {
  if (!samples.length) return [];
  const max = Math.max(...samples.map(([, population]) => population));
  const width = Math.max(1, Math.ceil((max + 1) / binCount));
  const bins = Array.from({ length: Math.floor(max / width) + 1 }, (_, index) => ({
    min: index * width, max: Math.min(max, (index + 1) * width - 1), count: 0,
  }));
  for (const [, population] of samples) bins[Math.floor(population / width)].count++;
  return bins;
}

export function automataTimeline(events, id, lastGeneration, truncated) {
  let count = truncated ? null : 0;
  let start = 0;
  const segments = [];
  for (const event of events) {
    if (event.id !== id && event.id) continue;
    const generation = Math.min(lastGeneration + 1, Math.max(start, event.generation));
    if (generation > start) segments.push({ start, end: generation, count });
    start = generation;
    if (event.id === id) count = event.count;
    else count = event.available ? 0 : null;
  }
  if (start <= lastGeneration) segments.push({ start, end: lastGeneration + 1, count });
  return segments;
}
