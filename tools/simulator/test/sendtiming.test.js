// Each good run goes to the host by itself; there is no Send button.
import { assert } from "./fixtures.js";

// The pane is DOM-only, so the handoff contract is checked on its source.
Deno.test("pane source: no Send button; each good run is handed to the host automatically", () => {
  const src = Deno.readTextFileSync(new URL("../src/pane.js", import.meta.url));
  assert(!/Send to Timing|send-timing/.test(src), "no button");
  assert(/typeof options\.sendToTiming !== "function"\) return/.test(src), "only with a host callback");
  assert(/pushToTiming\(result\.trace\)/.test(src), "called when a run succeeds");
  assert(/\.catch\(\(\) => \{\}\)/.test(src), "host failure never breaks the run");
  assert(!/surfer/i.test(src), "no Surfer code in the pane");
});

// BUG31: Run never looks dead. With no circuit it stays enabled and says why.
Deno.test("pane source: Run is not disabled without a circuit and explains itself", () => {
  const src = Deno.readTextFileSync(new URL("../src/pane.js", import.meta.url));
  assert(/bRun\.disabled = running;/.test(src), "Run enabled without a trace");
  assert(/if \(!pb\) \{ say\(.*runNoCircuit/.test(src), "start says why");
});
