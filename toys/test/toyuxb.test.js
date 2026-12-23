// TOYUXB: a toy class that only loom-info.css styles must keep its rule where the page loads no ui.css.
const here = new URL("../", import.meta.url);
const root = new URL("../", here);
const fail = (m) => { throw new Error(m); };
const css = Deno.readTextFileSync(new URL("assets/css/loom-info.css", root));

Deno.test("pages using loom-info-button/close have a rule or load ui.css", () => {
  for (const e of Deno.readDirSync(here)) {
    if (!e.name.endsWith(".qmd")) continue;
    const t = Deno.readTextFileSync(new URL(e.name, here));
    const hasUi = t.includes("tools/shared/ui.css");
    for (const cls of ["loom-info-button", "loom-info-close"]) {
      if (!new RegExp(`class="[^"]*\b${cls}\b`).test(t)) continue;
      if (!hasUi && !css.includes(`.${cls}`)) fail(`${e.name}: .${cls} has no style (no ui.css, no loom-info.css rule)`);
    }
  }
});

Deno.test("loom-info.css keeps the two button rules", () => {
  for (const c of [".loom-info-button", ".loom-info-close"]) if (!css.includes(c)) fail(`${c} rule missing`);
});
