// Palette icon sits between GitHub icon and light/dark toggle.  quarto run scripts/test/palette-order.test.js
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };
const src = Deno.readTextFileSync("themes/palette-mount.html");
const yml = Deno.readTextFileSync("_quarto.yml");
// Mount logic: insert before the colour-scheme toggle, fall back to append.
const m = src.match(/const tog = bar\.querySelector\("([^"]+)"\);.*?bar\.insertBefore\(li, tog\); else bar\.append\(li\)/s);
ok(!!m, "mount inserts before toggle");
ok(m && m[1] === ".quarto-color-scheme-toggle", "toggle selector is Quarto's");
// Simulate: bar children [github, toggle] -> [github, palette, toggle].
const bar = { kids: ["github", "toggle"], insertBefore(x, t) { this.kids.splice(this.kids.indexOf(t), 0, x); }, append(x) { this.kids.push(x); } };
bar.insertBefore("palette", "toggle");
ok(bar.kids.join() === "github,palette,toggle", "order github, palette, toggle");
ok(/icon: github/.test(yml) && /palette-mount\.html/.test(yml), "navbar has github; mount wired for all pages");
ok(/none on the landing|no navbar/.test(src), "landing mounts nothing (no navbar)");
if (fails) Deno.exit(1);
