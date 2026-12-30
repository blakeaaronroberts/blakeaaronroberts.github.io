// Markdown highlighting for the Slides source box (BUG19). No DOM. highlight(text) returns HTML in which every character of
// the text appears once, in the same order, so a transparent textarea laid over it lines up. Spans carry classes only
// (md-head, md-mark, md-code, md-fence, md-rule, md-comment); colours are the site roles in slides.css.

const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const span = (cls, t) => `<span class="md-${cls}">${esc(t)}</span>`;

/** Inline marks: `code`, **bold**, *italic*, $maths$. */
function inline(line) {
  let out = "", rest = line;
  const re = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\$[^$\n]+\$)/;
  for (let m = re.exec(rest); m; m = re.exec(rest)) {
    out += esc(rest.slice(0, m.index));
    out += span(m[0][0] === "`" ? "code" : m[0][0] === "$" ? "math" : "mark", m[0]);
    rest = rest.slice(m.index + m[0].length);
  }
  return out + esc(rest);
}

/** Markdown as escaped HTML with colour spans, for the layer behind the source box. */
export function highlight(text) {
  let fence = false, front = false;
  return String(text).split("\n").map((line, i) => {
    if (i === 0 && line === "---") { front = true; return span("rule", line); }
    if (front) { if (line === "---") front = false; return line === "---" ? span("rule", line) : span("meta", line); }
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; return span("fence", line); }
    if (fence) return span("code", line);
    if (/^\s*---+\s*$/.test(line)) return span("rule", line);
    if (/^\s*<!--.*-->\s*$/.test(line)) return span("comment", line);
    const h = /^(#{1,6}\s)(.*)$/.exec(line);
    if (h) return span("head", h[1]) + span("head", h[2]);
    const b = /^(\s*(?:[-*+]|\d+\.)\s)(.*)$/.exec(line);
    if (b) return span("mark", b[1]) + inline(b[2]);
    return inline(line);
  }).join("\n");
}
