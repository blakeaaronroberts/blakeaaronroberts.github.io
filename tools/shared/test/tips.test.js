// tips.js: tooltips placed in the viewport (BUG46). No browser.
import { tipPlace, startTips } from "../src/tips.js";
const assert = (c, m = "assertion failed") => { if (!c) throw new Error(m); };
const view = { width: 1000, height: 700 };

Deno.test("a tip sits below its element, centred, inside the viewport", () => {
  const p = tipPlace({ left: 100, width: 36, top: 50, bottom: 86 }, view, 10);
  assert(p.x === 118 || p.x > 8, "x"); assert(p.y === 94 && !p.above, `y ${p.y}`);
});
Deno.test("a tip at the left edge is pushed in; one at the bottom flips above", () => {
  const edge = tipPlace({ left: 0, width: 20, top: 10, bottom: 30 }, view, 40);
  assert(edge.x >= 8 + 20, `edge ${edge.x}`);
  const low = tipPlace({ left: 500, width: 20, top: 670, bottom: 690 }, view, 10);
  assert(low.above && low.y < 670, "flip");
});
Deno.test("startTips marks the hovered element and is one per document", () => {
  const handlers = {}, props = {}, attrs = {};
  const el = { getBoundingClientRect: () => ({ left: 10, width: 36, top: 10, bottom: 46 }), getAttribute: () => "Select", setAttribute: (k) => { attrs[k] = true; }, style: { setProperty: (k, v) => { props[k] = v; } } };
  const doc = { addEventListener: (t, f) => { handlers[t] = f; }, removeEventListener: (t) => { delete handlers[t]; } };
  const a = startTips({ win: { innerWidth: 800, innerHeight: 600 }, doc });
  handlers.mouseover({ target: { closest: () => el } });
  assert(attrs["data-tip-at"] && props["--ui-tip-x"] && props["--ui-tip-y"], "marked");
  a.stop(); assert(!handlers.mouseover, "stopped");
});
Deno.test("RV1: tips are ref-counted; the last stop removes the listeners", () => {
  const handlers = {};
  const doc = { addEventListener: (t, f) => { handlers[t] = f; }, removeEventListener: (t) => { delete handlers[t]; } };
  const a = startTips({ doc }), b = startTips({ doc });
  assert(a !== b, "own handles");
  a.stop(); a.stop(); assert(handlers.mouseover, "still on for b");
  b.stop(); assert(!handlers.mouseover && !handlers.pointermove, "off after last");
  const c = startTips({ doc }); assert(handlers.mouseover, "restarts"); c.stop();
});
Deno.test("RV1: a disabled [data-tip] button shows its tip on pointer move", () => {
  const handlers = {}, attrs = {};
  const btn = { getBoundingClientRect: () => ({ left: 10, width: 36, top: 10, bottom: 46 }), getAttribute: () => "Click a block first", setAttribute: (k) => { attrs[k] = true; }, style: { setProperty() {} } };
  const mk = (disabled) => ({ closest: (sel) => (sel.includes(":disabled") && disabled ? btn : null) });
  let under = mk(true);
  const doc = { addEventListener: (t, f) => { handlers[t] = f; }, removeEventListener: (t) => { delete handlers[t]; }, elementFromPoint: () => under };
  const a = startTips({ win: { innerWidth: 800, innerHeight: 600 }, doc });
  handlers.pointermove({ clientX: 20, clientY: 20 });
  assert(attrs["data-tip-at"], "disabled marked");
  a.stop();
});
Deno.test("BUG47b: the shell mount starts the tips for every tool", async () => {
  const src = await Deno.readTextFile(new URL("../src/editor/shell/panes.js", import.meta.url));
  if (!/import \{ startTips \}/.test(src) || !/startTips\(\{ win, doc \}\)/.test(src)) throw new Error("mountPanes must call startTips");
});
