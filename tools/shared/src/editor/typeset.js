// Typesetting for any editor: TeX text to MathJax 4 (STIX2 font, SVG output) to plain outlined path nodes. No DOM except
// loadMathJax (browser only). Moved from the Schematic Editor's labels.js and mathjax.js (EC1.1); those paths re-export.
// Imports nothing outside tools/shared/.

import { attr, parseXml } from "./xml.js";
import { MATHJAX, LOADER } from "../mathjax.js";

/** A number as short text: 5 decimals at most, no trailing zeros, no "-0". */
function fmt(v) {
  const s = (Math.round(v * 1e5) / 1e5).toFixed(5).replace(/\.?0+$/, "");
  return s === "-0" ? "0" : s;
}

// ---- from the label text to TeX ----------------------------------------------------------

const TEXT_ESCAPES = { "\\": "\\textbackslash{}", "{": "\\{", "}": "\\}", "%": "\\%", "#": "\\#", "&": "\\&", "_": "\\_", "^": "\\^{}", "~": "\\~{}" };
export const escapeText = (s) => s.replace(/[\\{}%#&_^~]/g, (c) => TEXT_ESCAPES[c]);

/**
 * Whether text with no "$" is maths (SE2). It is words, set upright as text, if it holds `% & # ~` (not maths), a
 * dangling or unbalanced brace, `_` or `^` or `\` at its end, or a word: two letters in a row once the TeX commands and
 * the braced groups ({out} in C_{out}) are taken out. Otherwise it is TeX: A_0, \overline{A}, A+B, \alpha, Y.
 */
export function readsAsMaths(t) {
  if (/[%&#~]/.test(t) || /[\\_^]$/.test(t) || /^[\d.,]+$/.test(t)) return false;   // a plain number is set as text, as before (bus widths)
  let depth = 0;
  for (const c of t) { if (c === "{") depth++; else if (c === "}" && --depth < 0) return false; }
  if (depth !== 0) return false;
  let rest = t.replace(/\\[A-Za-z]+/g, " ");
  for (let before = ""; before !== rest;) { before = rest; rest = rest.replace(/\{[^{}]*\}/g, " "); }
  return !/[A-Za-z]{2}/.test(rest);
}

/**
 * The TeX MathJax is given for a label's text. The schema stores TeX maths such as "$A_0$"; text
 * with no "$" is maths too when it reads as maths (readsAsMaths, SE2), else plain words (a title or note), and
 * text mixing both is words with maths inside.
 */
export function texOf(text) {
  const t = String(text).trim();
  if (!t) throw new Error("the label is empty");
  const whole = /^\$([^$]+)\$$/.exec(t);
  if (whole) return whole[1].trim();
  if (!t.includes("$")) return readsAsMaths(t) ? t : `\\text{${escapeText(t)}}`;
  const parts = t.split("$");
  if (parts.length % 2 === 0) throw new Error(`a "$" in "${t}" is not closed`);
  return `\\text{${parts.map((s, i) => (i % 2 ? `$${s}$` : escapeText(s))).join("")}}`;
}

// ---- MathJax output to clean nodes ----------------------------------------------------

const KEEP_TAGS = new Set(["g", "path", "rect"]);

/**
 * A nested <svg> as plain nodes. MathJax 4 draws a stretched piece in one (the bar of \overline): a rectangle path,
 * possibly scaled, clipped to the nested svg's viewBox, which is placed at its x, y, width, height. The clip matters
 * (the bar is drawn longer than the letter and cut to it), so each rectangle is cut here and drawn as a <rect>.
 * Returns {nodes} or {error} for content that is not rectangles.
 */
const RECT_PATH = /^M\s*(-?[\d.]+)[\s,]+(-?[\d.]+)\s*L\s*(-?[\d.]+)[\s,]+(-?[\d.]+)\s*L\s*(-?[\d.]+)[\s,]+(-?[\d.]+)\s*L\s*(-?[\d.]+)[\s,]+(-?[\d.]+)\s*Z$/i;
const SCALE = /^scale\(\s*(-?[\d.]+)(?:[\s,]+(-?[\d.]+))?\s*\)$/;
function nestedSvgRects(n) {
  const num = (k) => Number(attr(n, k) ?? 0);
  const vb = (attr(n, "viewBox") ?? "").trim().split(/[\s,]+/).map(Number);
  const x = num("x"), y = num("y"), w = num("width"), h = num("height");
  if (vb.length !== 4 || ![...vb, x, y, w, h].every(Number.isFinite) || !(vb[2] > 0 && vb[3] > 0 && w > 0 && h > 0)) return { error: "a stretched piece MathJax drew has no usable viewBox" };
  const sx = w / vb[2], sy = h / vb[3];
  if (Math.abs(sx - sy) > 1e-6) return { error: "a stretched piece MathJax drew is not scaled evenly" };
  const nodes = [];
  for (const c of n.children) {
    const m = c.tag === "path" && RECT_PATH.exec((attr(c, "d") ?? "").trim());
    const tf = attr(c, "transform"), sc = tf ? SCALE.exec(tf.trim()) : [null, "1", "1"];
    if (!m || !sc) return { error: `a stretched piece MathJax drew is not a plain bar (<${c.tag}>)` };
    const kx = Number(sc[1]), ky = Number(sc[2] ?? sc[1]);
    const xs = [m[1], m[3], m[5], m[7]].map((v) => Number(v) * kx), ys = [m[2], m[4], m[6], m[8]].map((v) => Number(v) * ky);
    const x0 = Math.max(Math.min(...xs), vb[0]), x1 = Math.min(Math.max(...xs), vb[0] + vb[2]);
    const y0 = Math.max(Math.min(...ys), vb[1]), y1 = Math.min(Math.max(...ys), vb[1] + vb[3]);
    if (x1 <= x0 || y1 <= y0) continue;
    const at = (px, py) => [x + (px - vb[0]) * sx, y + (py - vb[1]) * sy];
    const [ax, ay] = at(x0, y0), [bx, by] = at(x1, y1);
    nodes.push({ tag: "rect", attrs: [["x", fmt(ax)], ["y", fmt(ay)], ["width", fmt(bx - ax)], ["height", fmt(by - ay)]], children: [] });
  }
  return { nodes };
}

// The characters of a <text> fallback, each with its code point: ': "Ω" U+03A9'. Numeric entities are read too.
function glyphNames(n) {
  const text = (m) => m.tag === "#text" ? m.text : (m.children ?? []).map(text).join("");
  const s = text(n).replace(/&#(x[0-9a-f]+|\d+);/gi, (_, c) => String.fromCodePoint(c[0] === "x" || c[0] === "X" ? parseInt(c.slice(1), 16) : Number(c)));
  const chars = [...new Set([...s.trim()])];
  if (!chars.length) return "";
  return `: ${chars.map((c) => `"${c}" U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`).join(", ")}`;
}

const DROP_ATTRS = new Set(["id", "class", "style", "role", "focusable", "aria-hidden"]);

/**
 * Parse MathJax's SVG text. Returns {ok: true, nodes, left, width, height, depth} (sizes in em:
 * `height` above the baseline, `depth` below it, `left` the box's left edge), or {ok: false, error}.
 * The nodes are plain g/path/rect with no data-*, ids, styles or fonts; colours stay "currentColor".
 */
export function parseTypeset(svgText) {
  let root;
  try { root = parseXml(svgText, ["text"]); }   // MathJax falls back to <text> for a glyph it lacks: read it, to refuse it
  catch (e) { return { ok: false, error: e.message }; }
  const vb = (attr(root, "viewBox") ?? "").split(/\s+/).map(Number);
  if (vb.length !== 4 || vb.some((v) => !Number.isFinite(v))) return { ok: false, error: "MathJax gave no viewBox" };
  let problem = null;
  const clean = (n) => {
    if (n.tag === "svg") {
      const r = nestedSvgRects(n);
      if (r.error) { problem ??= r.error; return []; }
      return r.nodes;
    }
    if (!KEEP_TAGS.has(n.tag)) {
      problem ??= n.tag === "text" ? `a glyph is not in the STIX2 font (it would need a font)${glyphNames(n)}` : `unexpected <${n.tag}> in the typeset label`;
      return [];
    }
    // Label colours come from the theme (currentColor). MathJax draws an unknown TeX command in red, and \color
    // sets named colours; either would put a colour of its own in the figure.
    const own = n.attrs.find(([k, v]) => (k === "fill" || k === "stroke") && v !== "currentColor" && v !== "none");
    if (own) problem ??= `the label draws in a colour of its own (${own[1]}), probably an unknown TeX command; label colours come from the theme`;
    const attrs = n.attrs.filter(([k]) => !k.startsWith("data-") && !DROP_ATTRS.has(k));
    return [{ tag: n.tag, attrs, children: n.children.flatMap(clean) }];
  };
  const nodes = root.children.flatMap(clean);
  if (problem) return { ok: false, error: problem };
  const [x, y, w, h] = vb;       // MathJax's viewBox is in 1/1000 em, y down, with the baseline at 0
  return { ok: true, nodes, left: x / 1000, width: w / 1000, height: -y / 1000, depth: (y + h) / 1000 };
}

// ---- loading and typesetting ---------------------------------------------------------

// Loads MathJax 4 (SVG output, STIX2 font) on first use and typesets TeX to SVG text. Browser only.
//
// The bundle is the one the site already pins for its own maths: @mathjax/mathjax-stix2-font 4.1.3, here
// its tex-mml-svg-mathjax-stix2.js build (proposal section 6). fontCache "none" makes every glyph an inline
// path, so a typeset label needs no font and no shared definitions. labels.js turns the text into nodes.
//
// Two MathJax 4 behaviours matter here, both found by checking the glyphs of a real label (A + B lost its
// "+ B"):
//   - Automatic line breaking is on by default. A label has no container width, so MathJax would split
//     "A+B" into two <svg> lines. Inline breaking is switched off, and output in more than one piece is refused.
//   - Glyphs of less common characters (Greek, arrows, operators) live in dynamic font files. They are loaded after
//     start-up, with retries, so the synchronous tex2svg below is complete; if they fail, each typeset run tries again
//     and no label's refusal is kept (SCHLAYOUT3). (The promise form, tex2svgPromise, never settled in headless
//     Chrome, so it is not used.)


// The URL and hash are written once, in tools/shared/src/mathjax.js.
export const MATHJAX_URL = MATHJAX.svg.url;
export const MATHJAX_SRI = MATHJAX.svg.sri;

/** The MathJax configuration the editor needs. test/fixtures/capture-mathjax.html uses the same. */
export const MATHJAX_CONFIG = { loader: LOADER, startup: { typeset: false }, svg: { fontCache: "none", linebreaks: { inline: false } } };

const DEFAULT_TIMING = { tries: 3, delayMs: 400, timeoutMs: 15000, maxAttempts: 3, backoffMs: 2000 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function withTimeout(p, ms, what) {
  let t;
  return Promise.race([Promise.resolve(p).finally(() => clearTimeout(t)), new Promise((_, no) => { t = setTimeout(() => no(new Error(`${what} timed out`)), ms); })]);
}

/** `ours` set over `base`, nested plain objects merged, so a page's own MathJax settings (and functions) stay. */
export function mergeMathJaxConfig(base, ours) {
  const plain = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  const out = plain(base) ? { ...base } : {};
  for (const [k, v] of Object.entries(ours)) out[k] = plain(v) ? mergeMathJaxConfig(out[k], v) : v;
  return out;
}

/**
 * A MathJax loader and typesetter over an environment. The page uses the default one below (the browser's globals, read
 * when used); tests pass a fake `env` ({ win, doc, serializer(), now() }) and `timing`, so no global is touched.
 * `fontsReady` turns true only once the dynamic font files have loaded. A refused label is kept with retry: true, a
 * `tries` count and a time, and is typeset again only after a back-off (backoffMs, doubling) and at most maxAttempts
 * times, so an offline page with one missing glyph does not stall every redraw.
 */
export function createTypesetter(env = {}, timingIn = {}) {
  const timing = { ...DEFAULT_TIMING, ...timingIn };
  const win = () => env.win ?? window, doc = () => env.doc ?? document, now = () => (env.now ?? Date.now)();
  let loading = null, fontsReady = false, fontsLoading = null, fontsFailedAt = -Infinity;

  /** Load the dynamic font files, `timing.tries` times. True once in; false if not (not tried again before the back-off). Never rejects. */
  async function ensureFonts(MathJax) {
    if (fontsReady) return true;
    const font = MathJax?.startup?.output?.font;
    if (typeof font?.loadDynamicFiles !== "function") { fontsReady = true; return true; }
    if (now() - fontsFailedAt < timing.backoffMs) return false;
    fontsLoading ??= (async () => {
      for (let i = 0; i < timing.tries; i++) {
        if (i) await sleep(timing.delayMs * i);
        try { await withTimeout(font.loadDynamicFiles(), timing.timeoutMs, "loading the STIX2 font files"); fontsReady = true; return true; } catch { /* try again */ }
      }
      fontsFailedAt = now();
      return false;
    })().finally(() => { fontsLoading = null; });
    return fontsLoading;
  }

  function loadMathJax() {
    loading ??= new Promise((resolve, reject) => {
      const w = win(), d = doc();
      const fail = (e) => { loading = null; reject(e); };
      const ready = (MathJax) => resolve(MathJax);   // the font files load only when a label needs a glyph from them (typesetAll)
      const have = w.MathJax;
      if (have?.tex2svg) { ready(have); return; }
      if (have?.startup?.promise) {   // a MathJax is already loading on the page: use it, do not load a second one
        have.startup.promise.then(() => (w.MathJax.tex2svg ? ready(w.MathJax) : fail(new Error("the page's MathJax has no SVG output"))), fail);
        return;
      }
      w.MathJax = mergeMathJaxConfig(have, MATHJAX_CONFIG);   // keep any configuration the page set
      const s = d.createElement("script");
      s.src = MATHJAX_URL;
      s.integrity = MATHJAX_SRI;   // hash of the pinned file (test/mathjax.test.js checks scripts/third-party.json holds the same)
      s.crossOrigin = "anonymous";
      s.async = true;
      s.onload = () => w.MathJax.startup.promise.then(() => ready(w.MathJax), fail);
      s.onerror = () => { s.remove(); fail(new Error("could not load MathJax from jsDelivr (offline?)")); };
      d.head.append(s);
    });
    return loading;
  }

  /** Typeset one TeX string to SVG text (or throw MathJax's error). A MathJax "retry" (a font file still loading) is awaited. */
  async function tex2svgText(MathJax, tex) {
    for (let i = 0; ; i++) {
      let node;
      try { node = MathJax.tex2svg(tex, { display: false }); } catch (e) {
        if (!e?.retry || i >= timing.tries) throw e;
        await withTimeout(e.retry, timing.timeoutMs, "loading a font file");
        continue;
      }
      const svgs = node.querySelectorAll(":scope > svg");   // MathJax 4 nests an <svg> for a stretched piece (the bar of overline)
      if (svgs.length !== 1) throw new Error(svgs.length ? "MathJax broke the label over several lines" : "MathJax produced no SVG");
      return (env.serializer ? env.serializer() : new XMLSerializer()).serializeToString(svgs[0]);
    }
  }

  /** True if this cache entry should be typeset (again): new, or a refusal marked retry that is under the cap and past its back-off. */
  const due = (e) => !e || (e.retry === true && (e.tries ?? 0) < timing.maxAttempts && now() - (e.at ?? 0) >= timing.backoffMs * 2 ** Math.max(0, (e.tries ?? 1) - 1));
  const refused = (r, prev) => ({ ...r, retry: ((prev?.tries ?? 0) + 1) < timing.maxAttempts, tries: (prev?.tries ?? 0) + 1, at: now() });

  /**
   * Make sure `cache` (a Map from TeX to parseTypeset's result) holds every string in `needed`.
   * A failure is cached as {ok: false, error, retry, tries, at}: typeset again after a back-off, at most maxAttempts
   * times in all, so a font file that loads late fixes the label without a reload but a hopeless one stops costing time.
   * Returns true if anything was added.
   */
  async function typesetAll(needed, cache) {
    const todo = needed.filter((t) => due(cache.get(t)));
    if (!todo.length) return false;
    let MathJax;
    try { MathJax = await loadMathJax(); } catch (e) {
      for (const t of todo) cache.set(t, refused({ ok: false, error: e.message }, cache.get(t)));
      return true;
    }
    const one = async (t) => { try { return parseTypeset(await tex2svgText(MathJax, t)); } catch (e) { return { ok: false, error: String(e?.message ?? e).split("\n")[0] }; } };
    const missing = (r) => !r.ok && /not in the STIX2 font/.test(r.error);
    let fonts = fontsReady;   // a plain label never waits on the font host: only a missing glyph asks for the font files
    for (const t of todo) {
      let r = await one(t);
      if (missing(r) && !fontsReady) { fonts = await ensureFonts(MathJax); if (fonts) r = await one(t); }
      if (missing(r) && !fonts) r.error = `the STIX2 font files did not load (offline?), so ${r.error.replace(/^.*?font( \(it would need a font\))?:? ?/, "") || "a glyph"} cannot be drawn yet; it tries again later`;
      cache.set(t, r.ok ? r : refused(r, cache.get(t)));
    }
    return true;
  }

  return { loadMathJax, typesetAll };
}

const page = createTypesetter();
export const loadMathJax = page.loadMathJax;
export const typesetAll = page.typesetAll;

// ---- the typeset queue --------------------------------------------------------------------

/**
 * One typeset run at a time; a request made during a run reruns it. `needed()` lists the TeX the document wants now,
 * `cache` is the Map typesetAll fills, `redraw()` is called when something new was typeset. Returns `request()`.
 */
export function createTypesetQueue({ needed, cache, redraw }) {
  let busy = false, again = false;
  return async function request() {
    if (busy) { again = true; return; }
    busy = true;
    try {
      do {
        again = false;
        const want = needed();
        if (want.some((t) => !cache.has(t) || cache.get(t).retry)) { await typesetAll(want, cache); redraw(); }
      } while (again);
    } finally { busy = false; }
  };
}
