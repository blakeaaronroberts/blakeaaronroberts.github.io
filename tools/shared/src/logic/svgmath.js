// SVG labels on a page whose own MathJax writes HTML. The logic tools load the HTML build into window.MathJax (ui.js), and
// a drawing's labels need the SVG build. A page holds one window.MathJax, so the SVG build gets a hidden frame of its own.
// No DOM at import. Browser only.

import { createTypesetter } from "../editor/typeset.js";

/**
 * An empty, hidden, same-origin frame. Resolves once its document is ready to take a script. Rejects if it does not load
 * in `timeoutMs`, or reports an error; the dead frame is removed.
 */
function hiddenFrame(doc, timeoutMs) {
  return new Promise((resolve, reject) => {
    const f = doc.createElement("iframe");
    f.setAttribute("aria-hidden", "true");
    f.setAttribute("tabindex", "-1");
    f.setAttribute("data-svg-math", "");
    f.style.cssText = "position:absolute;width:0;height:0;border:0;visibility:hidden";
    f.srcdoc = "<!doctype html><title>Label typesetting</title>";
    const done = () => { clearTimeout(timer); f.onload = f.onerror = null; };
    const fail = (why) => { done(); f.remove?.(); reject(new Error(`the label typesetting frame ${why}`)); };
    const timer = setTimeout(() => fail("timed out"), timeoutMs);
    f.onload = () => { done(); resolve(f); };
    f.onerror = () => fail("did not load");
    doc.body.append(f);
  });
}

/**
 * The frame's window as the loader sees it. MathJax ignores settings held in another window's objects (it then used shared
 * glyph definitions, which a label refuses), so the settings are rebuilt inside the frame.
 */
const frameWindow = (w) => ({ get MathJax() { return w.MathJax; }, set MathJax(v) { w.MathJax = w.JSON.parse(JSON.stringify(v)); } });

/**
 * A typesetAll(needed, cache) that never reads or changes the page's own MathJax. The frame is made on first use and kept.
 * A frame that fails to load makes the call reject; nothing is kept, so a later call makes a new one.
 */
export function createSvgMath(env = {}) {
  let made = null;
  const typesetter = () => (made ??= hiddenFrame(env.doc ?? document, env.timeoutMs ?? 15000).then((f) =>
    createTypesetter({ win: frameWindow(f.contentWindow), doc: f.contentDocument, ...(env.serializer && { serializer: env.serializer }) }))
    .catch((e) => { made = null; throw e; }));
  return { typesetAll: async (needed, cache) => (needed.length ? (await typesetter()).typesetAll(needed, cache) : false) };
}

const page = createSvgMath();
export const typesetSvg = page.typesetAll;
