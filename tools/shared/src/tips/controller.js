// Controller: one listener set per document, ref-counted. Each call returns its own idempotent handle.
import { tipEvents } from "./events.js";
const started = new WeakMap();   // doc -> { n, off }
/** Start tooltips on a document. Call stop() on the result once per start. */
export function startTips({ win = globalThis, doc = globalThis.document } = {}) {
  let st = started.get(doc);
  if (!st) {
    const evs = tipEvents({ win, doc });
    evs.forEach(([t, f]) => doc.addEventListener(t, f, true));
    st = { n: 0, off() { evs.forEach(([t, f]) => doc.removeEventListener(t, f, true)); started.delete(doc); } };
    started.set(doc, st);
  }
  st.n++;
  let done = false;
  return { stop() { if (done) return; done = true; if (--st.n === 0) st.off(); } };
}
