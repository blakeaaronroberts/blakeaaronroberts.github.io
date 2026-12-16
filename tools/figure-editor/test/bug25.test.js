// BUG25: the Systems tabs are the new tools, mounted as modules (docked rail panes, a section of their own).
import { legacy, MODULES } from "../src/modules.js";
import { parts } from "../src/index.js";
import { toolHref } from "../../shared/src/design/nav.js";
import { WORKBENCHES } from "../src/domains.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

Deno.test("every Systems tab is a module, so the host mounts it whole and docks its panes", () => {
  const keys = MODULES.map((m) => m.key);
  for (const k of WORKBENCHES.systems) assert(keys.includes(k), `${k} is not a module`);
  assert(MODULES.filter((m) => m.key === "interface").length === 1, "one Interface module");
});

Deno.test("the host's old Block Diagram and Interface sections mount nothing and relay nothing", async () => {
  assert(parts.blocks === legacy.blocks && parts.interface === legacy.interface, "parts use the stand-ins");
  const b = await legacy.blocks.mount(null), i = await legacy.interface.mount(null);
  assert(b.save("block-diagram") === undefined && i.save("block-diagram") === undefined, "no document before the tab opens");
  b.on("change", () => {});   // never throws
});

Deno.test("Interface cards link to the Requirements tool in the Workbench by view id", () => {
  assert(toolHref("requirements", "ER-1", { workbench: true }) === "../workbench/?view=requirements#ER-1", "href");
  assert(MODULES.some((m) => m.key === "requirements"), "the target tab exists");
});
