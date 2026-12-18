// Tests for scripts/sri-lib.js.  quarto run scripts/test/sri.test.js
import { stylesheetProblems } from "../sri-lib.js";
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };
const G = "https://fonts.googleapis.com/css2?family=Fira+Mono&display=swap";
const decl = { [G]: "unpinned: Google varies CSS per browser" };
ok(stylesheetProblems(`<link rel="stylesheet" href="${G}">`, decl).length === 0, "declared stylesheet passes");
ok(stylesheetProblems(`<link rel="stylesheet" href="https://evil.example/a.css">`, decl).length === 1, "undeclared stylesheet fails");
ok(stylesheetProblems(`<link href='https://evil.example/a.css' rel='stylesheet'>`, decl).length === 1, "attribute order and quotes handled");
ok(stylesheetProblems(`<link rel="preconnect" href="https://fonts.gstatic.com">`, decl).length === 0, "preconnect ignored");
ok(stylesheetProblems(`<link rel="stylesheet" href="/local.css"><link rel="stylesheet" href="site_libs/x.css">`, decl).length === 0, "local stylesheets ignored");
ok(stylesheetProblems(`<link rel="stylesheet" href="//cdn.example/a.css">`, decl).length === 1, "protocol-relative fails");
ok(stylesheetProblems(`<link rel="preload" as="style" href="https://evil.example/a.css">`, decl).length === 1, "preload as=style fails");
ok(stylesheetProblems(`<style>@import url("https://fonts.bunny.net/css?family=x");</style>`, decl).length === 1, "inline @import of undeclared host fails");
ok(stylesheetProblems(`<style>@import url("${G}");</style>`, decl).length === 0, "declared @import passes");
ok(stylesheetProblems(`<link rel=stylesheet href=https://x.example/a.css>`, decl).length === 1, "unquoted attributes handled");
if (fails) Deno.exit(1);
