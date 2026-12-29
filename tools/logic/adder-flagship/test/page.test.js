// FLAG1 step 4: the page. Its own script runs here against the real example files, with a stand-in for the browser and MathJax.
// Run: quarto run tools/logic/adder-flagship/test/run.js
import { fromFsm, readAny } from "../../../fsm-editor/src/index.js";
import { geometry } from "../../../fsm-editor/src/arcs.js";

const assert = (c, m) => { if (!c) throw new Error(m); };
const show = (v) => JSON.stringify(v);
const equal = (a, b, m) => assert(show(a) === show(b), `${m}: expected ${show(b)}, got ${show(a)}`);

const folder = new URL("../", import.meta.url), root = new URL("../../../", folder);
const read = async (u) => (await Deno.readTextFile(u)).replace(/\r\n/g, "\n");
const page = await read(new URL("index.qmd", folder)), quarto = await read(new URL("_quarto.yml", root));
const script = /<script type="module">\n([\s\S]*?)<\/script>/.exec(page)[1];
const prose = page.replace(/```\{=html\}[\s\S]*?```/g, "").replace(/^---[\s\S]*?\n---/, "");
const [machine, side] = await Promise.all(["fsm", "fsm-layout"].map((k) => read(new URL(`examples/serial-adder.${k}.json`, folder))));

/** The resource globs of _quarto.yml, as one test on a path from the site root. */
const globs = [.../\n  resources:\n((?: {4}.*\n)+)/.exec(quarto)[1].matchAll(/- "([^"]+)"/g)].map((m) => m[1]);
const matches = (glob, path) => new RegExp(`^${glob.replace(/[.+]/g, "\\$&").replace(/\*\*/g, "\u0001").replace(/\*/g, "[^/]*").replace(/\u0001/g, ".*")}$`).test(path);
const published = (path) => globs.some((g) => !g.startsWith("!") && matches(g, path)) && !globs.some((g) => g.startsWith("!") && matches(g.slice(1), path));
const fromRoot = (url) => url.href.slice(root.href.length);

let labelsFail = false;   // the page loads MathJax once, so its stand-in reads this at each label
/** Run the page's script. Returns the two drawing boxes and every address it fetched. */
async function runPage({ broken = "", noMaths = false } = {}) {
  labelsFail = noMaths;
  const boxes = Object.fromEntries(["ripple-drawing", "serial-drawing"].map((id) => [id, { innerHTML: "", textContent: "", attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } }]));
  const fetched = [];
  const had = Object.fromEntries(["window", "document", "fetch", "MathJax", "XMLSerializer"].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  const set = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  set("window", globalThis);
  set("document", { baseURI: new URL("index.html", folder).href, getElementById: (id) => boxes[id] });
  set("fetch", async (u) => {
    const url = new URL(u, folder);
    fetched.push(fromRoot(url));
    return broken && url.href.endsWith(broken) ? new Response("", { status: 404 }) : new Response(await Deno.readTextFile(url));
  });
  set("MathJax", { tex2svg: () => { if (labelsFail) throw new Error("no maths"); return { querySelectorAll: () => [{}] }; } });
  set("XMLSerializer", class { serializeToString() { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -700 900 900"><path d="M 0 0 L 900 0"/></svg>'; } });
  try {
    const here = script.replace(/(from |import\()"(\.[^"]+)"/g, (_, k, spec) => `${k}"${new URL(spec, folder).href}"`);
    await import(`data:text/javascript;charset=utf-8,${encodeURIComponent(`${here}\n// ${broken} ${noMaths}`)}`);
  } finally {
    for (const [k, d] of Object.entries(had)) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k];
  }
  return { ripple: boxes["ripple-drawing"], serial: boxes["serial-drawing"], fetched };
}

const ran = await runPage();

Deno.test("page: unlisted. The tools metadata marks it noindex, and neither the navbar nor the tool list names it", async () => {
  assert(/include-in-header:[\s\S]*noindex\.html/.test(await read(new URL("tools/_metadata.yml", root))), "tools/_metadata.yml loads noindex.html");
  assert(!/include-in-header/.test(page), "the page keeps that list");
  assert(quarto.includes('"tools/logic/*/index.qmd"'), "the page is rendered");
  assert(!/href: .*adder-flagship/.test(quarto), "no navbar link");
});

Deno.test("page: every file it fetches or imports exists and is published", async () => {
  const imported = [...script.matchAll(/(?:from |import\()"(\.[^"]+)"/g)].map((m) => fromRoot(new URL(m[1], folder)));
  const examples = ran.fetched.filter((p) => p.includes("/adder-flagship/"));
  equal(examples.sort(), ["ripple-carry-adder-4.json", "serial-adder.fsm-layout.json", "serial-adder.fsm.json"].map((n) => `tools/logic/adder-flagship/examples/${n}`), "example files");
  for (const p of [...imported, ...ran.fetched]) {
    await Deno.stat(new URL(p, root));
    assert(published(p), `${p} matches no resource glob in _quarto.yml`);
  }
});

Deno.test("page: the ripple-carry adder is drawn", () => {
  const svg = ran.ripple.innerHTML;
  assert(svg.startsWith("<svg "), `an SVG: ${svg.slice(0, 80)}${ran.ripple.textContent}`);
  assert(!/<title|<metadata/.test(svg), "no title (a browser tooltip) and no file inside");
});

Deno.test("page: the state machine is drawn with its side file, so the outer self-loops keep their corners", () => {
  const svg = ran.serial.innerHTML, d = (doc, id) => `d="${geometry(doc).get(id).path}"`;
  const placed = readAny(machine, side), automatic = fromFsm(JSON.parse(machine));
  for (const id of ["a2", "a6"]) {
    assert(svg.includes(d(placed, id)), `${id} follows the side file`);
    assert(d(placed, id) !== d(automatic, id), `${id} differs from the automatic layout`);
  }
  equal((svg.match(/fsm-tex/g) ?? []).length, placed.arcs.length + 2 * placed.states.length, "typeset labels");
  assert(!/<text/.test(svg), "no untypeset label");
});

Deno.test("page: each figure says Loading until its drawing or its error message replaces it", () => {
  const boxes = { "ripple-drawing": {}, "serial-drawing": {} };
  const waiting = /<script>\n([\s\S]*?)<\/script>\n<script type="module">/.exec(page)[1];   // a plain script, so it runs before the module's imports load
  new Function("document", waiting)({ getElementById: (id) => boxes[id] });
  equal(boxes, { "ripple-drawing": { textContent: "Loading" }, "serial-drawing": { textContent: "Loading" } }, "both boxes");
  assert(/box\.innerHTML = /.test(script) && /box\.textContent = /.test(script), "the drawing and the message each replace the whole box");
});

Deno.test("page: a file that does not load leaves a message in its own figure and the other figure drawn", async () => {
  const r = await runPage({ broken: "ripple-carry-adder-4.json" });
  assert(/^Not drawn: .*ripple-carry-adder-4\.json.*404/.test(r.ripple.textContent), r.ripple.textContent);
  equal(r.ripple.attrs.role, "alert", "the message is announced");
  assert(r.serial.innerHTML.startsWith("<svg "), "the state machine");
});

Deno.test("page: with no typeset labels nothing is drawn. The state machine's plain labels leave out the output S", async () => {
  const r = await runPage({ noMaths: true });
  for (const box of [r.ripple, r.serial]) equal([box.innerHTML, /^Not drawn: /.test(box.textContent)], ["", true], box.textContent);
});

Deno.test("page: both drawings are numbered Quarto figures, which puts them on the light plate in dark mode, and have alt text", () => {
  for (const [fig, id] of [["fig-ripple", "ripple-drawing"], ["fig-serial", "serial-drawing"]]) {
    const block = new RegExp(`::: \\{#${fig}\\}\\n([\\s\\S]*?)\\n:::`).exec(page)?.[1] ?? "";
    assert(new RegExp(`id="${id}" role="img" aria-label="[^"]{80,}"`).test(block), `${id} in ${fig}`);
  }
});

Deno.test("page: imports other tools only through their src/index.js", () => {
  for (const [, spec] of script.matchAll(/(?:from |import\()"(\.[^"]+)"/g)) assert(/^\.\.\/\.\.\/[a-z-]+\/src\/index\.js$/.test(spec), spec);
});

Deno.test("page: no TeX in the text. It would load the site's CHTML MathJax, which cannot typeset the drawings", () => {
  assert(!/\$|\\\(|\\\[/.test(prose), "no maths delimiters");
});

Deno.test("page: says how to read the serial adder, and what it says fits the machine", () => {
  const fsm = JSON.parse(machine);
  equal([fsm.kind, fsm.reset], ["mealy", "Carry0"], "machine");
  for (const words of [/Mealy/, /least significant bit first/i, /before each clock edge/, /state after the fourth clock edge, not a sum bit/, /added into the next sum/, /Carry0/]) assert(words.test(prose), `${words}`);
});
