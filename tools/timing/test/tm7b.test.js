// TM7b: the arrow guide starts at the edge the arrow attaches to; labels are clear; Source looks like the site's code.
import { drawTiming } from "../src/draw.js";
import { arrowGuide } from "../src/hit.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const g = () => drawTiming({ signal: [{ name: "A", wave: "0101" }, { name: "B", wave: "0101" }] }).geometry;

Deno.test("guide: starts at the step's left edge, not its middle; ends on the edge of a step under the pointer", () => {
  const G = g(), l0 = G.lanes[0], l1 = G.lanes[1];
  const a = arrowGuide(G, { lane: 0, step: 1 }, { x: l1.xs[2] + 10, y: l1.ym });
  assert(a.x1 === l0.xs[1] && a.y1 === l0.ym, `start at the edge: ${JSON.stringify(a)}`);
  assert(a.x2 === l1.xs[2] && a.y2 === l1.ym, `end snaps once, to the edge: ${JSON.stringify(a)}`);
  const free = arrowGuide(G, { lane: 0, step: 1 }, { x: 1, y: 1 });
  assert(free.x2 === 1 && free.y2 === 1, "over nothing: follows the pointer");
  const same = arrowGuide(G, { lane: 0, step: 1 }, { x: l0.xs[1] + 5, y: l0.ym });
  assert(same.x2 === l0.xs[1] + 5, "over its own step: free");
});

Deno.test("labels: a label draws no background patch, with or without paper", () => {
  const v = { signal: [{ name: "A", wave: "01", node: "a." }, { name: "B", wave: "01", node: ".b" }], edge: ["a->b go"] };
  for (const paper of [null, "#ffffff"]) assert(!/<rect[^>]*fill="#ffffff"/.test(drawTiming(v, { paper }).svg), "no patch");
});

Deno.test("source viewer: the editor uses the site's code surface", async () => {
  const css = await Deno.readTextFile(new URL("../src/timing.css", import.meta.url));
  assert(/\.td-code-editor \{[^}]*background: var\(--role-surface\)/.test(css), "editor on the code surface");
});
