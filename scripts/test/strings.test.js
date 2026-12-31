// Tests for scripts/strings.js, then the agreement check on this repository.  quarto run scripts/test/strings.test.js
import { agreement, inspect, literals, migrate, moduleFiles, quartoProblems, run } from "../strings.js";

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };

const root = await Deno.makeTempDir();
await Deno.mkdir(`${root}/m/src`, { recursive: true });
await Deno.mkdir(`${root}/strings`);
await Deno.writeTextFile(`${root}/_quarto.yml`, 'project:\n  render:\n    - "*.qmd"\nwebsite:\n  title: x\n');
await Deno.writeTextFile(`${root}/strings/manifest.json`, JSON.stringify({ demo: { path: "m/src/strings.js", exports: ["S"] } }));
const tricky = { lead: " padded ", hash: "# not a heading\nsecond \\n line", empty: "" };
const code = (o) => Deno.writeTextFile(`${root}/m/src/strings.js`, `export const S = ${JSON.stringify(o)};\nexport const say = () => 1;\n`);
const docPath = `${root}/strings/demo.md`;
const doc = () => Deno.readTextFile(docPath);
const edit = async (a, b) => Deno.writeTextFile(docPath, (await doc()).replace(a, b));
const demo = async () => (await inspect(root))[0];
const kinds = async () => (await demo()).changes.map((c) => `${c.key}:${c.kind}`).join();

const base = { undo: "Undo", sum: "Add {k} terms", plural: { one: "{n} block", other: "{n} blocks" }, list: ["A", "B"], ...tricky };
await code(base);
ok((await run(root, "write")).ok, "write: creates document and state");
ok((await doc()).includes("### `S.plural.one`\n{n} block\n"), "format: heading per key, text below");
ok((await kinds()) === "" && (await agreement(root)).length === 0, "round trip agrees, including spaces, # and backslash");
await Deno.writeTextFile(docPath, (await doc()).replace(/\n/g, "\r\n"));
ok((await kinds()) === "", "CRLF document reads the same");

await edit("Undo", "Undo step");
ok((await kinds()) === "S.undo:edited", "changed: Blake's edit is reported");
let r = await run(root);
ok(r.text.includes("Undo step") && r.text.includes("Undo") && !r.text.includes("S.sum"), "default run prints only changed keys, old and new");
ok((await agreement(root)).length === 0, "a document-only edit passes agreement");
ok(!(await run(root, "accept")).ok && (await kinds()) === "S.undo:edited", "accept refuses an unapplied edit");

await code({ ...base, sum: "Total {k} terms" });
ok((await kinds()) === "S.undo:edited,S.sum:code", "code-changed is reported");
ok((await agreement(root)).some((m) => m.includes("S.sum")), "agreement fails when code changed without --write");
await run(root, "write");
ok((await doc()).includes("Total {k} terms") && (await doc()).includes("Undo step"), "write refreshes code changes and keeps pending edits");
ok((await agreement(root)).length === 0, "agreement passes after --write");

await code({ ...base, undo: "Undo", sum: "Total {k} terms" });
await code({ ...base, undo: "Revert", sum: "Total {k} terms" });
ok((await kinds()) === "S.undo:conflict", "conflict when both differ");
r = await run(root, "write");
ok(!r.ok && (await doc()).includes("Undo step") && r.text.includes("Revert"), "write leaves a conflict and prints both");
await code({ ...base, undo: "Undo step", sum: "Total {k} terms" });
ok((await run(root, "accept")).ok && (await kinds()) === "" && (await agreement(root)).length === 0, "accept records applied edits");

await edit("Total {k} terms", "Total {j} terms");
ok((await run(root)).text.includes("slots differ"), "warns when slots differ");
await edit("Total {j} terms", "Total {k} terms");

const good = await doc();
await edit("### `S.undo`", "### `S.redo`");
let d = await demo();
ok(d.rejected.some((m) => m.includes("added") && m.includes("S.redo")), "key add rejected");
ok(d.rejected.some((m) => m.includes("deleted") && m.includes("S.undo")), "key delete rejected");
ok(!(await run(root, "write")).ok && (await doc()).includes("S.redo"), "write does not overwrite a rejected document");
ok((await agreement(root)).length > 0, "agreement fails on added or deleted keys");
await Deno.writeTextFile(docPath, good);

await code({ ...base, undo: "Undo step", sum: "Total {k} terms", added: "New" });
ok((await kinds()) === "S.added:added", "new code key is reported");
ok((await agreement(root)).length > 0, "agreement fails on a key missing from the document");
await run(root, "write");
await code({ ...base, undo: "Undo step", sum: "Total {k} terms" });
ok((await kinds()) === "S.added:removed", "removed code key is reported");
await run(root, "write");
ok(!(await doc()).includes("S.added") && (await agreement(root)).length === 0, "write drops a removed key");

await Deno.writeTextFile(`${root}/m/src/strings.js`, "export const S = { f: (n) => `${n}` };\n// v2\n");
ok((await agreement(root)).some((m) => /function/.test(m)), "function-valued string fails");
await code({ ...base, undo: "Undo step", sum: "Total {k} terms" });

const email = "a" + String.fromCharCode(64) + "example.invalid", phone = ["555", "010", "1234"].join("-");
for (const [name, bad] of [["email", email], ["phone", phone]]) {
  await Deno.writeTextFile(`${root}/strings/x.md`, `call ${bad}\n`);
  ok((await agreement(root)).some((m) => m.includes(`${name} pattern`)), `${name} pattern fails`);
  await Deno.remove(`${root}/strings/x.md`);
}
await Deno.writeTextFile(`${root}/strings/orphan.md`, "# orphan\n");
ok((await agreement(root)).some((m) => m.includes("orphan")), "document outside the manifest fails");
await Deno.remove(`${root}/strings/orphan.md`);

ok(quartoProblems('project:\n  render:\n    - "*.qmd"\n    - "!strings/"\n  resources:\n    - "assets/**"\n').length === 0, "quarto: excluding strings/ is fine");
ok(quartoProblems('project:\n  render:\n    - "*.qmd"\n    - "strings/*.md"\n').length === 1, "quarto: strings/ in render fails");
ok(quartoProblems('project:\n  render:\n    - "*.qmd"\n  resources:\n    - strings/**\n').length === 1, "quarto: strings/ in resources fails");
ok(quartoProblems("project:\n  type: website\n").length === 1, "quarto: no render list fails");

for (const bad of ['el.textContent = "Save";', "b.title = 'Undo';", 'h("input", { placeholder: "Name" })', 'x.setAttribute("aria-label", "Close")', '({ "aria-label": `Zoom ${n}` })', 'o = { label: "Run" }', "el.ariaLabel = 'Go';"]) {
  ok(literals(bad).length === 1, `literal found: ${bad}`);
}
for (const fine of ['el.textContent = S.save;', 'el.textContent = "";', "b.title = `${n}`;", 'const title = "x";', 'if (e.title === "x") {}', 'el.textContent = "+";']) {
  ok(literals(fine).length === 0, `literal ignored: ${fine}`);
}
await Deno.writeTextFile(`${root}/m/src/app.js`, 'el.title = "Forgotten";\n');
ok((await agreement(root)).some((m) => m.includes("Forgotten")), "literal outside strings.js fails in an onboarded module");
await Deno.writeTextFile(`${root}/strings/manifest.json`, JSON.stringify({ demo: { path: "m/src/strings.js", exports: ["S"], allow: ["Forgotten"] } }));
ok((await agreement(root)).length === 0, "allow list passes it");

await Deno.remove(root, { recursive: true });

// ---- module folders ----
const r2 = await Deno.makeTempDir();
const put = async (p, t) => { await Deno.mkdir(`${r2}/${p}`.replace(/\/[^/]*$/, ""), { recursive: true }); await Deno.writeTextFile(`${r2}/${p}`, t); };
const there = async (p) => { try { await Deno.stat(`${r2}/${p}`); return true; } catch { return false; } };
const get = (p) => Deno.readTextFile(`${r2}/${p}`);
const excl = '    - "!tools/**/strings.md"\n    - "!tools/**/strings.json"\n    - "!tools/**/strings.state.json"\n';
const yml = `project:\n  render:\n    - "*.qmd"\n  resources:\n    - "tools/*/src/**"\n${excl}`;
await put("_quarto.yml", yml);

// a module with its own config, no central manifest and no strings/ folder
await put("tools/own/src/strings.js", 'export const S = { a: "Own" };\n');
await put("tools/own/strings.json", JSON.stringify({ exports: ["S"] }));
ok((await run(r2, "write")).ok && (await there("tools/own/strings.md")) && (await there("tools/own/strings.state.json")), "module config: document and state sit in the folder");
ok((await get("tools/own/strings.md")).startsWith("# own\n") && !(await there("strings")), "module config: named after the folder, nothing central");
ok((await agreement(r2)).length === 0, "module config: agreement passes without a strings/ folder");
await put("tools/own/strings.md", (await get("tools/own/strings.md")).replace("Own", "Mine"));
ok((await run(r2)).text.includes("own S.a: edited"), "module config: edits are reported");
await put("tools/own/src/app.js", 'el.title = "Left out";\n');
ok((await agreement(r2)).some((m) => m.includes("Left out")), "module config: literal check covers its src");
await Deno.remove(`${r2}/tools/own/src/app.js`);
await put("tools/own/strings.md", (await get("tools/own/strings.md")).replace("Mine", "Own"));
await put("tools/lost/strings.md", "# lost\n");
ok((await agreement(r2)).some((m) => m.includes("tools/lost/strings.md")), "document without a config fails");
await Deno.remove(`${r2}/tools/lost`, { recursive: true });
const mail = "a" + String.fromCharCode(64) + "example.invalid";
const clean = await get("tools/own/strings.md");
await put("tools/own/strings.md", clean.replace("Own", mail));
ok((await agreement(r2)).some((m) => m.includes("email pattern")), "module document is checked for email");
await put("tools/own/strings.md", clean);

// central modules keep working, then --migrate moves them
await put("tools/logic/kmap/src/strings.js", 'export const S = { a: "Map" };\n');
await put("tools/shared/src/logic/strings.js", 'export const S = { a: "Shared" };\n');
await put("strings/manifest.json", JSON.stringify({
  kmap: { path: "tools/logic/kmap/src/strings.js", exports: ["S"], allow: ["x"] },
  "shared-logic": { path: "tools/shared/src/logic/strings.js", exports: ["S"] },
}));
await put("strings/README.md", "# Strings\n");
ok((await run(r2, "write")).ok && (await there("strings/kmap.md")) && (await there("strings/.state/kmap.json")), "central manifest still works");
ok((await agreement(r2)).length === 0, "central and module configs agree together");
await put("strings/kmap.md", (await get("strings/kmap.md")).replace("Map", "Grid"));
const before = await get("strings/kmap.md"), state = await get("strings/.state/kmap.json");
await put("tools/logic/kmap/strings.md", "in the way\n");
let threw = false;
try { await migrate(r2); } catch { threw = true; }
ok(threw && (await there("strings/kmap.md")) && !(await there("tools/shared/src/logic/strings.md")), "migrate: stops before moving anything if a target exists");
await Deno.remove(`${r2}/tools/logic/kmap/strings.md`);
ok((await migrate(r2)).length === 2, "migrate: moves every central module");
ok((await get("tools/logic/kmap/strings.md")) === before && (await get("tools/logic/kmap/strings.state.json")) === state, "migrate: document with pending edit and state unchanged");
ok(!(await there("strings/manifest.json")) && !(await there("strings/.state")) && !(await there("strings/kmap.md")) && (await there("strings/README.md")), "migrate: central files gone, README kept");
const logic = JSON.parse(await get("tools/shared/src/logic/strings.json"));
ok(logic.name === "shared-logic" && logic.path === "strings.js", "migrate: shared logic lives in its own folder");
ok((await run(r2)).text.includes("kmap S.a: edited") && (await agreement(r2)).length === 0, "migrate: same report and agreement afterwards");
ok((await migrate(r2)).length === 0, "migrate: second run does nothing");
await put("strings/manifest.json", JSON.stringify({ own: { path: "tools/own/src/strings.js", exports: ["S"] } }));
ok((await agreement(r2)).some((m) => m.includes("twice")), "same module in manifest and folder fails");
await Deno.remove(`${r2}/strings/manifest.json`);

// Quarto
const files = moduleFiles("tools/shared/src/logic");
ok(quartoProblems(yml, files).length === 0, "quarto: excluded strings files are fine");
ok(quartoProblems(yml.replace(excl, ""), files).length === 3, "quarto: a resources glob that publishes them fails");
ok(quartoProblems('project:\n  render:\n    - "tools/**/*.md"\n', ["tools/own/strings.md"]).length === 1, "quarto: rendering them fails");
await put("_quarto.yml", yml.replace(excl, ""));
ok((await agreement(r2)).some((m) => m.includes("tools/shared/src/logic/strings.md")), "agreement catches published module files");
await Deno.remove(r2, { recursive: true });

// toys: modules under assets/js
const r3 = await Deno.makeTempDir();
const put3 = async (p, t) => { await Deno.mkdir(`${r3}/${p}`.replace(/\/[^/]*$/, ""), { recursive: true }); await Deno.writeTextFile(`${r3}/${p}`, t); };
const toyExcl = '    - "!assets/**/strings.md"\n    - "!assets/**/strings.json"\n    - "!assets/**/strings.state.json"\n';
const toyYml = `project:\n  render:\n    - "*.qmd"\n  resources:\n    - "assets/**"\n${toyExcl}`;
await put3("_quarto.yml", toyYml);
await put3("assets/js/toys/loom/strings.js", 'export const S = { a: "Loom" };\n');
await put3("assets/js/toys/loom/strings.json", JSON.stringify({ exports: ["S"] }));
await put3("assets/js/other.js", 'el.title = "Not this toy";\n');
await put3("assets/js/toys/next/app.js", 'el.title = "Neighbour";\n');
ok((await run(r3, "write")).ok && (await Deno.readTextFile(`${r3}/assets/js/toys/loom/strings.md`)).startsWith("# loom\n"), "toy: document sits in the toy folder");
ok((await agreement(r3)).length === 0, "toy: agreement passes; literals outside the toy folder are not checked");
await put3("assets/js/toys/loom/ui/view.js", 'el.title = "Left out";\n');
let p3 = await agreement(r3);
ok(p3.length === 1 && p3[0].includes("assets/js/toys/loom/ui/view.js") && p3[0].includes("Left out"), "toy: literal check covers the whole toy folder");
await Deno.remove(`${r3}/assets/js/toys/loom/ui/view.js`);
await put3("assets/js/toys/lost/strings.md", "# lost\n");
ok((await agreement(r3)).some((m) => m.includes("assets/js/toys/lost/strings.md")), "toy: document without a config fails");
await Deno.remove(`${r3}/assets/js/toys/lost`, { recursive: true });
await put3("_quarto.yml", toyYml.replace(toyExcl, ""));
ok((await agreement(r3)).filter((m) => m.includes("publishes assets/js/toys/loom/")).length === 3, "toy: publishing the strings files fails");
await Deno.remove(r3, { recursive: true });

const here = decodeURIComponent(new URL("../..", import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1").replace(/\/$/, "");
const problems = await agreement(here);
const yml0 = await Deno.readTextFile(`${here}/_quarto.yml`);
const planned = ["tools/shared/src/logic", "tools/logic/kmap", "tools/requirements", "assets/js/toys/any"].flatMap(moduleFiles);
ok(quartoProblems(yml0, planned).length === 0, "repository: Quarto neither renders nor publishes module strings files");
ok(problems.length === 0, "repository: code, documents and state agree" + problems.map((p) => "\n  " + p).join(""));

if (fails) { console.error(`${fails} failed`); Deno.exit(1); }
console.log("all passed");
