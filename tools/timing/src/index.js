// The Timing Diagram, as a tool (R1; interface 1 in tools/shared/src/tool.js since W2). Its own page is
// tools/timing-diagram/; the Figure Editor docks it. Other tools import only this file.
//
//   const tool = await mount(element, { storage, embedded, ...the module's own options })
//
// Formats: load and save "wavedrom" (WaveDrom-format JSON text); load also reads "trace" (trace/0.1; E3.6: a simulator trace). Events: change (with the source as text, read on
// demand; none while a load runs), status, frame. The module's own API (setCircuit, setFrame, exportSvg, ...) stays on
// the returned object for the composite.

import { changes, emitter, requireFormat, shown } from "../../shared/src/tool.js";
import { embedStorage, isDisconnected } from "../../shared/src/embed.js";
import { parseSource } from "./wave.js";
import { nodesOf, unknownNames } from "./nodes.js";
import { fromTrace } from "./trace.js";

/**
 * W3: does this diagram belong to this circuit? True when every named signal is a node of the circuit (or the diagram
 * names none), so a host can tell a diagram of the design it shows from one left over from another design. DOM-free.
 */
export function fitsCircuit(source, circuitText, { mergeConnected = true, allowTexNames = true } = {}) {
  const parsed = parseSource(source);
  if (!parsed.ok) return true;   // nothing readable to keep or replace
  const names = [];
  const walk = (list) => { for (const s of list ?? []) { if (Array.isArray(s)) walk(s.slice(1)); else if (typeof s?.name === "string" && s.name.trim()) names.push(s.name.trim()); } };
  walk(parsed.value.signal);
  if (!names.length) return true;
  const res = nodesOf(circuitText, { mergeConnected, allowTexNames });
  return res.ok ? unknownNames(names, res.nodes).length === 0 : true;
}

export const meta = {
  id: "timing-diagram",
  name: "Timing Diagram",
  interface: 1,
  reads: ["wavedrom", "trace"],
  writes: ["wavedrom"],
  options: ["embedded", "links", "storage", "docked", "onSend", "onStatus", "onChange", "onFrameChange", "betaFeatures", "controlsRoot", "viewTabsRoot", "storageKey", "sendKey", "editorKey", "mergeConnectedNodes", "allowTexSignalNames", "typesetSignalNames", "texSignalName", "signalLabel", "onSignalLabel", "onRenameNode", "onLinkedUndo", "onLinkedRedo"],
  cannotShow: [],
};

export async function mount(element, options = {}) {
  const bus = emitter({ origin: meta.id });
  const events = changes(bus, meta.id);
  const { onChange, onStatus, onFrameChange, embedded, storage, ...rest } = options;
  const { mount: mountRaw } = await import("./app.js");   // loaded on demand: the exports below stay DOM-free
  const linked = !isDisconnected(options);
  const keys = linked ? storage : embedStorage(storage ?? "timing-diagram/");
  delete rest.links;
  let raw = null;
  raw = mountRaw(element, {
    siteLinks: linked,
    docked: embedded ?? rest.docked ?? false,
    ...(keys ? { storageKey: `${keys}source`, sendKey: `${keys}send` } : {}),
    ...rest,
    onChange: (...a) => { onChange?.(...a); events.report("wavedrom", undefined, () => raw.source); },
    onStatus: (m, err) => { onStatus?.(m, err); bus.emit("status", { text: m, error: !!err }); },
    onFrameChange: (i, ...a) => { onFrameChange?.(i, ...a); bus.emit("frame", { index: i }); },
  });
  return Object.assign(raw, {
    load(format, data) {
      requireFormat(meta, "load", format);
      if (format === "trace") {   // E3.6: a simulator trace, one character a step (see trace.js); the look starts from the defaults
        let value;
        try { value = fromTrace(typeof data === "string" ? JSON.parse(data) : data); } catch (e) { throw new Error(e instanceof SyntaxError ? `Could not read the trace: ${e.message}` : e.message); }
        events.loading("wavedrom", () => { raw.source = JSON.stringify(value); });
        return shown();
      }
      const r = parseSource(data);
      if (!r.ok) throw new Error(r.error);
      events.loading("wavedrom", () => { raw.source = String(data); });
      return shown();
    },
    save(format) {
      requireFormat(meta, "save", format);
      return raw.source;
    },
    on: bus.on,
    off: bus.off,
    command(name) {
      const map = { new: raw.clear, export: raw.exportSvg, exportPng: raw.exportPng, fit: raw.fit };
      if (!map[name]) throw new Error(`the Timing Diagram has no command "${name}"`);
      return map[name]();
    },
    commands: () => ["new", "export", "exportPng", "fit"],
    panes: () => [],
    destroy() { element.replaceChildren(); },
  });
}

// What other tools may use from the timing code (DOM-free).
export { drawTiming, parseEdge } from "./draw.js";
export { arrowHeadSizeOf, arrowLabelSizeOf, edgeLineWidthOf, edgeStylesFor, lineWidthOf, signalNameSizeOf, textSizeOf } from "./model.js";
export { labelsOf, timingSvg } from "./figure.js";
export { fromTrace, traceSignals } from "./trace.js";
