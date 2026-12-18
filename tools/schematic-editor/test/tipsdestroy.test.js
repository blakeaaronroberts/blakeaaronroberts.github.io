// TIPS2b: the editor keeps its startTips() handle and stops it on destroy, so no tips listener is left on the document.
import { assert } from "./helpers.js";
import { lifetime } from "../../shared/src/editor/lifetime.js";
import { startTips } from "../../shared/src/tips.js";

const fakeDoc = () => {
  const listeners = new Map();
  return {
    listeners,
    addEventListener(t, f) { if (!listeners.has(t)) listeners.set(t, new Set()); listeners.get(t).add(f); },
    removeEventListener(t, f) { listeners.get(t)?.delete(f); },
    count() { let n = 0; for (const s of listeners.values()) n += s.size; return n; },
  };
};

Deno.test("tips: destroy through lifetime leaves no tips listener", () => {
  const doc = fakeDoc(), win = { innerWidth: 800, innerHeight: 600, addEventListener() {}, removeEventListener() {} };
  const life = lifetime();
  const tips = startTips({ win, doc }); life.add(() => tips.stop());
  assert(doc.count() > 0, "tips listeners added");
  life.dispose();
  assert(doc.count() === 0, "no tips listener after destroy");
});

Deno.test("tips: the editor does not start tips (the site loads tips.js, TIPS2)", async () => {
  const src = await Deno.readTextFile(new URL("../src/app.js", import.meta.url));
  assert(!/startTips\(/.test(src), "no startTips call in the editor");
});

Deno.test("tips: the site include starts tips", async () => {
  const inc = await Deno.readTextFile(new URL("../../../_includes/beta-reporter.html", import.meta.url));
  assert(/startTips\(\)/.test(inc), "include calls startTips");
});
