// TIP1d: no native title= on controls in the editor tools; every tip is data-tip. iframe title= stays.
const ROOTS = ["schematic-editor/src", "figure-editor/src", "workbench", "fsm-editor/src", "block-diagram/src", "interface-definition/src", "shared/src"];
function* walk(d) { for (const e of Deno.readDirSync(d)) { const p = `${d}/${e.name}`; if (e.isDirectory) { if (e.name !== "node_modules") yield* walk(p); } else if (/\.(js|html|qmd)$/.test(e.name)) yield p; } }
Deno.test("TIP1d: no native title tooltips on controls", () => {
  const bad = [];
  for (const r of ROOTS) for (const f of walk(new URL(`../../${r}`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"))) {
    Deno.readTextFileSync(f).split("\n").forEach((l, i) => {
      if (/<iframe/.test(l) || /^\s*title\s*=/.test(l)) return;
      if (/[\s'"]title=\\*"/.test(l) || /\b[a-zA-Z]+\.title\s*=[^=]/.test(l) && !/\b(doc|next|circuit|machine|item|out|d|m|s|dataset)\.title\s*=/.test(l)) bad.push(`${f}:${i + 1}`);
    });
  }
  if (bad.length) throw new Error("native title on controls:\n" + bad.join("\n"));
});
