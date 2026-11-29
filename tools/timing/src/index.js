// The Timing Diagram, as a tool (R1; interface 1 in tools/shared/src/tool.js since W2). Its own page is
// tools/timing-diagram/; the Figure Editor docks it. Other tools import only this file.
//
//   const tool = await mount(element, { storage, embedded, ...the module's own options })
//
// Formats: load and save "wavedrom" (WaveDrom-format JSON text). Events: change (with the source as text, read on
// demand; none while a load runs), status, frame. The module's own API (setCircuit, setFrame, exportSvg, ...) stays on
// the returned object for the composite.

import { changes, emitter, requireFormat, shown } from "../../shared/src/tool.js";
import { parseSource } from "./wave.js";

export const meta = {
  id: "timing-diagram",
  name: "Timing Diagram",
  interface: 1,
  reads: ["wavedrom"],
  writes: ["wavedrom"],
  options: ["embedded", "storage", "docked", "onSend", "onStatus", "onChange", "onFrameChange", "betaFeatures", "controlsRoot", "storageKey", "sendKey", "editorKey", "mergeConnectedNodes", "allowTexSignalNames", "typesetSignalNames", "texSignalName"],
  cannotShow: [],
};

export async function mount(element, options = {}) {
  const bus = emitter({ origin: meta.id });
  const events = changes(bus, meta.id);
  const { onChange, onStatus, onFrameChange, embedded, storage, ...rest } = options;
  const { mount: mountRaw } = await import("./app.js");   // loaded on demand: the exports below stay DOM-free
  let raw = null;
  raw = mountRaw(element, {
    docked: embedded ?? rest.docked ?? false,
    ...(storage ? { storageKey: `${storage}source`, sendKey: `${storage}send` } : {}),
    ...rest,
    onChange: (...a) => { onChange?.(...a); events.report("wavedrom", undefined, () => raw.source); },
    onStatus: (m, err) => { onStatus?.(m, err); bus.emit("status", { text: m, error: !!err }); },
    onFrameChange: (i, ...a) => { onFrameChange?.(i, ...a); bus.emit("frame", { index: i }); },
  });
  return Object.assign(raw, {
    load(format, data) {
      requireFormat(meta, "load", format);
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
