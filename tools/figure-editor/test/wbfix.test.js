// WBFIX: the Workbench's host shell() must carry a right slot for the Selection pane (SHELL5), a host that lacks one fails
// loudly, and the tab lists of the Workbench's four owners agree.
import { shell, SECTIONS } from "../src/index.js";
import { createShell } from "../../shared/src/editor/shell/index.js";
import { WORKBENCHES } from "../src/domains.js";
import { MODULES } from "../src/modules.js";
import { fakeEnv } from "../../shared/test/shell-dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const tg = new Proxy({}, { get: () => "" });
const props = { title: "Selection", cls: "fe-pane fe-selection-pane", views: ["figure"], html: '<section class="fe-props"></section>' };
const spec = (withProps) => ({ label: "Workbench", groups: [], panes: [], sections: [], status: { cells: [], keys: [] }, ...(withProps ? { props } : {}) });
const hostRoot = (html) => { const { doc } = fakeEnv(); const root = doc.createElement("div"); root.innerHTML = html + '<div class="fe-help"></div>'; doc.body.append(root); return root; };

Deno.test("WBFIX: the Workbench host shell() has a right slot, and the Selection pane lands in it", () => {
  const html = shell(tg);
  assert(html.includes('data-slot="right"'), "shell() has no data-slot=\"right\"");
  const root = hostRoot(html);
  const sh = createShell(root, spec(true), { host: true });
  assert(root.querySelector(".fe-props"), "no .fe-props in the Workbench DOM");
  assert(sh.right, "no .fe-right");
});

Deno.test("WBFIX: a host with props and no right slot throws, and says so", () => {
  const root = hostRoot('<div class="fe"><div data-slot="left"></div><div class="fe-stack"></div><div data-slot="status"></div></div>');
  let err = null;
  try { createShell(root, spec(true), { host: true }); } catch (e) { err = e; }
  assert(err && /right/.test(err.message), "no loud failure: " + err?.message);
  createShell(hostRoot('<div class="fe"><div data-slot="left"></div></div>'), spec(false), { host: true });   // no props, no slot needed
});

Deno.test("WBFIX: the tab lists agree (tabs, workbenches, modules)", () => {
  const sections = SECTIONS.map(([k]) => k);
  const inWb = [...new Set(Object.values(WORKBENCHES).flat())];
  for (const k of inWb) assert(sections.includes(k), `workbench tab ${k} has no section`);
  for (const k of sections) assert(inWb.includes(k), `section ${k} is in no workbench`);
  for (const m of MODULES) assert(sections.includes(m.key), `module ${m.key} has no section`);
});

Deno.test("WBFIX: the props pane belongs to the figure tab alone, so it hides on every other tab", () => {
  const root = hostRoot(shell(tg));
  createShell(root, spec(true), { host: true });
  assert(root.querySelector(".fe-right").getAttribute("data-views") === "figure", "props is not limited to the figure view");
});
