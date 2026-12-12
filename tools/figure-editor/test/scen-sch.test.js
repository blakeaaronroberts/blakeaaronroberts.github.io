// SCEN-SCH: regression checks for two defects found by the browser scenarios (wbtabs at 375 px, wbswitch page errors).
const assert = (c, m = "assertion failed") => { if (!c) throw new Error(m); };
const read = (p) => Deno.readTextFileSync(new URL(p, import.meta.url));

Deno.test("narrow screens let the tab-bar buttons shrink so the tab list keeps room", () => {
  const css = read("../../schematic-editor/editor.css");
  const m = css.match(/@media \(max-width: 600px\) \{ \.fe-tabs-end \{([^}]*)\}/);
  assert(m, "a 600 px rule for .fe-tabs-end exists");
  assert(/flex: 0 1 auto/.test(m[1]) && /min-width: 0/.test(m[1]) && /max-width: 50%/.test(m[1]) && /overflow-x: auto/.test(m[1]), "the end group may shrink and scroll");
});

Deno.test("mountTiming does nothing after destroy, before and after its await", () => {
  const src = read("../../schematic-editor/src/app.js");
  assert(/destroy\(\) \{ destroyed = true;/.test(src), "destroy sets the flag");
  assert(/if \(!PARTS\.timing \|\| destroyed\) return;/.test(src), "guard at entry");
  assert(/if \(destroyed\) \{ timingTool\?\.destroy\?\.\(\); timingTool = null; return; \}/.test(src), "guard after the mount await");
});
