// WAVE1B: the host's "Send to Timing": simulator trace text -> Timing load("trace"), then the Timing tab.
import { sendToTiming } from "../src/sendtiming.js";
import { assertEquals } from "./helpers.js";

const rig = () => {
  const log = [];
  const timing = { load: (f, t) => log.push(["load", f, t]) };
  return { log, args: { mountTiming: async () => timing, show: (v) => log.push(["show", v]), say: (m, e) => log.push(["say", m, !!e]) } };
};

Deno.test("loads the trace into Timing, then switches to the Timing tab", async () => {
  const { log, args } = rig();
  const ok = await sendToTiming('{"steps":1}', args);
  assertEquals(ok, true, "success");
  assertEquals(log, [["load", "trace", '{"steps":1}'], ["show", "timing"]], "order");
});

Deno.test("no trace: no load, no tab switch, a clear message", async () => {
  for (const text of ["", "   ", undefined, null]) {
    const { log, args } = rig();
    assertEquals(await sendToTiming(text, args), false, `ret ${text}`);
    assertEquals(log, [["say", "No trace to send: run the circuit first.", true]], `empty ${text}`);
  }
});

Deno.test("a Timing that cannot load reports and stays on the tab", async () => {
  const { log, args } = rig();
  args.mountTiming = async () => ({ load() { throw new Error("bad trace"); } });
  assertEquals(await sendToTiming("{}", args), false, "ret");
  assertEquals(log, [["say", "Could not send to Timing: bad trace", true]], "error");
});

Deno.test("Timing missing (not in this build): message, no throw", async () => {
  const { log, args } = rig();
  args.mountTiming = async () => null;
  assertEquals(await sendToTiming("{}", args), false, "ret");
  assertEquals(log, [["say", "The Timing Diagram is not available here.", true]], "missing");
});
