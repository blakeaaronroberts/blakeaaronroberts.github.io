// The Workbench's State machine section (WB1.4): the Circuit Analyzer's state machine views (state table, state diagram,
// equations, the fsm file) for the circuit in the schematic, through the analyzer's tool interface in its machineOnly mode.
// The circuit is the schematic's: nothing is typed here, so the analyzer's own editor is not drawn.
//
//   const section = await mount(element, { circuit }); section.refresh()
//
// A circuit that stores no state is refused with the analyzer's reason (cannot show: not-a-state-machine).

import * as analyzer from "../../logic/analyze/src/index.js";

export async function mount(element, host) {
  const tool = await analyzer.mount(element, { machineOnly: true, mode: host.mode, features: ["analyze.export"], examples: new URL("../../shared/src/logic/model/examples/", import.meta.url).href });
  let loaded = null;
  /** Show the schematic's circuit, when it has changed since the last time. */
  function refresh() {
    const text = host.circuit();
    if (text === loaded) return;
    loaded = text;
    try { tool.load("circuit", text); } catch { /* an empty or unreadable circuit: the analyzer shows its own line */ }
  }
  /** The mode changed: draw the same circuit again with the new mode's text. */
  const reload = () => { loaded = null; refresh(); };
  return { refresh, reload, load: (text) => { loaded = text; return tool.load("circuit", text); }, fsm: () => tool.app.fsm(), tool, destroy() { tool.destroy(); } };
}
