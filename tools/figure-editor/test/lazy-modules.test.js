// PERF2 step 3: the Workbench's module tools load on first use (import() in modules.js), and a tool whose import fails
// breaks only its own tab, with the error shown there.

import { loadTab, MODULES } from "../src/modules.js";

const assert = (ok, msg) => { if (!ok) throw new Error(msg); };

const src = (p) => Deno.readTextFileSync(decodeURIComponent(new URL(p, import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1"));

Deno.test("modules.js has no static import of a tool graph", () => {
  const text = src("../src/modules.js");
  const bad = /^import \* as \w+ from "\.\.\/\.\.\/(logic|requirements|doc-generator|slides|interface-definition|block-diagram)\//m;
  assert(!bad.test(text), "a module tool is imported statically");
});

Deno.test("index.js loads the simulator and FSM editor on demand", () => {
  const text = src("../src/index.js");
  assert(!/^import \* as simulator from/m.test(text), "simulator imported statically");
  assert(!/^import \* as fsmTool from/m.test(text), "FSM editor imported statically");
});

Deno.test("a failing import: loadTab reports the error for its own tab and returns null", async () => {
  const errors = [];
  const tool = await loadTab("solver", () => Promise.reject(new Error("boom")), (m) => errors.push(m));
  assert(tool === null, "no tool");
  assert(errors.length === 1 && errors[0].includes("solver") && errors[0].includes("boom"), `message: ${errors.join("|")}`);
});

Deno.test("a good import: loadTab returns the module and reports nothing", async () => {
  const errors = [];
  const fake = { mount: () => "ok" };
  const tool = await loadTab("numbers", async () => fake, (m) => errors.push(m));
  assert(tool === fake && errors.length === 0, "returns the module");
});

Deno.test("every tab still has a key and a mount function", () => {
  for (const m of MODULES) assert(typeof m.key === "string" && typeof m.mount === "function", m.key);
});
