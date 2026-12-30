// Tests for scripts/sri-lib.js.  quarto run scripts/test/sri.test.js
import { pinScripts, stylesheetProblems } from "../sri-lib.js";
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };
const G = "https://fonts.example/css2?family=Test&display=swap";
const decl = { [G]: "unpinned: varies per browser" };
ok(stylesheetProblems(`<link rel="stylesheet" href="${G}">`, decl).length === 0, "declared stylesheet passes");
ok(stylesheetProblems(`<link rel="stylesheet" href="https://evil.example/a.css">`, decl).length === 1, "undeclared stylesheet fails");
ok(stylesheetProblems(`<link href='https://evil.example/a.css' rel='stylesheet'>`, decl).length === 1, "attribute order and quotes handled");
ok(stylesheetProblems(`<link rel="preconnect" href="https://static.example">`, decl).length === 0, "preconnect ignored");
ok(stylesheetProblems(`<link rel="stylesheet" href="/local.css"><link rel="stylesheet" href="site_libs/x.css">`, decl).length === 0, "local stylesheets ignored");
ok(stylesheetProblems(`<link rel="stylesheet" href="//cdn.example/a.css">`, decl).length === 1, "protocol-relative fails");
ok(stylesheetProblems(`<link rel="preload" as="style" href="https://evil.example/a.css">`, decl).length === 1, "preload as=style fails");
ok(stylesheetProblems(`<style>@import url("https://fonts.bunny.net/css?family=x");</style>`, decl).length === 1, "inline @import of undeclared host fails");
ok(stylesheetProblems(`<style>@import url("${G}");</style>`, decl).length === 0, "declared @import passes");
ok(stylesheetProblems(`<link rel=stylesheet href=https://x.example/a.css>`, decl).length === 1, "unquoted attributes handled");

// Script tags: `page` is the page's path in the site; Quarto writes this site's own scripts relative to it.
const own = "/assets/vendor/lib@1.0.0/a.js", away = "https://cdn.example/b.js", cfg = { scripts: { [own]: "sha384-OWN", [away]: "sha384-AWAY" }, blocked: ["https://poly.example/p.js?x=1&y=2"] };
const pin = (html, check = false, page = "tools/logic/kmap/index.html") => pinScripts(html, page, cfg, check);
for (const src of [own, "../../../assets/vendor/lib@1.0.0/a.js"]) {
  const r = pin(`<script src="${src}" type="text/javascript"></script>`);
  ok(r.pinned === 1 && r.out === `<script src="${src}" type="text/javascript" integrity="sha384-OWN" crossorigin="anonymous"></script>`, `own script pinned: ${src}`);
  ok(pin(`<script src="${src}"></script>`, true).problems.length === 1, `check fails without its hash: ${src}`);
  ok(pin(r.out, true).problems.length === 0 && pin(r.out, true).pinned === 1 && pin(r.out).out === r.out, `check passes with it, and a second run changes nothing: ${src}`);
}
ok(pin(`<script src="../../../assets/vendor/lib@1.0.0/a.js"></script>`, false, "index.html").pinned === 1, "a page at the root cannot climb out of the site");
ok(pin(`<script src="../../x.js"></script><script src="/y.js"></script>`, true).problems.length === 0, "this site's other scripts need no hash");
ok(pin(`<script src="${away}"></script>`).out.includes("sha384-AWAY"), "external script pinned");
ok(pin(`<script src="https://cdn.example/other.js"></script>`, true).problems.length === 1, "unknown external script fails");
ok(pin(`<script src="//cdn.example/other.js"></script>`, true).problems.length === 1, "protocol-relative script fails");
ok(pin(`<script src="https://poly.example/p.js?x=1&amp;y=2"></script>`).out === "" && pin(`<script src="https://poly.example/p.js?x=1&amp;y=2"></script>`, true).problems.length === 1, "blocked script removed; check fails on it");
if (fails) Deno.exit(1);
