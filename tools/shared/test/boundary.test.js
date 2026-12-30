// R1, W2: tools are modules. A module is a folder under tools/ or tools/logic/ with a src/ folder. Its source imports only
// its own folder, tools/shared/, and another module's src/index.js. tools/shared/src imports nothing outside tools/shared/.
// Also: each module's index.js offers the shared mount interface, and the shared event bus behaves.
// Run: quarto run tools/shared/test/run.js (moved here from tools/figure-editor/test in W2, and widened to every module).

import { emitter, EVENTS } from "../src/tool.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const assertEquals = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const assertThrows = (fn, re) => { try { fn(); } catch (e) { assert(re.test(e.message), `threw "${e.message}", expected ${re}`); return; } throw new Error("did not throw"); };

const tools = new URL("../../", import.meta.url);
/** Modules the mount test skips. logic/requirements is a library with no page. logic/number-systems has a mount now and is still listed. */
const NO_MOUNT = ["logic/number-systems", "logic/requirements"];

async function isDir(url) { try { return (await Deno.stat(url)).isDirectory; } catch { return false; } }

/** Every module folder, as a path under tools/ ("timing", "logic/kmap"). */
async function modules() {
  const out = [];
  for (const parent of ["", "logic/"]) {
    for await (const e of Deno.readDir(new URL(parent || ".", tools))) {
      const name = `${parent}${e.name}`;
      if (e.isDirectory && name !== "shared" && await isDir(new URL(`${name}/src/`, tools))) out.push(name);
    }
  }
  return out.sort();
}

/** Every .js and .mjs file under a folder, recursively, as URLs. */
async function sources(dir) {
  const out = [];
  for await (const e of Deno.readDir(dir)) {
    const u = new URL(e.name + (e.isDirectory ? "/" : ""), dir);
    if (e.isDirectory) out.push(...await sources(u));
    else if (/\.m?js$/.test(e.name)) out.push(u);
  }
  return out;
}

/** The relative imports in a file, each resolved to a path. Comment lines (usage examples) are skipped. */
async function importsOf(file) {
  const text = (await Deno.readTextFile(file)).split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
  const out = [];
  for (const m of text.matchAll(/(?:import|export)[^"'`;]*?from\s*["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g)) {
    const spec = m[1] ?? m[2];
    if (spec.startsWith(".")) out.push({ spec, target: new URL(spec, file).pathname });
  }
  return out;
}

const rel = (u) => decodeURIComponent(u.pathname ?? u).replace(/^.*\/tools\//, "tools/");

Deno.test("the module folders are the ones this test knows", async () => {
  assertEquals(await modules(), ["block-diagram", "doc-generator", "figure-editor", "fsm-editor", "interface-definition", "logic/adder-delay", "logic/analyze", "logic/function-lab", "logic/kmap", "logic/number-systems", "logic/requirements", "logic/setup-hold", "logic/solver", "logic/truth-table", "md-to-latex", "requirements", "schematic-editor", "simulator", "slides", "timing"]);
});

Deno.test("no module imports another module's internals: only its own folder, tools/shared/, or another module's src/index.js", async () => {
  const mods = await modules(), bad = [];
  for (const mod of mods) {
    for (const file of await sources(new URL(`${mod}/src/`, tools))) {
      for (const { spec, target } of await importsOf(file)) {
        const own = target.includes(`/tools/${mod}/`), shared = target.includes("/tools/shared/");
        const viaIndex = mods.some((m) => m !== mod && target.endsWith(`/tools/${m}/src/index.js`));
        if (!own && !shared && !viaIndex) bad.push(`${rel(file)} imports ${spec}`);
      }
    }
  }
  assertEquals(bad, []);
});

Deno.test("tools/shared/src imports nothing outside tools/shared/", async () => {
  const bad = [];
  for (const file of await sources(new URL("shared/src/", tools))) {
    for (const { spec, target } of await importsOf(file)) if (!target.includes("/tools/shared/")) bad.push(`${rel(file)} imports ${spec}`);
  }
  assertEquals(bad, []);
});

Deno.test("each module has an index.js that exports mount and meta, and loads its page code on demand", async () => {
  for (const mod of await modules()) {
    if (NO_MOUNT.includes(mod)) continue;
    const text = await Deno.readTextFile(new URL(`${mod}/src/index.js`, tools));
    assert(/export (async )?function mount\(/.test(text), `${mod}/src/index.js exports mount`);
    assert(/export const meta = /.test(text), `${mod}/src/index.js exports meta`);
    assert(!/^import [^;]*from "\.\/app\.js"/m.test(text), `${mod}/src/index.js imports app.js only inside mount, so its exports stay DOM-free`);
  }
});

Deno.test("the event bus: known events only, on and off, a throwing handler does not stop the others", () => {
  const bus = emitter(), seen = [];
  const off = bus.on("change", (p) => seen.push(["a", p.format]));
  bus.on("change", () => { throw new Error("boom"); });
  bus.on("change", (p) => seen.push(["c", p.format]));
  const quiet = console.error; console.error = () => {};
  bus.emit("change", { format: "circuit" });
  off();
  bus.emit("change", { format: "wavedrom" });
  console.error = quiet;
  assertEquals(seen, [["a", "circuit"], ["c", "circuit"], ["c", "wavedrom"]]);
  assertThrows(() => bus.on("chnage", () => {}), /unknown event/);
  assertEquals(EVENTS, ["change", "status", "frame", "levels", "nodes", "selection"]);
});

// E2.2: the shared component sheet and the specimen page. The specimen is a page that reads shared/ui.css and shared/src; it has no
// src/ folder, so it is not a module (the first test above would otherwise list it).
Deno.test("the specimen page is a page, not a module, and the shared sheet and helpers are plain files", async () => {
  assert(!(await isDir(new URL("specimen/src/", tools))), "tools/specimen has no src/ folder");
  assert((await Deno.readTextFile(new URL("specimen/index.qmd", tools))).includes("../shared/ui.css"), "the specimen loads shared/ui.css");
  for (const f of ["icons.js", "range.js", "frame.js"]) assertEquals(await importsOf(new URL(`shared/src/${f}`, tools)), [], `${f} imports nothing`);
});

Deno.test("tools/shared/ui.css uses roles and tokens only: no literal colour, font family or shadow", async () => {
  const css = (await Deno.readTextFile(new URL("shared/ui.css", tools))).replace(/\/\*[\s\S]*?\*\//g, "");
  assert(!/#[0-9a-fA-F]{3,8}\b/.test(css), "no hex colour");
  assert(!/\b(rgb|rgba|hsl|hsla)\(/.test(css), "no rgb or hsl colour");
  assert(!/text-shadow|drop-shadow/.test(css) && !/box-shadow:(?! var\(--ui-shadow-float\))/.test(css), "no shadow but the one token");
  assert(!/font(-family)?:[^;]*["']/.test(css), "no named font");
  const names = new Set([...css.matchAll(/var\(--([a-z0-9-]+)/g)].map((m) => m[1]));
  const bad = [...names].filter((n) => n !== "p" && !/^(role|plate|ui)-/.test(n));
  assertEquals(bad, [], "custom properties used");
});

// M2.1: the shared slide pieces stand alone, and the layout geometry is defined once.
Deno.test("slide-layout.js, figure-ref.js and svg-png.js import nothing, and the 73 layouts are defined in one place", async () => {
  for (const f of ["slide-layout.js", "figure-ref.js", "svg-png.js"]) assertEquals(await importsOf(new URL(`shared/src/${f}`, tools)), [], `${f} imports nothing`);
  const defining = [];
  for (const mod of await modules()) {
    for (const file of await sources(new URL(`${mod}/src/`, tools))) if (/^export const MIX_KINDS\b/m.test(await Deno.readTextFile(file))) defining.push(rel(file));
  }
  assertEquals(defining, [], "no module defines the mix layouts itself");
  assert(/^export const MIX_KINDS\b/m.test(await Deno.readTextFile(new URL("shared/src/slide-layout.js", tools))), "shared holds them");
});

Deno.test("the Slides page reads no other module's storage or internals (it may import only tools/shared and index.js files)", async () => {
  const bad = [];
  for (const file of await sources(new URL("slides/src/", tools))) {
    for (const { spec, target } of await importsOf(file)) if (!target.includes("/tools/slides/") && !target.includes("/tools/shared/") && !target.endsWith("/src/index.js")) bad.push(`${rel(file)} imports ${spec}`);
    const text = await Deno.readTextFile(file);
    for (const m of text.matchAll(/(?:localStorage|sessionStorage)\.\w+\(\s*["'`]([^"'`]+)/g)) if (!/^(slides|marp)/i.test(m[1]) && !/DRAFT/.test(m[1])) bad.push(`${rel(file)} reads storage key ${m[1]}`);
  }
  assertEquals(bad, []);
});
