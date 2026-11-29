// Shared by the tests of what runImport does to an imported circuit: the real importer (pinned copy; Yosys for
// behavioural modules, about 3 s) behind a stand-in Worker.

import { importSystemVerilog } from "../../shared/src/sv/import/sv/index.mjs";
import { createBrowserEngines } from "../../shared/src/sv/import/sv/engines-browser.mjs";
import { installYowaspFetch } from "../../shared/src/yowasp-fetch.js";
import { endWarmWorker, runImport } from "../../shared/src/svjob.js";
import { assert } from "./helpers.js";

const here = new URL("../../shared/", import.meta.url);
const manifest = JSON.parse(await Deno.readTextFile(new URL("src/sv/third_party/yowasp/MANIFEST.json", here)));
// bundle.js takes the Node branch of its own fetch when it sees `process` (Deno has one); the Worker has none.
delete globalThis.process;
installYowaspFetch({ sizes: Object.fromEntries(manifest.files.map((f) => [f.name, f.bytes])) });
const engines = createBrowserEngines({
  slangModule: new URL("src/sv/third_party/slang/slang.mjs", here).href,
  slangWasm: new URL("src/sv/third_party/slang/slang.wasm.gz", here).href,
  yosysModule: new URL("src/sv/third_party/yowasp/bundle.js", here).href,
});

/** runImport with a Worker that runs the importer in this process; also gives what the importer itself returned (`raw`). */
export async function imported(text, top) {
  let raw = null;
  const createWorker = () => ({
    postMessage({ id, files }) {
      importSystemVerilog(files, { top, engines }).then((result) => { raw = result.circuit; this.onmessage({ data: { id, ok: true, result: structuredClone(result) } }); });
    },
    terminate() {},
  });
  const r = await runImport({ [`${top}.sv`]: text }, { top }, { createWorker, synthesis: true, setTimer: () => 0, clearTimer: () => {} });
  endWarmWorker();
  assert(r.circuit, `${top}: ${JSON.stringify(r.problems)}`);
  return { circuit: r.circuit, raw };
}
