// Tests for scripts/colour-lint.js. Run: quarto run scripts/test/colour-lint.test.js
import { countColours, lintColours, scanned } from "../colour-lint.js";
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log("FAIL " + m); } };
ok(countColours("a { color: #fff; b: #1a2b3c; c: rgba(0,0,0,.5); d: hsl(1,2%,3%) }") === 4, "counts hex, rgba and hsl");
ok(countColours('<a href="x#section">; id="#abc-def"; var(--role-ink); background: transparent') === 0, "anchors and tokens are not colours");
ok(lintColours({ "custom.scss": "a { color: #fff }" }).length === 1, "new literal fails");
ok(lintColours({ "custom.scss": "a { color: var(--role-ink) }" }).length === 0, "token passes");
ok(lintColours({ "toys/a.js": "#fff" }, { "toys/a.js": 1 }).length === 0, "allowed literal passes");
ok(lintColours({ "toys/a.js": "#fff #000" }, { "toys/a.js": 1 }).length === 1, "over the allow list fails");
ok(lintColours({ "toys/a.js": "" }, { "toys/a.js": 1 }).length === 1, "stale allow entry fails (ratchet)");
ok(lintColours({ "themes/x.scss": "#fff", "docs/a.html": "#fff" }).length === 0, "themes/ and docs/ are not scanned");
ok(!scanned("tools/slides/src/third_party/marp/marp.js") && scanned("tools/shared/ui.css"), "scan scope");
const allow = JSON.parse(await Deno.readTextFile(new URL("../colour-allow.json", import.meta.url)));
ok(Object.keys(allow).every((p) => scanned(p)), "allow list names only scanned files");
console.log(fails ? fails + " failed" : "colour-lint tests: pass");
Deno.exit(fails ? 1 : 0);
