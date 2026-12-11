// WAVE1B: the Simulator's "Send to Timing": load the run's trace into the Timing Diagram and show its tab.
// mountTiming() resolves to the Timing tool (mounted once) or null; show(view) selects a tab; say(message, error) is the status line.
export async function sendToTiming(text, { mountTiming, show, say }) {
  if (typeof text !== "string" || !text.trim()) return say("No trace to send: run the circuit first.", true);
  try {
    const timing = await mountTiming();
    if (!timing) return say("The Timing Diagram is not available here.", true);
    timing.load("trace", text);
  } catch (e) { return say(`Could not send to Timing: ${e.message}`, true); }
  show("timing");
}
