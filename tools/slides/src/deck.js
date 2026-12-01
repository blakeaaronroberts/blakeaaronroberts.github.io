// Markdown to slides. No DOM: the page gives the Marp class, and the pictures it has drawn so far.
//
// Two things are added to Marp's own Markdown. Maths ($...$ and $$...$$) is left for the page to typeset with the site's
// MathJax (Marp's own maths is off, and its libraries are not in the bundle). A fenced `circuit` block names a circuit
// file: its drawing is shown as a picture. render() is synchronous, so what is not drawn yet is listed in `needs`; the
// page draws it into `drawn` and renders again. Raw HTML stays at Marp's default allow-list: no `html` option is set.

/** Examples a `circuit` block may name, as files beside the Schematic Editor's page. */
export const EXAMPLES = ["full-adder", "full-adder-levels", "ripple-carry-blocks", "cla-chevron"];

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
export function createDeck(Marp, theme) {
  const marp = new Marp({ math: false, script: false, emoji: { shortcode: false, unicode: false } });
  marp.themeSet.clear();                       // Marp's own themes set their own colours and fonts
  marp.themeSet.default = marp.themeSet.add(theme);

  const show = (env, key, missing) => {
    const done = env.slides.drawn.get(key);
    if (!done) { env.slides.needs.add(key); return `<code>${esc(missing)}</code>`; }
    return done.error ? `<code class="slide-error">${esc(done.error)}</code>` : done.html;
  };
  const md = marp.markdown;
  md.inline.ruler.after("escape", "slide_math", inlineMath);
  md.block.ruler.before("fence", "slide_math_block", blockMath, { alt: ["paragraph", "blockquote", "list"] });
  md.renderer.rules.slide_math = (t, i, _o, env) => show(env, mathKey(t[i].content, false), t[i].content);
  md.renderer.rules.slide_math_block = (t, i, _o, env) => `<div class="slide-math">${show(env, mathKey(t[i].content, true), t[i].content)}</div>\n`;
  const fence = md.renderer.rules.fence;
  md.renderer.rules.fence = (t, i, o, env, self) => {
    if (t[i].info.trim() !== "circuit") return fence(t, i, o, env, self);
    const name = t[i].content.trim();
    return `<div class="slide-circuit">${show(env, `C:${name}`, name)}</div>\n`;
  };

  return {
    render(markdown, drawn = new Map()) {
      const needs = new Set();
      const { html, css } = marp.render(String(markdown), { slides: { drawn, needs } });
      return { html, css, needs: [...needs] };
    },
  };
}
