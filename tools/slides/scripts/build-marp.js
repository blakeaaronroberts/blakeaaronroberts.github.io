// Bundle @marp-team/marp-core, pinned exactly, into one ES module the slides page loads from this site.
//
//   quarto run tools/slides/scripts/build-marp.js [--relock]
//
// The only writer of tools/slides/src/third_party/marp/. No Node: Quarto's Deno installs the packages into a temporary folder
// from the committed lock file (npm integrity of every package, deno.lock beside this script), and Quarto's esbuild bundles them.
// Marp's maths libraries (mathjax-full 3 and KaTeX) are left out: the page typesets with the site's pinned MathJax 4 instead,
// so the bundle is used with `math: false` only. It writes
//   marp.js          the bundle (minified; exports { Marp })
//   NOTICES.md       name, version, licence and licence text of every package in the bundle (addresses removed)
//   MANIFEST.json    the pin, and the size and SHA-256 of both files
// --relock replaces deno.lock (a new version); without it the install must match the lock.

const VERSION = "4.4.0";
const INTEGRITY = "sha512-YTiS0oIo25KiqjfMtDchTMc/uuFhR48weKNVw4QPPAM/9UQ71QI0JnDkC1qenJSmFPMlXQK72wQ8vlhmgQS3Cg==";
/** Packages replaced by empty modules, and the subpaths marp-core asks of each. */
const LEFT_OUT = {
  katex: ["index.js", "package.json"],
  "mathjax-full": ["js/mathjax.js", "js/adaptors/liteAdaptor.js", "js/handlers/html.js", "js/input/tex.js", "js/input/tex/AllPackages.js", "js/output/svg.js"],
};

const path = (u) => decodeURIComponent(u.pathname).replace(/^\/([A-Za-z]:)/, "$1");
const here = new URL(".", import.meta.url);
const outDir = new URL("../src/third_party/marp/", here);
const lock = new URL("deno.lock", here);
const relock = Deno.args.includes("--relock");

const deno = Deno.execPath();
const esbuild = deno.replace(/deno(\.exe)?$/, (_, exe) => `esbuild${exe ?? ""}`);
const work = (await Deno.makeTempDir({ prefix: "marp-build-" })).replaceAll("\\", "/");
const run = async (program, args) => {
  const r = await new Deno.Command(program, { args, cwd: work, stdout: "piped", stderr: "inherit" }).output();
  if (!r.success) throw new Error(`${program} ${args.join(" ")} failed`);
  return new TextDecoder().decode(r.stdout);
};

await Deno.writeTextFile(`${work}/package.json`, JSON.stringify({ private: true, dependencies: { "@marp-team/marp-core": VERSION } }));
await Deno.writeTextFile(`${work}/deno.json`, JSON.stringify({ nodeModulesDir: "auto" }));
if (!relock) await Deno.copyFile(lock, `${work}/deno.lock`);
await run(deno, ["install", ...(relock ? [] : ["--frozen"])]);
const locked = JSON.parse(await Deno.readTextFile(`${work}/deno.lock`)).npm[`@marp-team/marp-core@${VERSION}`];
if (`${locked?.integrity}` !== INTEGRITY) throw new Error("the installed marp-core is not the pinned one (integrity differs)");

const alias = [];
for (const [name, files] of Object.entries(LEFT_OUT)) {
  for (const f of files) {
    const to = `${work}/stubs/${name}/${f}`;
    await Deno.mkdir(to.slice(0, to.lastIndexOf("/")), { recursive: true });
    await Deno.writeTextFile(to, f.endsWith(".json") ? "{}" : "module.exports = {};\n");
  }
  alias.push(`--alias:${name}=./stubs/${name}`);
}
await Deno.writeTextFile(`${work}/entry.mjs`, 'export { Marp } from "@marp-team/marp-core";\n');
await run(esbuild, ["entry.mjs", "--bundle", "--format=esm", "--platform=browser", "--minify", "--charset=utf8", "--legal-comments=none", "--metafile=meta.json", "--outfile=marp.js", "--log-level=warning", ...alias]);

// The packages in the bundle, from esbuild's record of what went in.
const inputs = Object.values(JSON.parse(await Deno.readTextFile(`${work}/meta.json`)).outputs)[0].inputs;
const dirs = new Set();
for (const [file, { bytesInOutput }] of Object.entries(inputs)) {
  const m = file.match(/^(node_modules\/\.deno\/[^/]+\/node_modules\/(?:@[^/]+\/)?[^/]+)\//);
  if (m && bytesInOutput > 0) dirs.add(m[1]);
}
const noAddresses = (s) => s.replace(/[ \t]*[<(]?[\w.+-]+@[\w-]+(\.[\w-]+)+[>)]?/g, "");
const packages = [];
for (const dir of dirs) {
  const pkg = JSON.parse(await Deno.readTextFile(`${work}/${dir}/package.json`));
  let text = "";
  for await (const e of Deno.readDir(`${work}/${dir}`)) if (e.isFile && /^(licen[cs]e|copying|notice)/i.test(e.name)) text += await Deno.readTextFile(`${work}/${dir}/${e.name}`);
  packages.push({ name: pkg.name, version: pkg.version, licence: pkg.license ?? "not declared", text: noAddresses(text.replaceAll("\r\n", "\n")).trim() });
}
packages.sort((a, b) => a.name.localeCompare(b.name, "en"));
const notices = ["# Third-party notices for marp.js", "",
  `Bundled from \`@marp-team/marp-core\` ${VERSION} and its dependencies by \`tools/slides/scripts/build-marp.js\`. Email addresses are removed from the licence texts.`, "",
  ...packages.flatMap((p) => [`## ${p.name} ${p.version} (${p.licence})`, "", p.text ? "```text\n" + p.text + "\n```" : "The package ships no licence file; the licence above is as it declares it.", ""])].join("\n");

await Deno.mkdir(outDir, { recursive: true });
const files = [];
for (const [name, bytes] of [["marp.js", await Deno.readFile(`${work}/marp.js`)], ["NOTICES.md", new TextEncoder().encode(notices)]]) {
  await Deno.writeFile(new URL(name, outDir), bytes);
  const sha256 = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
  files.push({ name, bytes: bytes.length, sha256 });
}
await Deno.writeTextFile(new URL("MANIFEST.json", outDir), JSON.stringify({
  package: "@marp-team/marp-core", version: VERSION, integrity: INTEGRITY, esbuild: (await run(esbuild, ["--version"])).trim(),
  leftOut: Object.keys(LEFT_OUT), packages: packages.map((p) => `${p.name}@${p.version} ${p.licence}`), files,
}, null, 2) + "\n");
if (relock) await Deno.copyFile(`${work}/deno.lock`, lock);
await Deno.remove(work, { recursive: true });
console.log(files.map((f) => `${f.name}: ${f.bytes} bytes`).join("\n"));
