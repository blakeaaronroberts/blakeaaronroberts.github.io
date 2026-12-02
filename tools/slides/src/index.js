// Slides (draft spike, MARP M0): Markdown to a Marp deck, previewed in an iframe and printed from it. Its page is
// tools/slides/; it is unlisted. Interface 1 (tools/shared/src/tool.js) in outline: it reads and writes no shared format
// yet; a circuit file reaches it through attach(), for `circuit` blocks to name.

import { emitter, requireFormat } from "../../shared/src/tool.js";

export const meta = { id: "slides", name: "Slides", interface: 1, reads: [], writes: [], options: ["initial"], cannotShow: [] };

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
