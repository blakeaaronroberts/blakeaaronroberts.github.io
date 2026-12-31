// Development files stay out of the rendered site (STAB2): quarto run scripts/test/site-files.test.js [--site]
// "assets/**" in _quarto.yml matches at any depth, so without the exclusion scripts/browser/node_modules reaches _site.
// --site also checks the rendered _site.
const config = Deno.readTextFileSync("_quarto.yml"), failures = [];
if (!/^ {4}- "!scripts\/\*\*"/m.test(config)) failures.push('_quarto.yml: resources must keep "!scripts/**"');

const STRINGS = ["strings.md", "strings.json", "strings.state.json"];
for (const f of STRINGS) {
  if (!config.split(/\r?\n/).some((l) => l.startsWith(`    - "!assets/**/${f}"`))) failures.push(`_quarto.yml: resources must keep "!assets/**/${f}"`);
}

function walk(dir) {
  for (const e of Deno.readDirSync(dir)) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory && e.name === "node_modules") failures.push(`${p}: development packages in the site`);
    else if (e.isDirectory) walk(p);
    else if (p.startsWith("_site/assets/") && STRINGS.includes(e.name)) failures.push(`${p}: strings file in the site`);
  }
}
if (Deno.args.includes("--site")) {
  walk("_site");
  try { Deno.statSync("_site/scripts"); failures.push("_site/scripts: scripts in the site"); } catch { /* absent, as it should be */ }
}
if (failures.length) { console.error(failures.join("\n")); Deno.exit(1); }
console.log("site files: pass");
