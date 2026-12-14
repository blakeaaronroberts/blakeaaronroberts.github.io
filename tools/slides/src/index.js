// Slides (draft spike, MARP M0): Markdown to a Marp deck, previewed in an iframe and printed from it. Its page is
// tools/slides/; it is unlisted. Interface 1 (tools/shared/src/tool.js) in outline: it reads and writes no shared format
// yet; a circuit file reaches it through attach(), for `circuit` blocks to name.

import { emitter, requireFormat } from "../../shared/src/tool.js";

export const meta = { id: "slides", name: "Slides", interface: 1, reads: [], writes: [], options: ["initial", "storage", "embedded", "links"], cannotShow: [] };

import { isEmbed } from "../../shared/src/embed.js";
import { EDIT_STORAGE } from "./edit.js";

/** The saved-work keys: an embed in an outside page has its own, never the site's. */
export const storageFor = (search) => (isEmbed(search)
  ? { draft: "embed/slides/draft-v1", edit: { storage: "embed/slides/edit/figure-editor/", timingStorage: "embed/slides/edit/timing-diagram/" } }
  : { draft: "slides-draft-v1", edit: EDIT_STORAGE });

export async function mount(element, options = {}) {
  const bus = emitter({ origin: meta.id });
  const { mount: mountApp } = await import("./app.js");   // loaded on demand: the exports here stay DOM-free
  const app = await mountApp(element, options);
  return {
    load: (format) => requireFormat(meta, "load", format),
    save: (format) => requireFormat(meta, "save", format),
    on: bus.on,
    off: bus.off,
    command: (name) => { if (name !== "print") throw new Error(`unknown command "${name}"`); app.print(); },
    commands: () => ["print"],
    panes: () => [],
    destroy: () => app.destroy(),
    app,
  };
}
