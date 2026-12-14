// The Simulator: the circuit's simulation with a terminal-style log, a stimulus grid and transport controls (run, pause,
// step, back, reset, speed, run to time, breakpoints). A module in the tool interface (tools/shared/src/tool.js):
//
//   const tool = await mount(element, { embedded, links, storage, examples, dock })
//
// dock: "host" (SHELL2.13) leaves the Stimulus, Start state and Breakpoints panes to the host: panes() returns them.
//
// It shares one circuit with its host: `load("circuit", text)` hands it the circuit again after each edit; it never
// holds a copy of its own to edit. It reads and writes a scenario, and writes the trace it plays back. The timing
// diagram is a separate module; the simulator draws no waveform. No DOM at import (the pane is built by mount).

import { changes, emitter, requireFormat, shown } from "../../shared/src/tool.js";
import { createPane } from "./pane.js";
import { parse, stringify } from "./scenario.js";

export const meta = {
  id: "simulator", name: "Simulator", interface: 1,
  reads: ["circuit", "scenario"], writes: ["scenario", "trace"],
  options: ["embedded", "links", "storage", "examples", "engine", "dock"], cannotShow: [],
};

import { embedStorage, isDisconnected, isEmbed } from "../../shared/src/embed.js";

/** The saved-work prefix: an embed in an outside page has its own, never the site's. */
export const storageFor = (search) => (isEmbed(search) ? "embed/simulator/" : "simulator/");

export async function mount(element, options = {}) {
  const bus = emitter({ origin: meta.id }), gate = changes(bus, meta.id);
  // Disconnected (an embed): saved work under "embed/", no hand-off to another tool.
  const cut = isDisconnected(options);
  const pane = createPane(element, cut ? { ...options, embed: true, storage: embedStorage(options.storage), sendToTiming: undefined } : options, {
    scenario: (s) => gate.report("scenario", JSON.stringify(s), () => stringify(s)),
    trace: (t) => gate.report("trace", undefined, () => JSON.stringify(t)),
  });
  const tool = {
    meta, pane,
    load(format, text) {
      requireFormat(meta, "load", format);
      if (format === "circuit") {
        let c;
        try { c = JSON.parse(text); } catch (e) { throw new Error(`not a circuit file: ${e.message}`); }
        gate.loading("trace", () => pane.setCircuit(c));
      } else gate.loading("scenario", () => pane.setScenario(parse(text)));
      return shown();
    },
    save(format) {
      requireFormat(meta, "save", format);
      if (format === "scenario") {
        if (!pane.scenario) throw new Error("no scenario: load a circuit first");
        return stringify(pane.scenario);
      }
      if (!pane.trace) throw new Error(pane.error ? `no trace: ${pane.error}` : "no trace: load a circuit first");
      return JSON.stringify(pane.trace, null, 2) + "\n";
    },
    on: bus.on, off: bus.off,
    command: (name, args) => pane.command(name, args),
    commands: () => ["run", "pause", "step", "back", "reset", "goto"],
    panes: () => pane.panes,
    destroy: () => pane.destroy(),
  };
  return tool;
}
