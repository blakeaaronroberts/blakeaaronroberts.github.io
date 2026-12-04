// Editing a figure from Slides (M2.6). The Workbench is mounted in a drawer through interface 1 only (mount, load, save, on):
// each change replaces the source text in the deck and redraws the blocks that name it. No DOM here; app.js mounts the drawer.

import { parseCircuit } from "../../schematic-editor/src/index.js";
import { refOfKey } from "./deck.js";
import { kindOfJson, namesOf } from "./figures.js";

/**
 * The drawer's own browser-storage keys, so editing here never reads or writes the Workbench page's autosave, saved list, timing
 * source or simulator scenarios (those are under `figure-editor/` and `timing-diagram/`). The deck's own draft is `slides-draft-v1`.
 */
export const EDIT_STORAGE = Object.freeze({ storage: "slides/edit/figure-editor/", timingStorage: "slides/edit/timing-diagram/" });

/** Forget the drawn pictures of the blocks that name `name` (a `circuit` block, or a `figure` block with that source). Returns the keys removed. */
export function invalidate(drawn, name) {
  const names = new Set(namesOf(name)), gone = [];
  for (const key of [...drawn.keys()]) {
    const hit = key.startsWith("C:") ? names.has(key.slice(2)) : key.startsWith("F:") && names.has(refOfKey(key)?.source);
    if (hit) { drawn.delete(key); gone.push(key); }
  }
  return gone;
}

/**
 * Follow a mounted tool that was just given a source. `onSource(kind, text)` is called when the circuit (a change event) or the
 * timing diagram (read by flush(): it emits no event) differs from what it was. `wavedrom` says whether a timing diagram was
 * attached; if not, the tool's own timing pane is never copied into the deck. Reads the baseline from the tool itself, since a
 * tool may write a file out a little differently from the text it was given.
 */
export function connectEdit(tool, { wavedrom = false, onSource }) {
  let lastC = tool.save("circuit"), lastW = wavedrom ? tool.save("wavedrom") : null;
  const take = (text) => { if (text !== lastC) { lastC = text; onSource("circuit", text); } };
  const onChange = (e) => { if (e.format === "circuit") take(e.text); };
  tool.on("change", onChange);
  return {
    flush() {
      take(tool.save("circuit"));
      if (lastW === null) return;
      const w = tool.save("wavedrom");
      if (w !== lastW && kindOfJson(w) === "wavedrom") { lastW = w; onSource("wavedrom", w); }
    },
    stop() { tool.off("change", onChange); },
  };
}

/** What a file given to "Replace source" is: `{ kind: "circuit" | "wavedrom", text }`, or `{ error }`. The text is kept as it came. */
export function replaceSource(text) {
  const kind = kindOfJson(String(text));
  if (kind === null) return { error: "That file is not JSON, so it is neither a circuit nor a timing diagram." };
  if (kind === "circuit") {
    try { parseCircuit(String(text)); } catch (e) { return { error: `That file is not a circuit: ${e.message}` }; }
  }
  return { kind, text: String(text) };
}
