// WAVE1B: the Simulator's "Send to Timing": load the run's trace into the Timing Diagram and show its tab.
// mountTiming() resolves to the Timing tool (mounted once) or null; show(view) selects a tab; say(message, error) is the status line.
// Resolves true on success, false on every error path (the message is already shown), so callers can report truthfully.
export async function sendToTiming(text, { mountTiming, show, say }) {
  if (typeof text !== "string" || !text.trim()) { say("No trace to send: run the circuit first.", true); return false; }
  try {
    const timing = await mountTiming();
    if (!timing) { say("The Timing Diagram is not available here.", true); return false; }
    timing.load("trace", text);
  } catch (e) { say(`Could not send to Timing: ${e.message}`, true); return false; }
  show("timing");
  return true;
}
