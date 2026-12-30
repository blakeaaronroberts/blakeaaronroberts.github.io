// The Function Lab circuit was not drawn ("the page's MathJax has no SVG output"): the page already holds the HTML build.
import { createSvgMath } from "../../src/logic/svgmath.js";
import { createTypesetter } from "../../src/editor/typeset.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -700 800 700"><g fill="currentColor"><path d="M0 0L1 1Z"/></g></svg>';
const serializer = () => ({ serializeToString: () => SVG });
const htmlBuild = () => ({ typesetPromise: () => Promise.resolve(), startup: { promise: Promise.resolve() } });

/** A page with the HTML build, whose frames load the SVG build when a script is added to them. */
function fakePage() {
  const win = { MathJax: htmlBuild() }, frames = [];
  const doc = {
    createElement: () => ({ style: {}, setAttribute() {} }),
    body: {
      append(f) {
        frames.push(f);
        f.contentWindow = { JSON: { parse: (t) => { f.config = JSON.parse(t); return f.config; } } };
        f.contentDocument = { createElement: () => ({ remove() {} }), head: { append(s) {
          f.contentWindow.MathJax = { ...f.contentWindow.MathJax, startup: { promise: Promise.resolve() }, tex2svg: () => ({ querySelectorAll: () => [{}] }) };
          queueMicrotask(() => s.onload());
        } } };
        queueMicrotask(() => f.onload());
      },
    },
  };
  return { win, doc, frames };
}

Deno.test("the page's HTML build alone refuses a label (the fault)", async () => {
  const { win, doc } = fakePage(), cache = new Map();
  await createTypesetter({ win, doc, serializer }).typesetAll(["A"], cache);
  assert(/no SVG output/.test(cache.get("A").error), cache.get("A").error);
});

Deno.test("labels are typeset in one hidden frame, and the page's MathJax is left alone", async () => {
  const { win, doc, frames } = fakePage(), own = win.MathJax, cache = new Map();
  const math = createSvgMath({ doc, serializer });
  await math.typesetAll([], cache);
  assert(frames.length === 0, "no frame without labels");
  await Promise.all([math.typesetAll(["A"], cache), math.typesetAll(["B"], cache)]);
  assert(cache.get("A").ok && cache.get("B").ok, JSON.stringify([...cache]));
  assert(frames.length === 1, `${frames.length} frames`);
  assert(frames[0].config?.svg?.fontCache === "none", "the settings are made inside the frame");
  assert(win.MathJax === own && !own.tex2svg, "the page's MathJax changed");
});
