// EX1D: the formats Copy and Export offer for each generated Slides output. No DOM. Every format is a supplier, resolved at click time.
// The drawing is read through `svgOf()` so a button always matches what is on screen now. A missing drawing is an error, never an empty file.

const need = (svgOf, what) => { const s = svgOf(); if (!s) throw new Error(`${what} has not been drawn.`); return s; };

/** MathJax sizes in ex; the rasteriser reads px (1ex taken as 8px, close to MathJax's own 16px em). */
export const exToPx = (svg) => svg.replace(/(\s(?:width|height)=")([\d.]+)ex"/g, (_m, a, n) => `${a}${Math.round(+n * 8 * 100) / 100}"`);

/** A diagram is a picture: its LaTeX and Markdown are references to the PNG, named as the download is. */
function pictureFormats(stem, alt, svgOf, rasterOf) {
  return {
    latex: () => `\\includegraphics{${stem}}`,
    markdown: () => `![${alt}](${stem}.png)`,
    svg: () => need(svgOf, alt),
    png: () => rasterOf(need(svgOf, alt)),
  };
}

export const figureFormats = (ref, stem, svgOf, rasterOf) =>
  pictureFormats(stem, [ref.source, ref.show.view, ref.show.arg].filter(Boolean).join(" "), svgOf, rasterOf);

export const circuitFormats = (name, svgOf, rasterOf) =>
  pictureFormats(`${name.replace(/[^A-Za-z0-9_.-]+/g, "_")}-circuit`, `circuit ${name}`, svgOf, rasterOf);

/** A formula's own source, in the delimiters of each format; SVG as MathJax drew it. */
export function mathFormats(tex, display, svgOf, rasterOf) {
  return {
    latex: () => (display ? `\\[${tex}\\]` : `\\(${tex}\\)`),
    markdown: () => (display ? `$$${tex}$$` : `$${tex}$`),
    svg: () => need(svgOf, "The formula"),
    png: () => rasterOf(exToPx(need(svgOf, "The formula"))),
  };
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const linesOf = (code) => String(code).replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n").map((l) => l.replace(/\t/g, "  "));

/** Code as a picture: one monospace line per text line, sized from the longest line (0.6 em a character). No colour set: text is black. */
export function codeSvg(code, { size = 14, lead = 1.4, pad = 8 } = {}) {
  const lines = linesOf(code);
  const w = Math.ceil(2 * pad + Math.max(1, ...lines.map((l) => l.length)) * size * 0.6), h = Math.ceil(2 * pad + lines.length * size * lead);
  const rows = lines.map((l, i) => `<tspan x="${pad}" y="${Math.round((pad + size + i * size * lead) * 100) / 100}">${esc(l)}</tspan>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><text font-family="ui-monospace, Consolas, monospace" font-size="${size}" xml:space="preserve">${rows}</text></svg>`;
}

/** A figure shown as code (`as: code`): the code itself in a verbatim block and a fenced block; its picture is the code set in type. */
export function codeFormats(stem, lang, codeOf, rasterOf) {
  const code = () => { const c = codeOf(); if (c == null) throw new Error(`${stem} has not been drawn.`); return String(c).replace(/\r\n?/g, "\n").replace(/\n$/, ""); };
  return {
    latex: () => {
      const c = code();
      if (c.includes("\end{verbatim}")) throw new Error("This code contains \end{verbatim}, so it cannot be copied as a verbatim block.");
      return `\begin{verbatim}\n${c}\n\end{verbatim}`;
    },
    markdown: () => {
      const c = code(), fence = "`".repeat(Math.max(3, ...(c.match(/`+/g) ?? []).map((r) => r.length + 1)));
      return `${fence}${lang ?? ""}\n${c}\n${fence}`;
    },
    svg: () => codeSvg(code()),
    png: () => rasterOf(codeSvg(code())),
  };
}

/** One slide: its own Markdown, its picture referenced in LaTeX (as diagrams are), and the slide as drawn. `n` counts from 1; `stem` may be a function (the project name now). */
export function slideFormats(n, stem, mdOf, svgOf, rasterOf) {
  const name = () => `${typeof stem === "function" ? stem() : stem}-slide-${n}`;
  return {
    latex: () => `\includegraphics{${name()}}`,
    markdown: () => { const md = mdOf(); if (md == null) throw new Error(`Slide ${n} is not in the deck.`); return md.trim(); },
    svg: () => need(svgOf, `Slide ${n}`),
    png: () => rasterOf(need(svgOf, `Slide ${n}`)),
  };
}

/**
 * A drawn Marp slide (its `<svg data-marpit-svg>`, serialised as XML) as a file that stands alone: the slide inside a
 * `div.marpit`, so the deck's own selectors still match, with the deck's CSS and the theme roles. No remote stylesheet.
 */
export function slideSvg(slide, css, roles = "") {
  const box = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(slide);
  const [w, h] = box ? [box[1], box[2]] : ["1280", "720"];
  const style = `:root{${roles}}\n${String(css).replace(/@import\b[^;]*;?/gi, "")}`.replace(/]]>/g, "]]]]><![CDATA[>");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><foreignObject width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" class="marpit"><style><![CDATA[${style}]]></style>${slide}</div></foreignObject></svg>`;
}
