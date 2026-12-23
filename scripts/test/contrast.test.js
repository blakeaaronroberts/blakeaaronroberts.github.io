// Tests for scripts/contrast.js. Run: quarto run scripts/test/contrast.test.js
import { parseVars, evalColour, ratio, checks, paletteVars } from "../contrast.js";
import { PALETTES } from "../../themes/palettes.js";
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log("FAIL " + m); } };
ok(Math.abs(ratio([0, 0, 0], [255, 255, 255]) - 21) < 1e-9, "black/white is 21");
const v = parseVars("$a: #000000 !default;\n$b: mix($a, #ffffff, 50%) !default;");
ok(evalColour("$b", v).every((x) => Math.abs(x - 127.5) < 1e-9), "mix evaluates");
const base = ["$role-background:#ffffff","$role-raised:#ffffff","$role-sunken:#f0f0f0","$role-ink:#000000","$role-muted:#555555","$role-accent:#0000aa","$role-on-accent:#ffffff","$role-focus:$role-accent"].join(";" + String.fromCharCode(10)) + ";";
ok(checks(parseVars(base)).every(([, r, m]) => r >= m), "good theme passes");
const weak = parseVars(base.replace("#555555", "#cccccc").replace("#0000aa", "#aaaaff"));
ok(checks(weak).some(([, r, m]) => r < m), "weak theme fails");
// UX1g: every picker palette passes in both modes, and the Blueprint palette matches themes/blueprint/*.scss.
for (const [id, p] of Object.entries(PALETTES)) for (const m of ["light", "dark"]) {
  const low = checks(paletteVars(p[m])).filter(([, r, k]) => r < k).map(([n]) => n);
  ok(low.length === 0, "palette " + id + " " + m + " fails: " + low.join(", "));
}
for (const m of ["light", "dark"]) {
  const vars = parseVars(await Deno.readTextFile(new URL("../../themes/blueprint/" + m + ".scss", import.meta.url)));
  for (const [t, val] of Object.entries(PALETTES.blueprint[m])) {
    if (!("$role-" + t in vars)) continue;
    let a; try { a = evalColour(vars["$role-" + t], vars).map(Math.round); } catch { continue; }   // darken() etc. is not evaluated
    const b = evalColour(val, {});
    ok(a.every((x, i) => Math.abs(x - b[i]) <= 1), "blueprint " + m + " " + t + " differs between palettes.js and blueprint/" + m + ".scss");
  }
}
// UX1g: custom.scss holds no colour literal, and captions use the body colour, not the muted one.
const custom = await Deno.readTextFile(new URL("../../custom.scss", import.meta.url));
ok(!/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i.test(custom), "custom.scss has a colour literal");
const cap = custom.match(/figcaption, \.quarto-float-caption \{[\s\S]*?\n\}/);
ok(cap && !/text-muted|\$role-muted/.test(cap[0]) && /color: \$body-color/.test(cap[0]), "captions use the body colour");
console.log(fails ? fails + " failed" : "contrast tests: pass");
Deno.exit(fails ? 1 : 0);
