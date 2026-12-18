// The Adder delay and critical path calculator, as a tool (interface 1 in tools/shared/src/tool.js). Its own page is
// tools/logic/adder-delay/. It reads and writes no format. mount loads the page code on demand.
//
//   const tool = await mount(element, { chrome, embedded, links, storage })

import { emitter, requireFormat } from "../../../shared/src/tool.js";
import { UI } from "./strings.js";

export const meta = {
  id: "adder-delay",
  name: UI.name,
  interface: 1,
  reads: [],
  writes: [],
  options: ["links", "chrome", "embedded", "storage"],
  cannotShow: [],
};

export const formats = {
  read(format) { requireFormat(meta, "load", format); },
  write(format) { requireFormat(meta, "save", format); },
};

export async function mount(element, options = {}) {
  const bus = emitter({ origin: meta.id });
  const { mount: mountApp } = await import("./app.js");
  const app = mountApp(element, options);
  return {
    load: (format, text) => formats.read(format, text),
    save: (format) => formats.write(format),
    on: bus.on,
    off: bus.off,
    command(name) { throw new Error(`the ${meta.name} has no command "${name}"`); },
    commands: () => [],
    panes: () => [...element.querySelectorAll(".fe-pane")],
    destroy() { app.destroy(); },
    /** The page's own API, for the page and tests. */
    app,
  };
}
