import { installDom } from "../../../requirements/test/dom.js";
import { mount } from "../src/index.js";
// BUG49: laws are drawn as TeX; hosted, the copy controls fill the Results pane.
import { lawDisplay } from "../src/markdown.js";
const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
Deno.test("a written law is TeX pieces; a sentence stays text", () => {
  eq(lawDisplay("(XY)' = X' + Y'"), [{ tex: String.raw`\overline{XY} = \overline{X} + \overline{Y}` }]);
  eq(lawDisplay("Absorb the repeated term"), [{ text: "Absorb the repeated term" }]);
});

Deno.test({ name: "BUG49: the Results pane holds the copy buttons", sanitizeOps: false, sanitizeResources: false }, async () => {
  const { root, win } = installDom();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: () => null, setItem() {} } });
  globalThis.window = Object.assign(win, { MathJax: { typesetPromise: () => Promise.resolve(), typesetClear() {}, startup: { promise: Promise.resolve() } } });
  const tool = await mount(root, { schemaUrl: new URL("../../../shared/src/logic/model/schema/function.schema.json", import.meta.url).href, chrome: true, params: new URLSearchParams("expr=AB%2BA'C&goal=sop") });
  tool.app.draw();
  const pane = root.querySelector(".lg-results");
  if (!pane || pane.querySelectorAll("button").length < 2) throw new Error("Results pane is empty");
  tool.destroy();
});
