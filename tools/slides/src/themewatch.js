// BUG1 approach, copied from tools/timing/src/themewatch.js (a tool may not import another tool's files). Draw again when the
// site's light or dark look changes: the toggle swaps the body class and the stylesheets one after the other, so the roles are only
// right once the swap has settled. `watchTheme(doc, onChange, { wait })` calls onChange once, `wait` ms after the last change.
// Returns a function that stops it.

export function watchTheme(doc, onChange, { wait = 60 } = {}) {
  let timer = null;
  const fire = () => { clearTimeout(timer); timer = setTimeout(() => { timer = null; onChange(); }, wait); };
  const observers = [];
  const watch = (node, init) => { if (!node) return; const o = new MutationObserver(fire); o.observe(node, init); observers.push(o); };
  watch(doc.head, { subtree: true, attributes: true, attributeFilter: ["rel", "disabled", "href", "media"] });
  watch(doc.body, { attributes: true, attributeFilter: ["class"] });
  watch(doc.documentElement, { attributes: true, attributeFilter: ["class", "data-bs-theme"] });
  return () => { clearTimeout(timer); for (const o of observers) o.disconnect(); };
}
