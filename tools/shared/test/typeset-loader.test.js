// SCHLAYOUT3: the MathJax loader. A failed or late Greek-font download must not refuse Omega or mu labels until a
// reload: the dynamic font load is retried, no failure is cached for good, and a page's own MathJax config is kept.
// The browser is a fake environment passed to createTypesetter (no global is set); the fake MathJax draws a glyph as a path only once its
// font file has loaded, and as MathJax's <text> fallback before that, as the real one does.
import { createTypesetter, mergeMathJaxConfig } from "../src/editor/typeset.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const GREEK = { "\\Omega": "Ω", "\\mu": "μ", "\\pi": "π", "\\theta": "θ", "\\Delta": "Δ", "\\alpha": "α", "\\Sigma": "Σ", "\\phi": "φ" };
const drawn = (ok, ch) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -700 800 700"><g fill="currentColor">${ok ? '<path d="M0 0L1 1Z"/>' : `<text>${ch}</text>`}</g></svg>`;

/** A fake environment and a typesetter over it. `fontFails` is how many loadDynamicFiles calls reject before one succeeds. */
function browser({ fontFails = 0, page = undefined, retryOnce = false, timing = {} } = {}) {
  const state = { fontCalls: 0, fontsIn: false, scripts: 0, config: null, retried: false, clock: 1e6 };
  const win = { MathJax: page };
  const doc = {
    createElement: () => ({ remove() {} }),
    head: {
      append(s) {
        state.scripts++;
        state.config = win.MathJax;
        win.MathJax = {
          ...win.MathJax,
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
  const env = { win, doc, serializer: () => ({ serializeToString: (n) => n.svg }), now: () => state.clock };
  Object.assign(state, createTypesetter(env, { delayMs: 1, timeoutMs: 500, tries: 2, backoffMs: 1000, maxAttempts: 3, ...timing }));
  return state;
}

Deno.test("a font load that fails every try refuses Greek labels for now, caches no failure, and the next run draws them", async () => {
  const st = browser({ fontFails: 2 });
  const { typesetAll } = st;   // every try of the first run fails (two tries)
  const cache = new Map();
  const tex = Object.keys(GREEK);
  await typesetAll(tex, cache);
  for (const t of tex) {
    const r = cache.get(t);
    assert(!r.ok && r.retry === true, `${t}: a refusal is kept for retry, not for good (${JSON.stringify(r)})`);
    assert(/did not load/.test(r.error) && r.error.includes(GREEK[t]), `${t}: the error says the font did not load and names the glyph: ${r.error}`);
  }
  st.clock += 5000;   // past the back-off
  await typesetAll(tex, cache);   // the next edit or export: the font file now loads
  for (const t of tex) assert(cache.get(t).ok, `${t} draws once its font file loads, with no reload`);
  assert(st.scripts === 1, "MathJax itself is loaded once");
});

Deno.test("one failed font try is retried inside the first load: Omega draws the first time", async () => {
  const st = browser({ fontFails: 1 });
  const { typesetAll } = st;
  const cache = new Map();
  await typesetAll(["\\Omega", "\\mu"], cache);
  assert(cache.get("\\Omega").ok && cache.get("\\mu").ok, JSON.stringify([...cache]));
  assert(st.fontCalls === 2, `two tries, got ${st.fontCalls}`);
});

Deno.test("a MathJax retry (a font file still loading) is awaited, not cached as an error", async () => {
  const { typesetAll } = browser({ retryOnce: true });
  const cache = new Map();
  await typesetAll(["\\Omega"], cache);
  assert(cache.get("\\Omega").ok, JSON.stringify(cache.get("\\Omega")));
});

Deno.test("a refusal marked retry is typeset again; one without the flag is someone else's and stays", async () => {
  const { typesetAll, clock } = browser();
  const cache = new Map([["\\Omega", { ok: false, error: "old refusal" }]]);
  await typesetAll(["\\Omega"], cache);
  assert(cache.get("\\Omega").ok === false, "an old entry with no retry flag stays");
  cache.set("\\Omega", { ok: false, error: "old", retry: true, tries: 1, at: clock - 5000 });
  await typesetAll(["\\Omega"], cache);
  assert(cache.get("\\Omega").ok, "a retry entry past its back-off is typeset again");
});

Deno.test("retries are capped and backed off: a hopeless label stops costing time", async () => {
  const st = browser({ fontFails: 1e9 });
  const cache = new Map();
  await st.typesetAll(["\\Omega"], cache);
  const calls = st.fontCalls;
  assert(cache.get("\\Omega").retry === true && cache.get("\\Omega").tries === 1, JSON.stringify(cache.get("\\Omega")));
  await st.typesetAll(["\\Omega"], cache);   // inside the back-off: nothing is done
  assert(st.fontCalls === calls && cache.get("\\Omega").tries === 1, "no font call and no new attempt inside the back-off");
  for (let i = 0; i < 6; i++) { st.clock += 10000; await st.typesetAll(["\\Omega"], cache); }
  const r = cache.get("\\Omega");
  assert(r.tries === 3 && r.retry === false, `capped at maxAttempts: ${JSON.stringify(r)}`);
  const after = st.fontCalls;
  st.clock += 1e6; await st.typesetAll(["\\Omega"], cache);
  assert(st.fontCalls === after, "a capped label no longer triggers a font load");
});

Deno.test("the page's own MathJax config is kept; the editor's settings are added over it", async () => {
  const macro = () => {};
  const st = browser({ page: { tex: { macros: { R: "\\mathbb{R}" } }, svg: { scale: 2 }, startup: { ready: macro } } });
  await st.loadMathJax();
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
