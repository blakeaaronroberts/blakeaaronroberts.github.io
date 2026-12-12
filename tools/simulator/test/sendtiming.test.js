import { assert } from "./fixtures.js";

// The pane is DOM-only, so the Send to Timing contract is checked on its source (no screenshots, no DOM here).
Deno.test("pane source: Send to Timing awaits the host and says success only on success", () => {
  const src = Deno.readTextFileSync(new URL("../src/pane.js", import.meta.url));
  assert(/typeof options\.sendToTiming === "function"/.test(src), "button only with a host callback");
  assert(/const sent = await options\.sendToTiming\(/.test(src), "the host's promise is awaited");
  assert(/if \(sent !== false\) say\("Sent to Timing\."\)/.test(src), "success only when the host did not report failure");
  assert(/catch \(e\) \{ say\(`Could not send: \$\{e\.message\}`, true\)/.test(src), "a rejection shows the host's message");
  assert(!/surfer/i.test(src), "no Surfer code in the pane");
});
