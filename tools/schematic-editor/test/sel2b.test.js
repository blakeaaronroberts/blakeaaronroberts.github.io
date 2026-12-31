// SEL2b: no native select in the schematic editor; every list is the shared ui-select.
const read = (f) => Deno.readTextFile(new URL(`../src/${f}`, import.meta.url));
const assert = (c, m) => { if (!c) throw new Error(m); };
const strip = (s) => s.split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
Deno.test("no native <select> in src", async () => {
  for await (const f of Deno.readDir(new URL("../src/", import.meta.url))) {
    if (f.name.endsWith(".js")) assert(!strip(await read(f.name)).includes("<select"), `${f.name} still has <select`);
  }
});
Deno.test("app and svpanel use ui-select with the old names", async () => {
  const app = await read("app.js"), sv = await read("svpanel.js");
  assert(app.includes("uiSelectHtml") && app.includes("hydrateSelects"), "app");
  assert(sv.includes("uiSelectHtml") && sv.includes("hydrateSelects"), "svpanel");
  for (const n of ["fe-canvas", "fe-slide-format", "fe-slide-layout", "fe-slide-arrangement", "fe-frames-what"]) assert(app.includes(`name: "${n}"`), n);
  for (const f of ["kind", "frame"]) assert(app.includes(`"data-f": "${f}"`), f);
  assert(app.includes('"data-node-level"') && app.includes('label: PAGE.cycleBeingEdited'), "node level, cycle");
});
