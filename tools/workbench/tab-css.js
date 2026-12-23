// PERF2css: the Workbench's stylesheets. CORE_CSS is in the page head (index.qmd `css:`). Each tab's sheets are added as
// <link rel="stylesheet"> on the tab's first activation, watched through its aria-selected change (no edit to the tab code).
// Paths are relative to tools/workbench/index.qmd, as in the front matter. Sheets shared by tabs load once (by URL).

/** In the head: the shell, the editor core and the figure tab (the first tab a visitor sees, so it must not flash). */
export const CORE_CSS = [
  "../shared/shell.css", "../schematic-editor/editor.css", "../shared/editor-shell.css", "../shared/src/editor/float-field.css",
];

/** Each tab key (tabs.js SECTIONS) and the sheets it needs beyond the core. */
export const TAB_CSS = {
  figure: [],
  timing: ["../timing/src/timing.css"],
  sim: ["../simulator/src/simulator.css"],
  function: ["../shared/logic.css", "../logic/truth-table/src/table.css", "../logic/kmap/src/kmap.css"],
  fsm: ["../fsm-editor/src/fsm-editor.css"],
  sv: ["../shared/svinput.css"],
  spice: [],
  waveforms: [],
  requirements: ["../shared/form-card.css", "../requirements/src/requirements.css"],
  interface: ["../shared/form-card.css", "../interface-definition/src/interface-definition.css"],
  blocks: ["../block-diagram/src/block-diagram.css"],
  document: ["../shared/form-card.css", "../doc-generator/src/doc-generator.css"],
  solver: ["../shared/logic.css", "../logic/solver/src/solver.css"],
  numbers: ["../shared/logic.css", "../logic/number-systems/src/numbers.css"],
  slide: ["../slides/slides.css"],
};

const pending = new Map();   // resolved URL -> the promise of its load

/** Add one stylesheet to the page once. Resolves on load; rejects (and may be retried) on error. */
export function loadCss(href, doc = document) {
  const url = new URL(href, doc.baseURI).href;
  if (pending.has(url)) return pending.get(url);
  const p = new Promise((resolve, reject) => {
    const link = doc.createElement("link");
    link.rel = "stylesheet";
    link.href = url;
    link.onload = () => resolve();
    link.onerror = () => { pending.delete(url); link.remove(); reject(new Error(`stylesheet failed: ${url}`)); };
    doc.head.append(link);
  });
  pending.set(url, p);
  return p;
}

/** Load every sheet of one tab. An unknown key loads nothing. */
export function loadTabCss(key, doc = document) {
  return Promise.all((TAB_CSS[key] ?? []).map((href) => loadCss(href, doc)));
}

/**
 * Watch the Workbench's tab bar: the selected tab's sheets load when it is first selected (and at once for the tab selected
 * now). Returns { stop } to disconnect. A failed sheet is reported on the console and the tab stays usable.
 */
export function watchTabCss(root = document, doc = document) {
  const list = root.querySelector(".fe-tabs");
  if (!list) return null;
  const sync = () => {
    const key = list.querySelector('[aria-selected="true"]')?.dataset.tab;
    if (key) loadTabCss(key, doc).catch((e) => console.warn(e.message));
  };
  const observer = new MutationObserver(sync);
  observer.observe(list, { subtree: true, attributeFilter: ["aria-selected"] });
  sync();
  return { stop: () => observer.disconnect() };
}
