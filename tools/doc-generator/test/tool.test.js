// The tool declares itself to the suite (interface 1), and its view loads without a browser.
import { meta } from "../src/index.js";

Deno.test("the tool declares itself and its view module loads without a DOM", async () => {
  if (meta.id !== "doc-generator" || meta.interface !== 1) throw new Error("meta");
  const v = await import("../src/view.js");
  if (typeof v.createView !== "function") throw new Error("createView");
  const { S } = await import("../src/strings.js");
  for (const [k, val] of Object.entries(S)) if (!["string", "function", "object"].includes(typeof val)) throw new Error(k);
});
