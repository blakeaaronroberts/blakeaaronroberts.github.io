// F27: figure rules on the K-map page and the DigitalJS plate.   quarto run scripts/test/kmap-figures.test.js
const read = (p) => Deno.readTextFileSync(new URL("../../" + p, import.meta.url));
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };
const svg = read("explorations/kmaps/kmap.svg"), qmd = read("explorations/kmaps/index.qmd"), dj = read("_includes/digitaljs.html");
ok(!/#[0-9a-f]{3,8}\b(?!\))/i.test(svg.replace(/(href|url\()\s*=?"?#[\w-]+/g, "")), "kmap.svg has no literal hex colour");
ok(!/<text\b/.test(svg), "kmap.svg glyphs are outlined");
ok(!/[′’]/.test(svg.replace(/<title>.*?<\/title>/s, "")), "no primes drawn");
ok(new Set([...svg.matchAll(/data-loop="[^"]+"[^>]*stroke-dasharray="([^"]*)"/g)].map((m) => m[1])).size === 3, "three loops, three dash patterns");
ok(qmd.includes("{{< include kmap.svg >}}"), "page inlines the SVG so role colours apply");
ok(!qmd.includes("\u0305") && /text-decoration.{0,6}overline/.test(qmd), "Q-bar is an overline, not a combining character");
ok(/var\(--fig-high/.test(dj) && /var\(--fig-ink/.test(dj) && /var\(--fig-font/.test(dj), "plate uses role colours and figure font");
ok(/fitToContent/.test(dj), "plate paper sized to the circuit");
if (fails) Deno.exit(1);
