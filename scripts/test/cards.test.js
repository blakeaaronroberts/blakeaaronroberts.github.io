// Tests for scripts/cards-check.js and scripts/cards-matrix.js.  quarto run scripts/test/cards.test.js
import { checkCards, loadCards, parseCard } from "../cards-check.js";
import { buildMatrix } from "../cards-matrix.js";

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };
const run = async (cmd, args, cwd) => { const o = await new Deno.Command(cmd, { args, cwd, stdout: "piped", stderr: "piped" }).output(); return new TextDecoder().decode(o.stdout).trim(); };

const tmp = await Deno.makeTempDir();
const repo = `${tmp}/repo`, cards = `${repo}/docs/cards`;
await Deno.mkdir(`${cards}/skills/a`, { recursive: true });
await Deno.mkdir(`${repo}/src`, { recursive: true });
const card = (id, o = {}) => `---\nid: ${id}\nkind: skill\nowner: ${o.owner ?? "builder-x"}\ncovers:\n${(o.covers ?? ["src/a.js"]).map((p) => `  - ${p}`).join("\n")}\n${o.extra ?? ""}verified: ${o.verified ?? "<commit>"}\n---\n\n# T\n\n${o.body ?? "Short body."}\n`;
const put = (rel, text) => Deno.writeTextFile(`${cards}/${rel}`, text);

await Deno.writeTextFile(`${repo}/src/a.js`, "1\n");
await Deno.writeTextFile(`${repo}/src/b.js`, "1\n");
const git = (...a) => run("git", ["-c", "user.name=t", "-c", "user.email=t" + String.fromCharCode(64) + "x.invalid", ...a], repo);
await git("init", "-q");
await put("_template.md", "not a card <x>");
await put("skills/a/good.md", card("skills/a/good"));
await git("add", "-A"); await git("commit", "-qm", "one");
const first = await git("rev-parse", "--short", "HEAD");

ok(parseCard("---\nid: x\nneeds: [a, b]\ncovers:\n  - p/q # c\n---\nbody").fm.covers[0] === "p/q", "parser: list item and comment");
ok(parseCard("---\nneeds: [a, b]\n---\n").fm.needs.length === 2, "parser: inline list");

ok((await checkCards({ cardsDir: cards, root: repo })).length === 0, "good card passes (placeholder verified, template skipped)");

await put("skills/a/big.md", card("skills/a/big", { body: "word ".repeat(251) }));
let p = await checkCards({ cardsDir: cards, root: repo });
ok(p.length === 1 && p[0].includes("253 words (max 250)"), "oversize body fails");
await Deno.remove(`${cards}/skills/a/big.md`);

await put("skills/a/dead.md", card("skills/a/dead", { covers: ["src/nope.js"], extra: "parent: skills/zzz\nneeds: [skills/qqq]\n" }));
p = await checkCards({ cardsDir: cards, root: repo });
ok(p.some((m) => /dead covers/.test(m)) && p.some((m) => /dead parent/.test(m)) && p.some((m) => /dead needs/.test(m)), "dead covers, parent and needs fail");
await Deno.remove(`${cards}/skills/a/dead.md`);

await put("skills/a/miss.md", "---\nid: skills/a/miss\nkind: skill\n---\nx\n");
p = await checkCards({ cardsDir: cards, root: repo });
ok(p.some((m) => /missing frontmatter "owner"/.test(m)) && p.some((m) => /"covers"/.test(m)), "missing frontmatter fails");
await Deno.remove(`${cards}/skills/a/miss.md`);

await put("skills/a/stale.md", card("skills/a/stale", { covers: ["src/b.js"], verified: first }));
await git("add", "-A"); await git("commit", "-qm", "two");
ok((await checkCards({ cardsDir: cards, root: repo })).length === 0, "verified at HEAD-1, covered file unchanged passes");
await Deno.writeTextFile(`${repo}/src/b.js`, "2\n");
await git("commit", "-qam", "three");
p = await checkCards({ cardsDir: cards, root: repo });
ok(p.length === 1 && /changed after verified/.test(p[0]), "stale covers fails");

const m1 = buildMatrix(await loadCards(cards)), m2 = buildMatrix((await loadCards(cards)).reverse());
ok(m1 === m2, "matrix is deterministic regardless of load order");
ok(/\| `src\/a.js` \|/.test(m1) && /`src\/a.js`: `skills\/a\/good`/.test(m1), "matrix has part row and path lookup");
ok(buildMatrix([]).includes("No cards yet."), "matrix of no cards");

// Required coverage: tools and toys.
for (const d of ["tools/alpha", "tools/logic/kmap", "tools/logic/solver", "toys/test", "scripts"]) await Deno.mkdir(`${repo}/${d}`, { recursive: true });
for (const f of ["tools/_metadata.yml", "toys/_metadata.yml", "toys/README.md", "toys/one.qmd", "toys/two.qmd"]) await Deno.writeTextFile(`${repo}/${f}`, "x\n");
await Deno.remove(`${cards}/skills/a/stale.md`);
const need = (r) => r.filter((m) => m.startsWith("uncovered:")).map((m) => m.split(" ")[1]);
p = need(await checkCards({ cardsDir: cards, root: repo }));
ok(p.length === 6 && p.includes("tools/alpha") && p.includes("tools/logic/kmap") && p.includes("toys/one.qmd") && p.includes("toys/test") && !p.includes("tools/_metadata.yml"), "uncovered tools and toys fail, logic modules separate");
await put("skills/a/all.md", card("skills/a/all", { covers: ["src/a.js", "tools/alpha", "tools/logic/kmap/", "toys/one.qmd", "toys/test"] }));
p = need(await checkCards({ cardsDir: cards, root: repo }));
ok(p.length === 2 && p.includes("tools/logic/solver") && p.includes("toys/two.qmd"), "covered parts pass; uncovered tool and toy remain");
await put("skills/a/parent.md", card("skills/a/parent", { covers: ["tools/logic", "toys"] }));
ok(need(await checkCards({ cardsDir: cards, root: repo })).length === 0, "card covering a parent path covers parts under it");
await Deno.remove(`${cards}/skills/a/parent.md`);
await Deno.writeTextFile(`${repo}/scripts/cards-exempt.json`, JSON.stringify([{ path: "tools/logic/solver", reason: "fixture" }, { path: "toys/two.qmd", reason: "fixture" }]));
ok(need(await checkCards({ cardsDir: cards, root: repo })).length === 0, "exempt parts pass");

await Deno.remove(tmp, { recursive: true });
if (fails) { console.error(`${fails} failed`); Deno.exit(1); }
console.log("all card script tests passed");
