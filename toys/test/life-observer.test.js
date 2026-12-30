// The Conway page's pattern log and charts.
import { automataTimeline, populationHistogram, recordSighting } from "../../assets/js/life-observer.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const equal = (actual, expected, message) =>
  assert(JSON.stringify(actual) === JSON.stringify(expected), `${message}: ${JSON.stringify(actual)}`);

Deno.test("sightings count matches by generation, not repeat scans", () => {
  const cells = [[1, 2], [2, 2]];
  let seen = recordSighting(null, 3, 2, cells);
  seen = recordSighting(seen, 3, 1, cells);
  seen = recordSighting(seen, 3, 3, cells);
  seen = recordSighting(seen, 4, 1, cells);
  assert(seen.sightings === 4 && seen.peakCount === 3, "incorrect sightings or peak");
  assert(seen.firstGeneration === 3 && seen.lastGeneration === 4, "incorrect observation range");
  equal(seen.cells, cells, "snapshot changed");
});

Deno.test("population histogram bins measured samples including zero", () => {
  equal(populationHistogram([[0, 0], [1, 1], [2, 1], [3, 4]], 3),
    [{ min: 0, max: 1, count: 3 }, { min: 2, max: 3, count: 0 }, { min: 4, max: 4, count: 1 }],
    "incorrect bins");
  equal(populationHistogram([]), [], "empty history");
});

Deno.test("timeline preserves unavailable and truncated intervals", () => {
  const events = [
    { generation: 1, id: "block", count: 2 },
    { generation: 3, available: false },
    { generation: 5, available: true },
    { generation: 5, id: "block", count: 1 },
    { generation: 7, id: "block", count: 0 },
  ];
  equal(automataTimeline(events, "block", 8, false), [
    { start: 0, end: 1, count: 0 }, { start: 1, end: 3, count: 2 },
    { start: 3, end: 5, count: null }, { start: 5, end: 7, count: 1 },
    { start: 7, end: 9, count: 0 },
  ], "incorrect timeline");
  equal(automataTimeline(events.slice(2), "block", 8, true), [
    { start: 0, end: 5, count: null }, { start: 5, end: 7, count: 1 },
    { start: 7, end: 9, count: 0 },
  ], "truncated history invented earlier counts");
});
