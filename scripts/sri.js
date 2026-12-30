// Integrity hashes on third-party scripts.
//   quarto run scripts/sri.js              add integrity + crossorigin to _site pages (Quarto post-render step)
//   quarto run scripts/sri.js --check      fail if an external <script src> in _site lacks a pinned hash
//   quarto run scripts/sri.js --hash <url or file> print the SHA-384 integrity value of a file
// External stylesheets/@import must be declared by exact URL under "stylesheets" (sri-lib.js); both modes fail on any other.
// Hashes live in scripts/third-party.json. Its "scripts" may also name scripts this site serves, by path from the site root;
// those get the hash too. The files MathJax fetches itself (fonts, speech rules) carry none; scripts/test/selfhost.test.js pins them.

import { pinScripts, stylesheetProblems } from "./sri-lib.js";
const cfg = JSON.parse(await Deno.readTextFile(new URL("third-party.json", import.meta.url)));
// cfg.blocked: scripts Quarto adds that cannot be pinned (the polyfill service answers per browser); removed after render
const root = new URL("../_site/", import.meta.url);
const dirPath = decodeURIComponent(root.pathname).replace(/^\/([A-Za-z]:)/, "$1");

if (Deno.args[0] === "--hash") {
  const at = Deno.args[1], bytes = /^https?:/.test(at) ? new Uint8Array(await (await fetch(at)).arrayBuffer()) : await Deno.readFile(at);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-384", bytes));
  console.log("sha384-" + btoa(String.fromCharCode(...digest)));
  Deno.exit(0);
}
const check = Deno.args[0] === "--check";

async function* htmlFiles(dir) {
  for await (const e of Deno.readDir(dir)) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory) yield* htmlFiles(p); else if (e.name.endsWith(".html")) yield p;
  }
}

try { await Deno.stat(dirPath); } catch { console.error("sri: no _site folder here; run quarto render first"); Deno.exit(1); }
const site = dirPath.replace(/\/$/, ""), problems = [];
let pinned = 0, added = 0;
for await (const file of htmlFiles(site)) {
  const text = await Deno.readTextFile(file), r = pinScripts(text, file.slice(site.length + 1), cfg, check);
  for (const m of [...stylesheetProblems(text, cfg.stylesheets ?? {}), ...r.problems]) problems.push(`${file}: ${m}`);
  pinned += r.pinned; added += r.added;
  if (!check && r.out !== text) await Deno.writeTextFile(file, r.out);
}
// Quarto may change how it writes an address; then no tag would match and nothing would be pinned.
if (check && !pinned) problems.push("no page loads a pinned script: the addresses in third-party.json match no script tag");
if (problems.length) { console.error(problems.join("\n")); Deno.exit(1); }
console.log(check ? `sri: ${pinned} pinned script tags, every external script is pinned, every external stylesheet declared` : `sri: ${added} script tag(s) pinned`);
