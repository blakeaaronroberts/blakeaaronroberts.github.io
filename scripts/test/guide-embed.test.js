// Static test for guide embed mode.  quarto run scripts/test/guide-embed.test.js
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };
const t = (p) => Deno.readTextFileSync(new URL("../../" + p, import.meta.url));
const inc = t("_includes/guide-embed.html"), meta = t("guides/_metadata.yml"), q = t("_quarto.yml");
ok(/guide-embed/.test(inc) && /embed/.test(inc) && /\.navbar/.test(inc) && /footer/.test(inc) && /TOC/.test(inc), "embed rule hides navbar, footer, TOC");
ok(meta.includes("guide-embed.html") && meta.includes("noindex.html"), "guides metadata loads embed and noindex");
ok(!/href:\s*guides\//.test(q.split("sidebar:")[0].split("navbar:")[1] || ""), "no navbar entry points at guides");
ok(q.includes('"guides/*.qmd"'), "guides stay in render list");
Deno.exit(fails ? 1 : 0);
