// Markdown to slides. No DOM: the page gives the Marp class, and the pictures it has drawn so far.
//
// Two things are added to Marp's own Markdown. Maths ($...$ and $$...$$) is left for the page to typeset with the site's
// MathJax (Marp's own maths is off, and its libraries are not in the bundle). A fenced `circuit` block names a circuit
// file: its drawing is shown as a picture. render() is synchronous, so what is not drawn yet is listed in `needs`; the
// page draws it into `drawn` and renders again. Inline HTML and CSS render as in Marp (`html: true`), behind sanitizeHtml().

import { readAlt } from "./imagebox.js";
import { parseFigure, writeFigure } from "../../shared/src/figure-ref.js";
import { formatOf, plan, regionBoxes } from "./layout.js";
import { validateTheme } from "./themes.js";

/** Examples a `circuit` block may name, as files beside the Schematic Editor's page. */
export const EXAMPLES = ["full-adder", "full-adder-levels", "ripple-carry-blocks", "cla-chevron"];

/**
 * Opening a deck must not contact anyone: a picture is shown only if it is inside the deck (a data URL). Marp passes an
 * image address through to `src` and to `background-image:url(...)`, so every network address (http, https, ftp, file, //) is replaced by
 * an empty one, in the markup and the CSS. Returns { text, blocked } (blocked: how many were replaced). The page's policy
 * (`img-src data:`) is the second layer, for anything this does not see.
 */
export function blockRemote(text, { css = false } = {}) {
  let blocked = 0;
  const hit = (to) => () => { blocked++; return to; };
  const out = importsOut(String(text), css, () => blocked++)
    .replace(/\bsrcset\s*=\s*("[^"]*"|'[^']*')/gi, hit('srcset=""'))
    .replace(/\bsrc\s*=\s*(["'])\s*(?:https?:|ftp:|file:|\/\/)[^"']*\1/gi, (_m, q) => { blocked++; return `src=${q}${q}`; })
    .replace(/url\(\s*(?:&quot;|["'])?\s*(?:https?:|ftp:|file:|\/\/)[^)]*\)/gi, hit("url()"));
  return { text: out, blocked };
}

const AT_IMPORT = /@import\b(?:"[^"]*"|'[^']*'|[^;"'])*;?/gi;
const DATA_CSS = /^@import\s*(?:url\(\s*)?(["'])data:text\/css(?:;charset=[\w-]+)?(;base64)?,([\s\S]*?)\1/i;

/**
 * `@import` is removed, since it would load a file. In CSS (`css`), an import of a `data:text/css` address is the deck's
 * own text, so its rules take its place (a theme resets the caption counters this way); what it imports is treated the same.
 */
function importsOut(text, css, count, depth = 0) {
  return text.replace(AT_IMPORT, (at) => {
    const m = css && depth < 3 ? DATA_CSS.exec(at) : null;
    if (m) {
      try {
        const body = m[2] ? atob(m[3]) : decodeURIComponent(m[3].replace(/%(?![0-9a-f]{2})/gi, "%25"));
        return importsOut(body, css, count, depth + 1);
      } catch { /* not decodable: removed like any other */ }
    }
    count();
    return "";
  });
}

const DENIED_TAGS = "script|iframe|frame|frameset|object|embed|applet|form|input|button|textarea|select|option|link|meta|base|noscript|template|portal";
/**
 * Inline HTML as Marp renders it, minus anything active: no script, frame, object, form, link, meta or base element, no
 * on* handler, no javascript:/vbscript:/data:text/html address, no CSS expression(). Style attributes and <style> stay.
 */
export function sanitizeHtml(html) {
  let out = String(html);
  for (let n = 0, prev; prev !== out && n < 5; n++) {
    prev = out;
    out = out
      .replace(new RegExp(String.raw`<(${DENIED_TAGS})\b[^>]*>[\s\S]*?<\/\1\s*>`, "gi"), "")
      .replace(new RegExp(String.raw`<\/?(?:${DENIED_TAGS})\b[^>]*>`, "gi"), "");
  }
  return out
    .replace(/<[a-z][^>]*>/gi, cleanTag)
    .replace(/expression\s*\(/gi, "x(");
}

const ENTITY = { colon: ":", tab: "\t", newline: "\n", lpar: "(", rpar: ")" };
const decodeEntities = (v) => v
  .replace(/&#x([0-9a-f]+);?/gi, (_m, h) => String.fromCodePoint(Math.min(parseInt(h, 16), 0x10ffff)))
  .replace(/&#(\d+);?/g, (_m, d) => String.fromCodePoint(Math.min(+d, 0x10ffff)))
  .replace(/&(colon|tab|newline|lpar|rpar);?/gi, (_m, n) => ENTITY[n.toLowerCase()]);
const URL_ATTR = /^(?:xlink:href|href|src|action|formaction|data|poster|background|ping|srcset)$/i;
const BAD_URL = /^(?:javascript|vbscript|data:text\/html|data:application\/xhtml)/i;

/** One start tag: drop on* handlers, srcdoc, formaction and any address that runs script, however it is spelled. */
function cleanTag(tag) {
  const m = /^<([a-z][^\s/>]*)([\s\S]*?)(\/?)>$/i.exec(tag);
  if (!m) return tag;
  const attrs = m[2].replace(/\s*([^\s"'<>\/=]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+))?/g, (all, name, val) => {
    if (/^on/i.test(name) || /^(?:srcdoc|formaction)$/i.test(name)) return "";
    if (val !== undefined && URL_ATTR.test(name)) {
      const raw = val.replace(/^["']|["']$/g, "");
      if (BAD_URL.test(decodeEntities(raw).replace(/[\u0000-\u0020\u007f-\u009f]+/g, ""))) return ` ${name}=""`;
    }
    return all;
  });
  return `<${m[1]}${attrs}${m[3]}>`;
}

/** Maths output is drawn SVG, so it keeps no link, script or handler, whatever MathJax wrote. */
export function cleanMath(svg) {
  return String(svg)
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<\/?a\b[^>]*>/gi, "")
    .replace(/\s(?:on[\w:-]+|(?:xlink:)?href)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
}

/** Maths macros that make a link, a class, a style or load an extension; maths here is a picture, so they are refused. */
const MATH_DENIED = /\\(?:href|url|class|style|cssId|require|unicode|mathbox|data)(?![A-Za-z])/;

/** The key of a formula in `needs` and `drawn`. */
export const mathKey = (tex, display) => `${display ? "D" : "I"}:${tex}`;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** markdown-it rules for $...$ (the opening $ before a non-space, the closing one after a non-space and not before a digit). */
function inlineMath(state, silent) {
  const { src, pos, posMax } = state;
  if (src[pos] !== "$" || src[pos + 1] === "$" || /\s/.test(src[pos + 1] ?? " ")) return false;
  for (let i = pos + 1; i < posMax; i++) {
    if (src[i] === "\\") { i++; continue; }
    if (src[i] !== "$") continue;
    if (/\s/.test(src[i - 1]) || /\d/.test(src[i + 1] ?? "")) return false;
    if (!silent) state.push("slide_math", "", 0).content = src.slice(pos + 1, i);
    state.pos = i + 1;
    return true;
  }
  return false;
}

/** A block that starts with $$ and ends at the next line ending in $$. Unclosed, it is ordinary text. */
function blockMath(state, start, end, silent) {
  const line = (n) => state.src.slice(state.bMarks[n] + state.tShift[n], state.eMarks[n]).trimEnd();
  if (state.sCount[start] - state.blkIndent >= 4 || !line(start).startsWith("$$")) return false;
  const lines = [line(start).slice(2)];
  let n = start;
  while (!(lines.at(-1).endsWith("$$"))) {
    if (++n >= end) return false;
    lines.push(line(n));
  }
  lines[lines.length - 1] = lines.at(-1).slice(0, -2);
  if (silent) return true;
  const token = state.push("slide_math_block", "", 0);
  token.content = lines.join("\n").trim();
  token.map = [start, n + 1];
  state.line = n + 1;
  return true;
}

/**
 * A renderer: render(markdown, drawn) gives { html, css, needs }. `drawn` maps a key to { html } or { error }; a key is
 * mathKey(tex, display) or "C:<name>". `theme` is the Marp theme CSS (`@theme suite`), the only one offered.
 */
export function createDeck(Marp, theme, builtins = []) {
  const marp = new Marp({ html: true, math: false, script: false, emoji: { shortcode: false, unicode: false } });
  // Marp's own themes (default, gaia, uncover) stay, chosen by the `theme:` directive; ours is the default.
  const ours = marp.themeSet.add(theme);
  marp.themeSet.default = ours;
  for (const css of builtins) marp.themeSet.add(css);

  // Attached pictures: a name used as an image source becomes its data URL, before Marp reads backgrounds and sizes.
  marp.markdown.core.ruler.after("inline", "slide_images", (state) => {
    const images = state.env.slides.images;
    for (const block of state.tokens) {
      if (block.type !== "inline") continue;
      for (const t of block.children ?? []) {
        if (t.type !== "image") continue;
        const hit = images.get(t.attrGet("src"));
        if (hit) t.attrSet("src", hit);
        // SL2d1: `x:` and `y:` in the alt text shift the picture (slide px); Marp reads w: and h: itself.
        const at = readAlt(t.content ?? "");
        if (at.x || at.y) t.attrSet("style", `${t.attrGet("style") ?? ""};transform:translate(${at.x ?? 0}px,${at.y ?? 0}px);position:relative`);
      }
    }
  });

  // M2.4: the `layout` directive (a slide-local one: in the front matter, or <!-- layout: over --> / <!-- _layout: over -->).
  marp.customDirectives.local.layout = (value) => ({ layout: String(value).trim() });
  marp.markdown.core.ruler.push("slide_layout", (state) => {
    const t = state.tokens, out = [], used = state.env?.slides?.layouts;
    if (!used) return;
    for (let i = 0; i < t.length; i++) {
      const open = t[i];
      if (open.type !== "marpit_slide_open") { out.push(open); continue; }
      let close = i + 1;
      while (t[close].type !== "marpit_slide_close") close++;
      const d = open.meta?.marpitDirectives ?? {}, id = d.layout, number = (open.meta?.marpitSlide ?? 0) + 1;
      out.push(open);
      if (!id) { out.push(...t.slice(i + 1, close)); i = close - 1; continue; }
      const format = formatOf(d.size), boxes = regionBoxes(id, format);
      if (!boxes) {
        used.push({ slide: number, layout: id, format, regions: [], problems: [`Unknown layout: ${id}`] });
        out.push(...t.slice(i + 1, close)); i = close - 1; continue;
      }
      open.attrSet("data-layout", id);
      // Group the slide's tokens into blocks, then sort the blocks: headings to the header band, figures and text to regions.
      const units = [];
      for (let k = i + 1, depth = 0; k < close; k++) {
        if (depth === 0) units.push({ tokens: [] });
        const u = units.at(-1);
        u.tokens.push(t[k]);
        depth += t[k].nesting;
      }
      for (const u of units) {
        const first = u.tokens[0];
        u.type = /^h[1-6]$/.test(first.tag) && first.type === "heading_open" ? "heading"
          : first.type === "fence" && ["figure", "circuit"].includes(first.info.trim()) ? "figure"
          : first.type.startsWith("marpit_") || first.type === "front_matter" || (first.type === "html_block" && /^s*<!--/.test(first.content)) ? "mark" : "text";
        if (u.type === "figure") u.view = first.info.trim() === "circuit" ? "circuit" : parseFigure(first.content).ref?.show.view;
      }
      const real = units.filter((u) => u.type !== "mark"), p = plan(boxes, real);
      const make = (type, meta) => Object.assign(new state.Token(type, "", type.endsWith("open") ? 1 : -1), { meta });
      out.push(...units.filter((u) => u.type === "mark").flatMap((u) => u.tokens));
      const heads = real.filter((u) => u.type === "heading");
      if (heads.length) out.push(make("slide_header_open", {}), ...heads.flatMap((u) => u.tokens), make("slide_header_close", {}));
      boxes.forEach((box, n) => {
        const r = p.regions[n], inside = [];
        if (r.text) inside.push(...real.filter((u) => u.type === "text").flatMap((u) => u.tokens));
        if (r.figure !== null) inside.push(...real[r.figure].tokens);
        out.push(make("slide_region_open", box), ...inside, make("slide_region_close", {}));
      });
      used.push({ slide: number, layout: id, format, regions: boxes.map((b, n) => ({ ...b, figure: p.regions[n].figure, text: p.regions[n].text })), problems: p.problems });
      i = close - 1;
    }
    state.tokens = out;
  });
  // BUG8: with `marks`, each block carries the source lines it came from, for the slide canvas. Off for exports.
  marp.markdown.core.ruler.push("slide_marks", (state) => {
    if (!state.env?.slides?.marks) return;
    const KIND = { heading_open: "heading", paragraph_open: "paragraph", list_item_open: "item", blockquote_open: "quote", table_open: "table", fence: "code", slide_math_block: "math" };
    let inside = 0;   // in a list item or a quote a paragraph belongs to that block
    for (const t of state.tokens) {
      if (t.type === "list_item_close" || t.type === "blockquote_close") inside--;
      const nested = inside > 0;
      if (t.type === "list_item_open" || t.type === "blockquote_open") inside++;
      let kind = KIND[t.type];
      if (!kind || !t.map || (t.type === "paragraph_open" && (nested || t.hidden))) continue;
      if (kind === "code" && ["figure", "circuit"].includes(t.info.trim())) kind = "figure";
      t.meta = { ...t.meta, mark: { lines: `${t.map[0]}:${t.map[1]}`, kind } };
      if (kind !== "figure" && kind !== "math") { t.attrSet("data-md", t.meta.mark.lines); t.attrSet("data-md-kind", kind); }
    }
  });
  const mark = (t) => (t.meta?.mark ? ` data-md="${t.meta.mark.lines}" data-md-kind="${t.meta.mark.kind}"` : "");
  const px = (v) => `${v}px`;
  marp.markdown.renderer.rules.slide_region_open = (tokens, i) => {
    const b = tokens[i].meta;
    return `<div class="slide-region" data-region="${esc(b.id)}" data-kind="${b.kind}" data-label="${esc(b.label)}" style="left:${px(b.x)};top:${px(b.y)};width:${px(b.w)};height:${px(b.h)}">\n`;
  };
  marp.markdown.renderer.rules.slide_region_close = () => "</div>\n";
  marp.markdown.renderer.rules.slide_header_open = () => '<div class="slide-header">\n';
  marp.markdown.renderer.rules.slide_header_close = () => "</div>\n";

  const show = (env, key, missing) => {
    env.slides.shown?.add(key);
    const done = env.slides.drawn.get(key);
    if (!done) { env.slides.needs.add(key); return `<code>${esc(missing)}</code>`; }
    return done.error ? `<code class="slide-error">${esc(done.error)}</code>` : key[0] === "I" || key[0] === "D" ? cleanMath(done.html) : done.html;
  };
  const md = marp.markdown;
  md.inline.ruler.after("escape", "slide_math", inlineMath);
  md.block.ruler.before("fence", "slide_math_block", blockMath, { alt: ["paragraph", "blockquote", "list"] });
  const math = (env, tex, display) => MATH_DENIED.test(tex)
    ? `<code class="slide-error">${esc(`Not allowed in slide maths: ${tex.match(MATH_DENIED)[0]}`)}</code>`
    : show(env, mathKey(tex, display), tex);
  md.renderer.rules.slide_math = (t, i, _o, env) => math(env, t[i].content, false);
  md.renderer.rules.slide_math_block = (t, i, _o, env) => `<div class="slide-math"${mark(t[i])}>${math(env, t[i].content, true)}</div>\n`;
  const fence = md.renderer.rules.fence;
  md.renderer.rules.fence = (t, i, o, env, self) => {
    const info = t[i].info.trim();
    if (info === "figure") {
      // M2.3: the block of shared/figure-ref.js. A block that does not parse is shown as its errors; one that does is
      // listed in `figures` and drawn by the page under its key.
      const { ref, errors } = parseFigure(t[i].content);
      if (!ref) return `<div class="slide-figure"${mark(t[i])}><code class="slide-error">${esc(errors.join(" "))}</code></div>\n`;
      const key = figureKey(ref);
      env.slides.figures.push({ key, ref, line: t[i].map?.[0] ?? null });
      return `<div class="slide-figure"${mark(t[i])}>${show(env, key, ref.source)}</div>\n`;
    }
    if (info !== "circuit") return fence(t, i, o, env, self);
    const name = t[i].content.trim();
    return `<div class="slide-circuit"${mark(t[i])}>${show(env, `C:${name}`, name)}</div>\n`;
  };

  return {
    /** Theme names: ours first, then Marp's, then any added. */
    themes: () => { const all = [...marp.themeSet.themes()].map((t) => t.name); return [ours.name, ...all.filter((n) => n !== ours.name)]; },
    /** Add a theme the user brought. { ok, name, errors }; an invalid one changes nothing. */
    addTheme(css) {
      const r = validateTheme(css, [...marp.themeSet.themes()].map((t) => t.name));
      if (r.ok) marp.themeSet.add(css);
      return r;
    },
    render(markdown, drawn = new Map(), images = new Map(), { marks = false } = {}) {
      const needs = new Set(), figures = [], layouts = [], shown = new Set();
      const { html, css } = marp.render(String(markdown), { slides: { drawn, needs, images, figures, layouts, shown, marks } });
      const h = blockRemote(sanitizeHtml(html)), c = blockRemote(css, { css: true });
      return { html: h.text, css: c.text, needs: [...needs], shown: [...shown], figures, layouts, blocked: h.blocked + c.blocked };
    },
  };
}

/** The key a `figure` block is drawn under, and the reference back from a key. */
/** A marked render (the slide canvas's) as the plain one, for exports. */
export const stripMarks = (html) => html.replace(/ data-md="\d+:\d+" data-md-kind="[a-z]+"/g, "");
/** The key of a `figure` block in `needs` and `drawn`. refOfKey reads it back. */
export const figureKey = (ref) => `F:${writeFigure(ref).replace(/\n/g, "|")}`;
export const refOfKey = (key) => parseFigure(key.slice(2).replace(/\|/g, "\n")).ref;

/** Image types that may be attached; each is shown as a picture, so nothing in it can act in the page. */
export const IMAGE_TYPES = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml" };
/** The MIME type for a picture's file name, or null when the type is not accepted. */
export const imageType = (name) => IMAGE_TYPES[String(name).split(".").pop().toLowerCase()] ?? null;

/** Page CSS for the preview and the downloaded file: a list of slides, or one slide fitted to the window. */
export const VIEW_CSS = `@media screen {
  body { margin: 0; background: var(--role-surface); }
  body:not(.single) { padding: 8px; }
  body:not(.single) div.marpit > svg { display: block; width: 100%; height: auto; margin: 0 0 8px; }
  html:has(body.single) { height: 100%; }
  body.single { height: 100%; overflow: hidden; }
  body.single div.marpit { height: 100%; position: relative; }
  body.single div.marpit > svg { visibility: hidden; position: absolute; top: 0; left: 0; display: block; width: 100%; height: 100%; }
  body.single div.marpit > svg.current { visibility: visible; }
  body.single [data-fragment-hidden] { visibility: hidden; }
}`;

/**
 * Slide navigation, installed in a document that holds a Marp deck. It is serialised into the downloaded file, so it
 * refers to nothing outside itself. Keys: arrows, PageUp/PageDown, space, Home, End, F (full screen), L (list or slide).
 * Returns { go, next, prev, refresh, mode, full, count, index }; onchange(index, count) runs when either changes.
 */
export function installNav(doc, onchange = () => {}, reveal = false) {
  const win = doc.defaultView;
  let i = 0, step = 0;
  // Bullets written with "*" (Marp fragments) come one at a time: in the exported file, and in full screen.
  const revealing = () => doc.body.classList.contains("single") && (reveal || !!doc.fullscreenElement);
  const parts = (s) => [...(s?.querySelectorAll?.("[data-marpit-fragment]") ?? [])];
  const slides = () => [...doc.querySelectorAll("div.marpit > svg")];
  const show = () => {
    const all = slides();
    i = Math.max(0, Math.min(i, all.length - 1));
    all.forEach((s, n) => s.classList.toggle("current", n === i));
    all.forEach((s, n) => parts(s).forEach((el) => el.toggleAttribute("data-fragment-hidden", n === i && revealing() && Number(el.getAttribute("data-marpit-fragment")) > step)));
    onchange(i, all.length);
  };
  const single = () => doc.body.classList.contains("single");
  const most = (s) => Math.max(0, ...parts(s).map((el) => Number(el.getAttribute("data-marpit-fragment"))));
  const move = (d) => {
    if (revealing() && (d > 0 ? step < most(slides()[i]) : step > 0)) { step += d; show(); return; }
    const to = i + d;
    if (to < 0 || to >= slides().length) return;
    step = d < 0 ? most(slides()[to]) : 0;
    i = to; show(); if (!single()) slides()[i]?.scrollIntoView({ block: "nearest" });
  };
  const go = (n) => { i = n; step = 0; show(); if (!single()) slides()[i]?.scrollIntoView({ block: "nearest" }); };
  const mode = (on) => { doc.body.classList.toggle("single", on); show(); };
  const full = () => { if (doc.fullscreenElement) doc.exitFullscreen(); else doc.documentElement.requestFullscreen?.(); };
  doc.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key, last = slides().length - 1;
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, PageDown: i + 1, " ": i + 1, Enter: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, PageUp: i - 1, Backspace: i - 1, Home: 0, End: last }[k];
    if (to !== undefined) { mode(true); if (to === i + 1 || to === i - 1) move(to - i); else go(to); e.preventDefault(); }
    else if (k === "f" || k === "F") { mode(true); full(); }
    else if (k === "l" || k === "L") mode(!single());
  });
  doc.addEventListener("click", (e) => { if (single() && !e.target.closest("a")) move(e.shiftKey ? -1 : 1); });
  win.addEventListener("resize", show);
  doc.addEventListener("fullscreenchange", () => { step = 0; show(); });
  show();
  return { go, next: () => move(1), prev: () => move(-1), refresh: show, mode, full, get count() { return slides().length; }, get index() { return i; } };
}

/** The policy of the preview frame: no script, and pictures only from inside the deck. */
export const PREVIEW_CSP = "default-src 'none'; img-src data:; style-src 'unsafe-inline'";

const escHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Pure-JS SHA-256 (sync, no crypto API needed) -> base64, for the CSP script hash. */
export function sha256b64(str) {
  const b = new TextEncoder().encode(str), l = b.length, n = (((l + 9 + 63) >> 6) << 6);
  const m = new Uint8Array(n); m.set(b); m[l] = 0x80;
  const dv = new DataView(m.buffer); dv.setUint32(n - 4, (l * 8) >>> 0); dv.setUint32(n - 8, Math.floor(l / 0x20000000));
  const K = []; for (let i = 2, c = 0; c < 64; i++) { let p = true; for (let j = 2; j * j <= i; j++) if (i % j === 0) { p = false; break; } if (p) { K[c++] = (Math.cbrt(i) % 1 * 4294967296) | 0; } }
  const H = []; for (let i = 2, c = 0; c < 8; i++) { let p = true; for (let j = 2; j * j <= i; j++) if (i % j === 0) { p = false; break; } if (p) { H[c++] = (Math.sqrt(i) % 1 * 4294967296) | 0; } }
  const r = (x, k) => (x >>> k) | (x << (32 - k)), w = new Array(64);
  for (let o = 0; o < n; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) { const a = w[i - 15], c = w[i - 2]; w[i] = (w[i - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + w[i - 7] + (r(c, 17) ^ r(c, 19) ^ (c >>> 10))) | 0; }
    let [a, b2, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b2) ^ (a & c) ^ (b2 & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b2; b2 = a; a = (t1 + t2) | 0;
    }
    [a, b2, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
  }
  const out = new Uint8Array(32), ov = new DataView(out.buffer); H.forEach((v, i) => ov.setUint32(i * 4, v >>> 0));
  let bin = ""; for (const x of out) bin += String.fromCharCode(x);
  return btoa(bin);
}

/** A stand-alone HTML file: one slide at a time, keys to move. Fonts are the theme's local stacks; pictures and maths are inside. */
export function exportHtml({ title = "Slides", html, css, roles = "" }) {
  html = sanitizeHtml(html);   // REV2b-S1: the file is sanitised here too, whatever the caller passed
  css = String(css).replace(/@import\b[^;]*;?/gi, "").replace(/<(?=[/!a-z?])/gi, "\\3c ");   // no "<" can open a tag inside <style>
  // The one script the file needs; only its hash may run. An HTML parser reads CRLF as LF, so hash LF text.
  const nav = `(${installNav.toString().replace(/\r\n?/g, "\n")})(document, undefined, true);`;
  const csp = `default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'sha256-${sha256b64(nav)}'; base-uri 'none'; form-action 'none'`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<title>${escHtml(title)}</title>
<style>:root{${roles}}
${VIEW_CSS}
${css}</style></head>
<body class="single">${html}
<script>${nav}</script>
</body></html>
`;
}
