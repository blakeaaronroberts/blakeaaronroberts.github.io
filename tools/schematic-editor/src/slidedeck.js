// M2.7: the Workbench's slide as a Slides deck (Markdown). DOM-free: the page gives the slide, the frames and what can be drawn.
//
// One Marp slide per Workbench slide (or one per frame): a `_layout` comment with the layout's id, then one `figure` block per
// figure region in region order (shared/figure-ref.js). Slides places a figure in the first free region of its kind, so the
// order of the blocks puts each in the region it came from. Text regions hold no text in the Workbench, so nothing is written
// for them. The deck is `deck/deck.md` plus `deck/sources/<name>.json` (the circuit) and `<name>.wavedrom.json` (the timing
// diagram), the layout of a project ZIP (PX1.5, roles `deck` and `source`).
//
// A custom layout (dragged regions; Slides has only the 73 layouts) is one `show: slide` figure per slide, drawn by Slides from
// the slide saved in the circuit (figure-editor `slidePart`); it gets no `_layout` comment.
//
// Not carried, and said so in `notes`: dividers moved off the layout's defaults, K-maps beyond one per region, a timing region with no diagram.

import { writeFigure } from "../../shared/src/figure-ref.js";
import { LAYOUTS, splitsOf } from "../../shared/src/slide-layout.js";

export const DECK_FILE = "deck/deck.md";
const NAME_OK = /[A-Za-z0-9_.\[\]$ -]/;

/** The name the circuit is attached under in the deck: its id with anything a figure block cannot hold replaced, at most 60 characters. */
export function deckSourceName(id) {
  const s = [...String(id ?? "")].map((c) => (NAME_OK.test(c) ? c : "-")).join("").replace(/^[ ]+|[ ]+$/g, "").slice(0, 60).replace(/[ ]+$/, "");
  return /^[A-Za-z0-9_.\[\]$-]/.test(s) ? s : "circuit";
}

/**
 * The deck.
 * @param {object} o
 * @param {string} o.source        the attached circuit's name (`deckSourceName`)
 * @param {object} o.slide         the slide (shared/slide-layout.js `cleanSlide`)
 * @param {number} o.frames        how many frames the circuit has
 * @param {number} o.selected      the frame shown now (-1 or 0 and up); used for the single slide
 * @param {boolean} o.perFrame     one slide for each frame
 * @param {boolean} o.timing       a timing diagram is attached
 * @param {boolean} o.truth        the design has a truth table
 * @param {string[]} o.kmaps       the outputs that have a K-map
 * @returns {{ markdown: string, slides: { layout: string | null, refs: object[] }[], notes: string[] }}
 */
export function slideDeck({ source, slide, frames = 0, selected = -1, perFrame = false, timing = false, truth = false, kmaps = [] }) {
  const notes = [];
  const known = Object.hasOwn(LAYOUTS, slide.layout);
  if (known && Object.keys(slide.splits ?? {}).length) {
    const d = splitsOf({ ...slide, splits: {} });
    if (Object.entries(splitsOf(slide)).some(([k, v]) => v !== d[k])) notes.push("the moved dividers: Slides uses the layout's own");
  }
  const wanted = slide.kmapOutputs ? kmaps.filter((o) => slide.kmapOutputs.includes(o)) : kmaps;
  if (Array.isArray(slide.tableOutputs) && truth) notes.push("the truth table's choice of outputs");
  const count = perFrame && frames > 0 ? frames : 1;
  if (perFrame && !frames) notes.push("frames: the circuit has none, so one slide");
  const dropped = new Set();
  const slides = [];
  for (let i = 0; i < count; i++) {
    const at = perFrame && frames > 0 ? i : frames > 0 && selected >= 0 && selected < frames ? selected : null;
    const frameOf = (own) => (Number.isInteger(own) && own < frames ? own : at ?? undefined);
    const refs = [];
    let k = 0;
    for (const r of known ? slide.regions : []) {
      const withFrame = (ref, f) => (Number.isInteger(f) ? { ...ref, frame: f } : ref);
      if (r.kind === "schematic") refs.push(withFrame({ source, show: { view: "circuit" } }, frameOf(r.frame)));
      else if (r.kind === "timing") { if (timing) refs.push(withFrame({ source, show: { view: "timing" } }, at ?? undefined)); else dropped.add("the timing diagram (none is attached)"); }
      else if (r.kind === "truth") { if (truth) refs.push(withFrame({ source, show: { view: "truth" } }, at ?? undefined)); else dropped.add("the truth table (this design has none)"); }
      else if (r.kind === "kmap") {
        const out = wanted[k++];
        if (out === undefined) dropped.add("a K-map region (this design has none to show)");
        else refs.push(withFrame({ source, show: { view: "kmap", arg: out } }, at ?? undefined));
      }
    }
    if (!known) refs.push(Number.isInteger(at) ? { source, show: { view: "slide" }, frame: at } : { source, show: { view: "slide" } });
    slides.push({ layout: known ? slide.layout : null, refs });
  }
  const extra = known ? wanted.length - slide.regions.filter((r) => r.kind === "kmap").length : 0;
  if (extra > 0 && slide.regions.some((r) => r.kind === "kmap")) notes.push(`${extra} K-map${extra === 1 ? "" : "s"}: Slides draws one K-map in each region`);
  notes.push(...dropped);
  const front = ["---", "marp: true", ...(slide.format === "4:3" ? ["size: 4:3"] : []), "---"].join("\n");
  const body = slides.map((s) => [s.layout ? `<!-- _layout: ${s.layout} -->` : "", ...s.refs.map((ref) => "```figure\n" + writeFigure(ref) + "\n```")].filter(Boolean).join("\n\n"));
  return { markdown: `${front}\n\n${body.join("\n\n---\n\n")}\n`, slides, notes };
}

/** The deck's files for the project writer: `{ name, data, role }`, in a fixed order. `circuit` and `wavedrom` are the texts (wavedrom may be absent). */
export function deckEntries({ markdown, source, circuit, wavedrom = null }) {
  return [
    { name: DECK_FILE, data: markdown, role: "deck" },
    { name: `deck/sources/${source}.json`, data: circuit, role: "source" },
    ...(wavedrom ? [{ name: `deck/sources/${source}.wavedrom.json`, data: wavedrom, role: "source" }] : []),
  ];
}
