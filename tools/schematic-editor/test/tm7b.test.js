// TM7b: the Node levels pane carries the cycle being edited; Frames wording is Cycles on the export controls.
const src = (await Deno.readTextFile(new URL("../src/app.js", import.meta.url))) + (await Deno.readTextFile(new URL("../src/toolbar.js", import.meta.url)));   // PERF2: the toolbar buttons live in toolbar.js
const win = await Deno.readTextFile(new URL("../../shared/src/editor/shell/export-window.js", import.meta.url));
const assert = (c, m) => { if (!c) throw new Error(m); };
Deno.test("Node levels holds a cycle select that follows the selected cycle", () => {
  const pane = src.slice(src.indexOf('title: PAGE.nodeLevels'), src.indexOf('title: PAGE.cycles,'));
  assert(pane.includes('"data-nl-cycle": ""'), "ui-select in the pane (SEL2b)");
  assert(/data-nl-cycle\]"\)\?\.addEventListener\("change"/.test(src) && src.includes('cycleSel.value = String('), "wired both ways");
});
Deno.test("export controls say cycles", () => {
  assert(src.includes('btn("navframes", TOOLBAR.exportCycles') && win.includes('EXPORTWIN.exportCycles') && !win.includes('"Export frames"'), "renamed");
});
