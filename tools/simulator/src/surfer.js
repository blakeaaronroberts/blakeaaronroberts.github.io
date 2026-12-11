// WAVE1 spike: mount the Surfer waveform viewer (self-hosted WASM build) in an iframe and hand it a trace as VCD.
// OFF by default: nothing is created unless the feature flag is on AND a local base path is given. No third-party
// URL is ever accepted. The postMessage command names are UNVERIFIED (Surfer's API is unstable): they live in
// COMMANDS only, to be checked against the pinned release (docs/batches/WAVE1.md).
import { traceToVcd } from "./vcd.js";

export const FLAG_KEY = "simulator/surfer";
/** The one place the message shapes are written. Adjust here when the pinned Surfer release is known. */
export const COMMANDS = {
  loadUrl: (url) => ({ command: "LoadUrl", url }),
};

/** On when options.surfer is true, or localStorage "simulator/surfer" is "1". Never on by default. */
export function surferEnabled(options = {}, storage = globalThis.localStorage) {
  if (options.surfer === true) return true;
  try { return storage?.getItem(FLAG_KEY) === "1"; } catch { return false; }
}

/** A path on this site only: relative or root-relative, no scheme, no "//", no "..". */
export function isLocalPath(p) {
  return typeof p === "string" && p.length > 0 && !/^[a-z][a-z0-9+.-]*:/i.test(p) && !p.startsWith("//") && !p.split("/").includes("..");
}

/** Mount in `element`. Returns { show(trace), destroy() }, or null when the flag is off or the path is not local. */
export function mountSurfer(element, { base, enabled, document: doc = globalThis.document } = {}) {
  if (!enabled || !isLocalPath(base)) return null;
  const frame = doc.createElement("iframe");
  frame.className = "sim-surfer"; frame.title = "Waveform viewer"; frame.src = base.replace(/\/?$/, "/") + "index.html";
  frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
  element.append(frame);
  let url = null;
  return {
    frame,
    show(trace) {
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(new Blob([traceToVcd(trace)], { type: "text/plain" }));
      frame.contentWindow?.postMessage(COMMANDS.loadUrl(url), location.origin);
    },
    destroy() { if (url) URL.revokeObjectURL(url); frame.remove(); },
  };
}
