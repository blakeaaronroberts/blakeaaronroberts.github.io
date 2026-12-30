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

/** Copy and export entries for a `figure` block. */
export const figureFormats = (ref, stem, svgOf, rasterOf) =>
  pictureFormats(stem, [ref.source, ref.show.view, ref.show.arg].filter(Boolean).join(" "), svgOf, rasterOf);

/** Copy and export entries for a `circuit` block. */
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
