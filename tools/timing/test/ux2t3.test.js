// UX2T3: the look-panel number fields and the edge-label input carry floating labels; the dead legacy td-more markup is gone.
import { pageShell, dockShell } from "../src/shell.js";
import { floatTimingFields } from "../src/floatfields.js";
import { fakeEnv, element } from "../../shared/test/shell-dom.js";
import { installDom } from "../../requirements/test/dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const LOOK = { '[data-look="fontSize"]': "Other text size (px)", '[data-look="imageScale"]': "Image size (%)", '[data-look="headSize"]': "Title (top) size (px)",
  '[data-look="slant"]': "Lean of an edge (px, 0 to 12)", '[data-look="lineWidth"]': "Line width (px)", '[data-look="edgeLineWidth"]': "Arrow line width (px)",
  '[data-look="arrowHeadSize"]': "Arrowhead size (px)", '[data-size="hscale"]': "Step width (WaveDrom hscale)", '[data-size="w"]': "Width (px)", '[data-size="h"]': "Height (px)" };

for (const [name, html] of [["page", pageShell("b")], ["dock", dockShell("b")]]) {
  Deno.test(`UX2T3: ${name}: look number fields float their existing label`, () => {
    const { doc } = installDom();
    const area = element("div", doc); area.innerHTML = html;
    floatTimingFields(area, doc);
    for (const sel of Object.keys(LOOK)) {
      const input = area.querySelector(sel);
      if (!input) continue;
      const w = input.parent;
      assert(w.tagName === "label" && w.className.includes("ui-float"), `${sel} wrapped`);
      assert(w.getAttribute("for") === input.id && input.id, `${sel} tie`);
      assert(w.querySelector("span").textContent === LOOK[sel] || name === "dock", `${sel} text: ${w.querySelector("span").textContent}`);
      assert(w.parent?.tagName !== "label", `${sel} not nested in a label`);
    }
    assert(area.querySelector('[data-look="lineWidth"]'), "lineWidth present");
  });
}

Deno.test("UX2T3: edge-label input has a data-float label; legacy td-more fields are gone", async () => {
  const app = await Deno.readTextFile(new URL("../src/app.js", import.meta.url));
  assert(/data-edge-f="label"[^>]*data-float="\$\{STR\.label\}"/.test(app) || /data-float="\$\{STR\.label\}"[^>]*data-edge-f="label"/.test(app), "edge label float");
  assert(!/data-prop=/.test(app), "no legacy data-prop markup");
});
