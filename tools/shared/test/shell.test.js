// HF3 and HF2: the tool list and the MathJax pin are each written once; the files that cannot import them must agree.
// Run: quarto run tools/shared/test/run.js
import { TOOLS, toolHref, toolById } from "../src/tools.js";
import { MATHJAX, LOADER } from "../src/mathjax.js";
import { MATH_CONFIG } from "../src/logic/ui.js";
import { MATHJAX_CONFIG } from "../../schematic-editor/src/mathjax.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const repo = new URL("../../../", import.meta.url);
const read = (p) => Deno.readTextFile(new URL(p, repo));

Deno.test("every tool in the list is in the site navbar with the same name, and is rendered by _quarto.yml", async () => {
  const yml = await read("_quarto.yml");
  for (const t of TOOLS.filter((t) => t.nav !== false)) {
    const entry = new RegExp(`- text: ${t.name.replace(/[()]/g, "\\$&")}\\s+href: tools/${t.path}index\\.qmd`);
    assert(entry.test(yml), `${t.name} (tools/${t.path}) is in the navbar with this name`);
    await read(`tools/${t.path}index.qmd`);
  }
  const listed = [...yml.matchAll(/href: (tools\/[^\s]+\/index\.qmd)/g)].map((m) => m[1]);
  for (const h of listed) assert(TOOLS.some((t) => `tools/${t.path}index.qmd` === h), `${h} is in the navbar but not in tools/shared/src/tools.js`);
});

Deno.test("BUG10: Function Lab takes the navbar place of the three function tools, whose pages stay", async () => {
  const yml = await read("_quarto.yml");
  assert(TOOLS.find((t) => t.id === "function-lab")?.nav !== false, "listed");
  for (const id of ["truth-table", "kmap", "analyze"]) {
    const t = toolById(id);
    assert(t.nav === false && !yml.includes(`href: tools/${t.path}index.qmd`), `${id} has no link`);
    await read(`tools/${t.path}index.qmd`);
  }
});

Deno.test("tool addresses are absolute, end in a slash, and ids are unique", () => {
  assert(new Set(TOOLS.map((t) => t.id)).size === TOOLS.length, "ids are unique");
  for (const t of TOOLS) { assert(toolHref(t).startsWith("file:") || toolHref(t).startsWith("http"), t.id); assert(toolHref(t).endsWith(t.path), t.id); }
  assert(toolById("kmap").path === "logic/kmap/" && toolById("nope") === null);
});

Deno.test("every tool page loads the shared shell CSS and keeps its noindex include", async () => {
  const meta = await read("tools/_metadata.yml");
  assert(/include-in-header:\s+- \.\.\/_includes\/noindex\.html/.test(meta), "tools/_metadata.yml keeps the noindex include");
  for (const t of TOOLS) {
    const q = await read(`tools/${t.path}index.qmd`);
    assert(/shared\/shell\.css/.test(q), `${t.id} loads shared/shell.css`);
  }
});

Deno.test("the pinned MathJax address and hashes in _quarto.yml and scripts/third-party.json are the ones in shared/src/mathjax.js", async () => {
  const yml = await read("_quarto.yml"), pins = JSON.parse(await read("scripts/third-party.json")).scripts;
  assert(yml.includes(`url: "${MATHJAX.chtml.url}"`), "_quarto.yml html-math-method.url");
  assert(pins[MATHJAX.chtml.url] === MATHJAX.chtml.sri, "third-party.json hash of the HTML build");
  assert(pins[MATHJAX.svg.url] === MATHJAX.svg.sri, "third-party.json hash of the SVG build");
  assert(MATHJAX.chtml.url.includes(`@${MATHJAX.version}/`) && MATHJAX.svg.url.includes(`@${MATHJAX.version}/`), "both builds are the pinned version");
});

Deno.test("this site serves MathJax: the bundles, the font files and the speech worker are in assets/vendor (F26m)", async () => {
  const root = `/assets/vendor/mathjax@${MATHJAX.version}`;
  for (const build of [MATHJAX.chtml, MATHJAX.svg]) {
    assert(build.url.startsWith(`${root}/mathjax-stix2-font/`), build.url);
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-384", await Deno.readFile(new URL(`.${build.url}`, repo))));
    assert("sha384-" + btoa(String.fromCharCode(...digest)) === build.sri, `${build.url} is not the pinned file`);
  }
  // The worker runs from a blob, where an address without a host means nothing, so both folders are full addresses.
  const { fonts, sre } = LOADER.paths;
  for (const [name, at, path] of [["fonts", fonts, root], ["sre", sre, `${root}/sre`]]) assert(URL.canParse(at) && new URL(at).pathname.endsWith(path), `${name}: ${at}`);
  // MathJax asks for <fonts>/mathjax-stix2-font/<chtml|svg>/...; without `fonts` it asks jsDelivr.
  for (const f of ["mathjax-stix2-font/chtml/dynamic/greek.js", "mathjax-stix2-font/chtml/woff2/mjx-stx-b.woff2", "mathjax-stix2-font/svg/dynamic/greek.js", "sre/speech-worker.js", "sre/mathmaps/en.json", "LICENSE"]) {
    assert((await Deno.stat(new URL(`.${root}/${f}`, repo))).isFile, f);
  }
});

Deno.test("every MathJax configuration sets the font and speech worker folders, and none turns speech or braille off", async () => {
  for (const [name, c] of [["logic tools", MATH_CONFIG], ["Schematic Editor", MATHJAX_CONFIG]]) assert(c.loader?.paths?.sre === LOADER.paths.sre && c.loader.paths.fonts === LOADER.paths.fonts, name);
  const page = await read("_includes/mathjax-config.html"), code = page.match(/<script>([\s\S]*?)<\/script>/)[1], win = {};
  new Function("window", "location", code)(win, { href: "https://site.example/a/b/" });   // what a page two folders down sets
  const root = `https://site.example/assets/vendor/mathjax@${MATHJAX.version}`, paths = win.MathJax.loader.paths;
  assert(paths.fonts === root && paths.sre === `${root}/sre`, `_includes/mathjax-config.html: ${JSON.stringify(paths)}`);
  // A developer page, opened from disk to capture test data: it keeps jsDelivr, at the same version.
  assert((await read("tools/schematic-editor/test/fixtures/capture-mathjax.html")).includes(`/mathjax@${MATHJAX.version}/sre"`), "capture-mathjax.html version");
  assert((await read("_quarto.yml")).includes("- _includes/mathjax-config.html"), "_quarto.yml include-in-header");
  for (const p of ["_includes/mathjax-config.html", "tools/shared/src/logic/ui.js", "tools/schematic-editor/src/mathjax.js"]) {
    assert(!/enable(Speech|Braille|Enrichment)\s*:\s*false/.test(await read(p)), `${p} turns accessibility off`);
  }
});

Deno.test("no tool source writes the MathJax address or a hash of its own", async () => {
  const bad = [];
  const walk = async (dir) => {
    for await (const e of Deno.readDir(new URL(dir, repo))) {
      const p = `${dir}${e.name}`;
      if (e.isDirectory) { if (!["model", "node_modules", "test", "symbol-pack"].includes(e.name)) await walk(`${p}/`); }
      else if (/\.m?js$/.test(e.name) && p !== "tools/shared/src/mathjax.js" && p !== "tools/schematic-editor/scripts/build-sample.js") {
        const t = await read(p);
        if (/mathjax-stix2-font@|sha384-CJjhmf|sha384-SDJNc0/.test(t)) bad.push(p);
      }
    }
  };
  await walk("tools/");
  assert(bad.length === 0, `these files write the pin themselves: ${bad.join(", ")}`);
});
