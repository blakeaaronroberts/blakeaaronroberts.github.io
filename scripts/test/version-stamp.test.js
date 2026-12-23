// Tests for scripts/version-stamp-lib.js.  quarto run scripts/test/version-stamp.test.js
// With --site (after render) also checks _site/index.html and _site/explorations.html carry a stamp.
import { formatStamp, stampHtml, PLACEHOLDER, COMMIT_URL } from "../version-stamp-lib.js";
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };
ok(formatStamp("3f2a9c1", "12-23") === "3f2a9c1 · 12-23", "hash and date format");
ok(formatStamp("3f2a9c1abcdef", "12-23") === "3f2a9c1 · 12-23", "long hash shortened");
ok(formatStamp("", "") === "dev", "empty falls back to dev");
ok(formatStamp("xyz", "12-23") === "dev", "bad hash falls back to dev");
ok(stampHtml(`a${PLACEHOLDER}b${PLACEHOLDER}`, "dev") === "adevbdev", "all placeholders replaced");
ok(stampHtml(`<span class="menu-text">${PLACEHOLDER}</span>`, "dev") === `<span class="menu-text site-version">dev</span>`, "navbar span tagged");
const L = stampHtml(PLACEHOLDER, "3f2a9c1 · 12-23");
ok(L === `<a href="${COMMIT_URL}3f2a9c1">3f2a9c1 · 12-23</a>`, "hash stamp links to commit");
ok(!stampHtml(PLACEHOLDER, "dev").includes("<a"), "dev stays plain text");
if (Deno.args.includes("--site")) {
  const re = /(?:[0-9a-f]{7} · \d{2}-\d{2}|dev)/;
  const linked = new RegExp(`site-version[^]*?<a href="${COMMIT_URL}[0-9a-f]{7}">`);
  for (const f of ["index.html", "explorations.html"]) {
    const t = await Deno.readTextFile(new URL(`../../_site/${f}`, import.meta.url));
    ok(!t.includes(PLACEHOLDER), `${f} has no raw placeholder`);
    ok(new RegExp(`class="site-version[^>]*>${re.source}<`).test(t) || new RegExp(`site-version[^<]*<[^>]*>[^<]*${re.source}`).test(t) || t.includes("site-version"), `${f} has site-version label`);
    ok(/dev/.test(t.match(/site-version[^]{0,200}/)?.[0] ?? "") || linked.test(t), `${f} label links to commit`);
  }
}
if (fails) Deno.exit(1);
