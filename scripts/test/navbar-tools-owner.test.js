// NAVMOD: themes/navbar-tools.scss alone owns the navbar tools row layout.  quarto run scripts/test/navbar-tools-owner.test.js
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };
const rd = (p) => Deno.readTextFileSync(p);
const own = rd("themes/navbar-tools.scss");
// Layout rule = a selector naming quarto-navbar-tools(-item) whose block sets display/flex/align/order.
const layout = /quarto-navbar-tools[^{}]*\{[^}]*\b(display|flex|align-items|align-self|order)\s*:/;
for (const f of ["custom.scss", "tools/shared/frame.css", "assets/js/beta-reporter.js"]) ok(!layout.test(rd(f)), "no tools-row layout rule in " + f);
ok(layout.test(own) && /display:\s*flex/.test(own), "owner scss has the flex row");
ok(/order:\s*1/.test(own) && /order:\s*2/.test(own) && /order:\s*3/.test(own), "owner fixes item order");
ok(/max-width:\s*991\.98px/.test(own) && /min-width:\s*0/.test(own), "owner wraps below lg");
ok(/@import|@use|navbar-tools/.test(rd("custom.scss")) && /navbar-tools/.test(rd("custom.scss")), "custom.scss pulls in navbar-tools");
// Landing class.
const idx = rd("index.qmd");
ok(/body-classes:\s*nav-landing/.test(idx) && !/<style>/.test(idx), "index.qmd uses nav-landing, no inline style");
ok(/\.nav-landing[^{]*navbar-nav/.test(own) && /\.nav-landing[^{]*navbar-toggler/.test(own), "landing hides nav and toggler");
ok(/\.nav-landing[^{]*ui-palette-host/.test(own) && /\.nav-landing[^{]*beta-host/.test(own), "landing hides palette and bug");
ok(!/!important/.test(own.replace(/\/\/.*$/gm, "")), "no !important");
ok(/beta-host/.test(rd("assets/js/beta-reporter.js")), "bug host has beta-host class");
for (const f of ["about.qmd", "explorations.qmd"]) { try { ok(!/nav-landing/.test(rd(f)), "no nav-landing in " + f); } catch { /* absent */ } }
if (fails) Deno.exit(1);
