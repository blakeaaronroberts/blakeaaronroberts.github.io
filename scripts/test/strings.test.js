// Tests for scripts/strings.js, then the agreement check on this repository.  quarto run scripts/test/strings.test.js
import { agreement, inspect, literals, quartoProblems, run } from "../strings.js";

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

const here = decodeURIComponent(new URL("../..", import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1").replace(/\/$/, "");
const problems = await agreement(here);
ok(problems.length === 0, "repository: code, documents and state agree" + problems.map((p) => "\n  " + p).join(""));

if (fails) { console.error(`${fails} failed`); Deno.exit(1); }
console.log("all passed");
