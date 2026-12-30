// BUG28b: the shared shell follows the site's light/dark switch, at load and on every toggle.
// Quarto's toggle swaps the alternate stylesheets and flips body.quarto-dark / quarto-light and stores "quarto-color-scheme"
// ("alternate" is dark). The shell reconciles all of them from whichever signal arrives, and sets data-bs-theme and
// data-shell-theme on <html> so shell tokens can key off it.
//   isDark({ doc, win })          true when the page is dark now
//   applyTheme(dark, { doc })     make the stylesheets, body classes and html attributes agree
//   followSiteTheme({ doc, win }) apply now; watch the body class, the storage event; returns stop()
export function isDark({ doc = document, win = window } = {}) {
  const cl = doc.body?.classList;
  if (cl?.contains("quarto-dark")) return true;
  if (cl?.contains("quarto-light")) return false;
  try { const v = win.localStorage?.getItem("quarto-color-scheme"); if (v === "alternate") return true; if (v === "default") return false; } catch { /* blocked storage */ }
  return !!win.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
}

// One setter for both axes. site = the page's light/dark; canvas = the editor canvas (defaults to site).
// data-canvas is the single attribute CSS reads for chrome, fields and ink; data-shell-theme mirrors it.
export function setTheme({ site, canvas = site }, { doc = document } = {}) {
  applyTheme(site, { doc, canvas });
}

/** Put the light or dark look on the document. */
export function applyTheme(dark, { doc = document, canvas = dark } = {}) {
  for (const l of doc.querySelectorAll("link.quarto-color-scheme")) {
    const alt = l.classList?.contains("quarto-color-alternate");
    // BUG32: Quarto layers dark on light and never disables the light sheet. Disabling it here made the flip back to light
    // re-fetch it, so the tokens (--role-*) were stale when the chrome and the canvas read them.
    const rel = !alt || dark ? "stylesheet" : "disabled-stylesheet";
    if (l.rel !== rel) l.rel = rel;
  }
  const cl = doc.body.classList;
  if (cl.contains("quarto-dark") !== dark) cl.toggle("quarto-dark", dark);
  if (cl.contains("quarto-light") === dark) cl.toggle("quarto-light", !dark);
  const root = doc.documentElement;
  root.setAttribute?.("data-bs-theme", dark ? "dark" : "light");
  root.setAttribute?.("data-shell-theme", canvas ? "dark" : "light");
  root.setAttribute?.("data-canvas", canvas ? "dark" : "light");
}

/** Keep the look in step with the site's own light and dark switch. */
export function followSiteTheme({ doc = document, win = window } = {}) {
  if (doc.documentElement.dataset?.embedTheme) return () => {};   // ?theme= pins an embed
  applyTheme(isDark({ doc, win }), { doc });
  const onStorage = (e) => {
    if (e.key !== "quarto-color-scheme" || !["default", "alternate"].includes(e.newValue)) return;
    applyTheme(e.newValue === "alternate", { doc });
  };
  win.addEventListener?.("storage", onStorage);
  // A sheet that finishes loading after the flip changes the tokens: tell the tools to re-read them.
  const onLoad = (e) => { if (e.target?.classList?.contains?.("quarto-color-scheme")) doc.dispatchEvent?.(new win.Event("site-theme-loaded")); };
  doc.addEventListener?.("load", onLoad, true);
  const mo = win.MutationObserver ? new win.MutationObserver(() => {
    const cl = doc.body.classList;
    if (cl.contains("quarto-dark") || cl.contains("quarto-light")) applyTheme(cl.contains("quarto-dark"), { doc });   // idempotent: no loop
  }) : null;
  mo?.observe(doc.body, { attributes: true, attributeFilter: ["class"] });
  return () => { win.removeEventListener?.("storage", onStorage); doc.removeEventListener?.("load", onLoad, true); mo?.disconnect(); };
}
