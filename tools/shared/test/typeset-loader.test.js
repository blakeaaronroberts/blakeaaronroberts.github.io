// SCHLAYOUT3: the MathJax loader. A failed or late Greek-font download must not refuse Omega or mu labels until a
// reload: the dynamic font load is retried, no failure is cached for good, and a page's own MathJax config is kept.
// The browser is stubbed (window, document, XMLSerializer); the fake MathJax draws a glyph as a path only once its
// font file has loaded, and as MathJax's <text> fallback before that, as the real one does.
import { loadMathJax, mergeMathJaxConfig, resetMathJaxLoader, typesetAll } from "../src/editor/typeset.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const GREEK = { "\\Omega": "Ω", "\\mu": "μ", "\\pi": "π", "\\theta": "θ", "\\Delta": "Δ", "\\alpha": "α", "\\Sigma": "Σ", "\\phi": "φ" };
const drawn = (ok, ch) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -700 800 700"><g fill="currentColor">${ok ? '<path d="M0 0L1 1Z"/>' : `<text>${ch}</text>`}</g></svg>`;

/** A stubbed browser. `fontFails` is how many loadDynamicFiles calls reject before one succeeds. */
function browser({ fontFails = 0, page = undefined, retryOnce = false } = {}) {
  const state = { fontCalls: 0, fontsIn: false, scripts: 0, config: null, retried: false };
  globalThis.XMLSerializer = class { serializeToString(n) { return n.svg; } };
  globalThis.window = { MathJax: page };
  globalThis.document = {
    createElement: () => ({ remove() {} }),
    head: {
      append(s) {
        state.scripts++;
        state.config = window.MathJax;
        window.MathJax = {
          ...window.MathJax,
          startup: { promise: Promise.resolve(), output: { font: { loadDynamicFiles: () => (++state.fontCalls <= fontFails ? Promise.reject(new Error("404")) : (state.fontsIn = true, Promise.resolve())) } } },
          tex2svg(tex) {
            if (retryOnce && !state.retried) { state.retried = true; throw Object.assign(new Error("MathJax retry"), { retry: Promise.resolve() }); }
            const ch = GREEK[tex] ?? tex;
            return { querySelectorAll: () => [{ svg: drawn(state.fontsIn || !GREEK[tex], ch) }] };
          },
        };
        queueMicrotask(() => s.onload());
      },
    },
  };
  resetMathJaxLoader({ delayMs: 1, timeoutMs: 500, tries: 2 });
  return state;
}

Deno.test("a font load that fails every try refuses Greek labels for now, caches no failure, and the next run draws them", async () => {
  const st = browser({ fontFails: 4 });   // every try of the first run fails (load and typeset each try twice)
  const cache = new Map();
  const tex = Object.keys(GREEK);
  await typesetAll(tex, cache);
  for (const t of tex) {
    const r = cache.get(t);
    assert(!r.ok && r.retry === true, `${t}: a refusal is kept for retry, not for good (${JSON.stringify(r)})`);
    assert(/did not load/.test(r.error) && r.error.includes(GREEK[t]), `${t}: the error says the font did not load and names the glyph: ${r.error}`);
  }
  await typesetAll(tex, cache);   // the next edit or export: the font file now loads
  for (const t of tex) assert(cache.get(t).ok, `${t} draws once its font file loads, with no reload`);
  assert(st.scripts === 1, "MathJax itself is loaded once");
});

Deno.test("one failed font try is retried inside the first load: Omega draws the first time", async () => {
  const st = browser({ fontFails: 1 });
  const cache = new Map();
  await typesetAll(["\\Omega", "\\mu"], cache);
  assert(cache.get("\\Omega").ok && cache.get("\\mu").ok, JSON.stringify([...cache]));
  assert(st.fontCalls === 2, `two tries, got ${st.fontCalls}`);
});

Deno.test("a MathJax retry (a font file still loading) is awaited, not cached as an error", async () => {
  browser({ retryOnce: true });
  const cache = new Map();
  await typesetAll(["\\Omega"], cache);
  assert(cache.get("\\Omega").ok, JSON.stringify(cache.get("\\Omega")));
});

Deno.test("an unknown command is refused but retried on the next run too (no failure is kept for good)", async () => {
  browser();
  const cache = new Map([["\\Omega", { ok: false, error: "old refusal" }]]);
  await typesetAll(["\\Omega"], cache);
  assert(cache.get("\\Omega").ok === false, "an old entry with no retry flag stays (it is someone else's cache)");
  cache.set("\\Omega", { ok: false, error: "old", retry: true });
  await typesetAll(["\\Omega"], cache);
  assert(cache.get("\\Omega").ok, "a retry entry is typeset again");
});

Deno.test("the page's own MathJax config is kept; the editor's settings are added over it", async () => {
  const macro = () => {};
  const st = browser({ page: { tex: { macros: { R: "\\mathbb{R}" } }, svg: { scale: 2 }, startup: { ready: macro } } });
  await loadMathJax();
  assert(st.config.tex.macros.R === "\\mathbb{R}", "page macros kept");
  assert(st.config.svg.scale === 2 && st.config.svg.fontCache === "none" && st.config.svg.linebreaks.inline === false, JSON.stringify(st.config.svg));
  assert(st.config.startup.ready === macro && st.config.startup.typeset === false, "page startup hook kept, typeset off");
  assert(st.config.loader, "the editor's loader config is set");
});

Deno.test("mergeMathJaxConfig does not change either input", () => {
  const base = { svg: { scale: 2 } }, ours = { svg: { fontCache: "none" } };
  const out = mergeMathJaxConfig(base, ours);
  assert(out.svg.scale === 2 && out.svg.fontCache === "none");
  assert(!("fontCache" in base.svg) && !("scale" in ours.svg));
  assert(mergeMathJaxConfig(undefined, ours).svg.fontCache === "none");
});
