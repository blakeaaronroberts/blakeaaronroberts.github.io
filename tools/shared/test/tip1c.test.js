// TIP1c: no native title= tooltips in timing or the shared shell; every tip is data-tip.
const FILES = ["../../timing/src/shell.js", "../../timing/src/app.js", "../src/source-buttons.js", "../src/editor/pane.js", "../src/editor/shell/form.js", "../src/editor/shell/panes.js"];
Deno.test("TIP1c: no native title= in timing or the shared shell", () => {
  const bad = FILES.filter((f) => /\stitle=/.test(Deno.readTextFileSync(new URL(f, import.meta.url))));
  if (bad.length) throw new Error("native title= remains in " + bad.join(", "));
});
