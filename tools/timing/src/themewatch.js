// BUG1: draw again when the site's light or dark look changes. The site's toggle swaps the body class and the stylesheets one after
// the other, so the roles (--fig-*) are only right once the swap has settled; reading them at the first change drew the old look.
// `watchTheme(doc, onChange, { wait, scopes })` calls onChange once, `wait` ms after the last change. Returns a function that stops it.

export function watchTheme(doc, onChange, { wait = 60, scopes = [] } = {}) {
  let timer = null;
  const fire = () => { clearTimeout(timer); timer = setTimeout(() => { timer = null; onChange(); }, wait); };
  const observers = [];
  const watch = (node, init) => { if (!node) return; const o = new MutationObserver(fire); o.observe(node, init); observers.push(o); };
  watch(doc.head, { subtree: true, attributes: true, attributeFilter: ["rel", "disabled", "href", "media"] });
  watch(doc.body, { attributes: true, attributeFilter: ["class"] });
  watch(doc.documentElement, { attributes: true, attributeFilter: ["class", "data-bs-theme"] });
  for (const s of scopes) watch(s, { attributes: true, attributeFilter: ["data-canvas"] });
  return () => { clearTimeout(timer); for (const o of observers) o.disconnect(); };
}
