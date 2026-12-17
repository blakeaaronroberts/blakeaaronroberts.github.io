// Tests for scripts/contrast.js. Run: quarto run scripts/test/contrast.test.js
import { parseVars, evalColour, ratio, checks } from "../contrast.js";
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log("FAIL " + m); } };
ok(Math.abs(ratio([0, 0, 0], [255, 255, 255]) - 21) < 1e-9, "black/white is 21");
const v = parseVars("$a: #000000 !default;\n$b: mix($a, #ffffff, 50%) !default;");
ok(evalColour("$b", v).every((x) => Math.abs(x - 127.5) < 1e-9), "mix evaluates");
const base = ["$role-background:#ffffff","$role-raised:#ffffff","$role-sunken:#f0f0f0","$role-ink:#000000","$role-muted:#555555","$role-accent:#0000aa","$role-on-accent:#ffffff","$role-focus:$role-accent"].join(";" + String.fromCharCode(10)) + ";";
ok(checks(parseVars(base)).every(([, r, m]) => r >= m), "good theme passes");
const weak = parseVars(base.replace("#555555", "#cccccc").replace("#0000aa", "#aaaaff"));
ok(checks(weak).some(([, r, m]) => r < m), "weak theme fails");
console.log(fails ? fails + " failed" : "contrast tests: pass");
Deno.exit(fails ? 1 : 0);
