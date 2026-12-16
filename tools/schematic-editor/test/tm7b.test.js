// TM7b: the Node levels pane carries the cycle being edited; Frames wording is Cycles on the export controls.
const src = await Deno.readTextFile(new URL("../src/app.js", import.meta.url));
const win = await Deno.readTextFile(new URL("../../shared/src/editor/shell/export-window.js", import.meta.url));
const assert = (c, m) => { if (!c) throw new Error(m); };
Deno.test("Node levels holds a cycle select that follows the selected cycle", () => {
  const pane = src.slice(src.indexOf('title: "Node levels"'), src.indexOf('title: "Frames"'));
  assert(pane.includes('class="form-select form-select-sm fe-nl-cycle"'), "select in the pane");
  assert(/fe-nl-cycle"\)\?\.addEventListener\("change"/.test(src) && src.includes('cycleSel.value = String('), "wired both ways");
});
Deno.test("export controls say cycles", () => {
  assert(src.includes('btn("navframes", "Export cycles"') && win.includes('"Export cycles"') && !win.includes('"Export frames"'), "renamed");
});
