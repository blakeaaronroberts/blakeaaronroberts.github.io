// The figure reference (M2.1): the `figure` block of a Marp deck, as data. No DOM.
//
//   ```figure
//   source: full-adder        # a circuit file attached to the deck, by name
//   show: kmap S              # circuit | timing | truth | kmap <output> | slide [<region id>]
//   frame: 2                  # optional: a frame of the circuit's levels
//   as: code                  # optional (SL1): the source text (WaveDrom or circuit JSON) instead of the drawing; `as: diagram` is the default
//   ```
//
// parseFigure(body) reads the lines between the fences; writeFigure(ref) writes them back in a fixed order, so
// parse(write(ref)) equals ref. fencedFigure(ref) adds the fences. figureBlocks(markdown) lists the blocks of a deck
// with their line numbers, so a later batch can replace one in place. Comments (`#` to the end of a line) are dropped.

export const VIEWS = ["circuit", "timing", "truth", "kmap", "slide"];
/** The views that take an argument, and whether it is required. */
const ARG = { kmap: "required", slide: "optional" };
const NAME = /^[A-Za-z0-9_.\[\]$-][A-Za-z0-9_. \[\]$-]{0,59}$/;
const ARGUMENT = /^[A-Za-z0-9_.\[\]$-]{1,60}$/;

/** { ref, errors } for the text between the fences. `ref` is null when an error leaves no usable reference. */
export function parseFigure(body) {
  const errors = [], seen = {};
  for (const [i, raw] of String(body).split(/\r?\n/).entries()) {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) continue;
    const m = /^([a-z]+)\s*:\s*(.*)$/.exec(line);
    if (!m) { errors.push(`Line ${i + 1}: expected "key: value".`); continue; }
    if (!["source", "show", "frame", "as"].includes(m[1])) { errors.push(`Line ${i + 1}: unknown key "${m[1]}".`); continue; }
    if (m[1] in seen) { errors.push(`Line ${i + 1}: "${m[1]}" is given twice.`); continue; }
    seen[m[1]] = m[2].trim();
  }
  if (!seen.source) errors.push('Missing "source".'); else if (!NAME.test(seen.source)) errors.push(`Not a source name: "${seen.source}".`);
  const ref = { source: seen.source ?? "", show: { view: "circuit" } };
  if (seen.show !== undefined) {
    const [view, ...rest] = seen.show.split(/\s+/), arg = rest.join(" ");
    if (!VIEWS.includes(view)) errors.push(`Unknown view "${view}".`);
    else if (ARG[view] === "required" && !arg) errors.push(`"${view}" needs an output name.`);
    else if (!ARG[view] && arg) errors.push(`"${view}" takes no argument.`);
    else if (arg && !ARGUMENT.test(arg)) errors.push(`Not a name: "${arg}".`);
    else ref.show = arg ? { view, arg } : { view };
  }
  if (seen.frame !== undefined) {
    if (/^-?\d+$/.test(seen.frame) && +seen.frame >= -1) ref.frame = +seen.frame; else errors.push(`Not a frame number: "${seen.frame}".`);
  }
  if (seen.as !== undefined) {
    if (seen.as === "code") ref.as = "code"; else if (seen.as !== "diagram") errors.push(`Not a form: "${seen.as}" (diagram or code).`);
  }
  return { ref: errors.length ? null : ref, errors };
}

/** The lines of a reference, in the fixed order, with no trailing newline. */
export function writeFigure(ref) {
  const out = [`source: ${ref.source}`, `show: ${ref.show?.view ?? "circuit"}${ref.show?.arg ? ` ${ref.show.arg}` : ""}`];
  if (Number.isInteger(ref.frame)) out.push(`frame: ${ref.frame}`);
  if (ref.as === "code") out.push("as: code");
  return out.join("\n");
}

/** The reference as a fenced block. */
export const fencedFigure = (ref) => "```figure\n" + writeFigure(ref) + "\n```";

/** Every `figure` block in a deck: { start, end (0-based lines of the fences), body, ref, errors }. */
export function figureBlocks(markdown) {
  const lines = String(markdown).split(/\r?\n/), out = [];
  for (let i = 0; i < lines.length; i++) {
    if (!/^```figure\s*$/.test(lines[i])) continue;
    let j = i + 1;
    while (j < lines.length && !/^```\s*$/.test(lines[j])) j++;
    const body = lines.slice(i + 1, j).join("\n");
    out.push({ start: i, end: j, body, ...parseFigure(body) });
    i = j;
  }
  return out;
}
