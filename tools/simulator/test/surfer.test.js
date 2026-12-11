import { isLocalPath, mountSurfer, surferEnabled } from "../src/surfer.js";
import { assert, assertEquals } from "./fixtures.js";

Deno.test("surfer is off by default and takes local paths only", () => {
  assertEquals(surferEnabled({}, { getItem: () => null }), false);
  assertEquals(surferEnabled({ surfer: true }, null), true);
  assertEquals(surferEnabled({}, { getItem: () => "1" }), true);
  assertEquals([isLocalPath("/assets/surfer"), isLocalPath("assets/surfer/"), isLocalPath("https://surfer-project.org/app"), isLocalPath("//cdn.x/s"), isLocalPath("../x"), isLocalPath("")], [true, true, false, false, false, false]);
  assert(mountSurfer({}, { base: "/assets/surfer", enabled: false }) === null, "flag off: nothing");
  assert(mountSurfer({}, { base: "https://x.org/s", enabled: true }) === null, "remote path: nothing");
});

Deno.test("pane source: Send to Timing and Surfer are both opt-in", () => {
  const src = Deno.readTextFileSync(new URL("../src/pane.js", import.meta.url));
  assert(/typeof options\.sendToTiming === "function"/.test(src), "button only with a host callback");
  assert(/enabled: surferEnabled\(options\)/.test(src), "surfer behind the flag");
});
