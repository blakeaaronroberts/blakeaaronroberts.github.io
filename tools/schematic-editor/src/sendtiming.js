// WAVE1B: the Simulator's "Send to Timing": load the run's trace into the Timing Diagram and show its tab.
// mountTiming() resolves to the Timing tool (mounted once) or null; show(view) selects a tab; say(message, error) is the status line.
// Resolves true on success, false on every error path (the message is already shown), so callers can report truthfully.
import { fill, SENDTIMING } from "./strings.js";
export async function sendToTiming(text, { mountTiming, show, say }) {
  if (typeof text !== "string" || !text.trim()) { say(SENDTIMING.noTraceToSendRun, true); return false; }
  try {
    const timing = await mountTiming();
    if (!timing) { say(SENDTIMING.timingDiagramUnavailable, true); return false; }
    timing.load("trace", text);
  } catch (e) { say(fill(SENDTIMING.couldNotSendToTiming, { message: e.message }), true); return false; }
  show("timing");
  return true;
}

/**
 * BUG28b: the Simulator pushes its trace on every recompute. Repeated pushes collapse into the last one, sent after `ms`
 * of quiet; Timing is loaded quietly (no tab switch, no message for an empty trace). Returns push(text) and cancel().
 */
export function debouncedTiming({ mountTiming, say }, { ms = 300, setT = setTimeout, clearT = clearTimeout } = {}) {
  let timer = null, latest = null;
  const run = async () => {
    timer = null;
    if (typeof latest !== "string" || !latest.trim()) return;
    try { (await mountTiming())?.load("trace", latest); } catch (e) { say(fill(SENDTIMING.couldNotUpdateTiming, { message: e.message }), true); }
  };
  return { push(text) { latest = text; if (timer !== null) clearT(timer); timer = setT(run, ms); }, cancel() { if (timer !== null) clearT(timer); timer = null; } };
}
