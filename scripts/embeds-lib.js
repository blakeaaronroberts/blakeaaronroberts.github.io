// Curated embeds: each embeds/<id>/embed.json is built into <output>/embeds/<id>/, a folder that holds only the chosen
// modules' files, the shared code they import and the starting content, with a page that has no site navbar, footer or
// links. The theme and fonts are copied from a rendered tool page. No dependency (Quarto's Deno). See embeds/README.md.

/** Modules a manifest may name, and each one's folder. */
export const MODULES = { "truth-table": "tools/logic/truth-table", kmap: "tools/logic/kmap", solver: "tools/logic/solver", analyze: "tools/logic/analyze", "schematic-editor": "tools/schematic-editor", timing: "tools/timing", simulator: "tools/simulator", "block-diagram": "tools/block-diagram", "number-systems": "tools/logic/number-systems", "function-lab": "tools/logic/function-lab" };
/** The format each one loads. */
export const READS = { "truth-table": "function", kmap: "function", solver: "function", analyze: "circuit", "schematic-editor": "circuit", timing: "wavedrom", simulator: "circuit", "block-diagram": "block-diagram", "number-systems": undefined, "function-lab": "function" };
/** Whose page lists a module's stylesheets, where that is not its own folder. */
const PAGES = { timing: "tools/timing-diagram" };
/** Folders a module fetches from at run time, by an address the page gives it. */
const ASSETS = { "function-lab": ["tools/schematic-editor/symbol-pack/"], analyze: ["tools/shared/src/logic/model/examples/"], "schematic-editor": ["tools/schematic-editor/symbol-pack/", "tools/schematic-editor/examples/"] };
/** The two editors fill the space they are given; the others grow with what they show. */
const EDITORS = ["schematic-editor", "timing", "block-diagram"];

/** Fetched by the modules at run time by an address the page gives them, so no import names it. */
const SCHEMA = "tools/shared/src/logic/model/schema/function.schema.json";
const IMPORTS = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|new URL\(\s*)["'](\.{1,2}\/[^"']+\.(?:m?js|json|css))["']/g;

const url = (root, path) => new URL(path, root);
const dirOf = (path) => path.slice(0, path.lastIndexOf("/") + 1);
/** `spec` resolved against the file `from`, both as paths under the repository. */
const resolve = (from, spec) => new URL(spec, `file:///r/${from}`).pathname.slice("/r/".length);

/** Every file `entries` need: themselves and what they import, followed all the way. Paths under the repository. */
export async function filesFor(root, entries) {
  const seen = new Set(), todo = [...entries];
  while (todo.length) {
    const path = todo.pop();
    if (seen.has(path)) continue;
    seen.add(path);
    if (!/\.m?js$/.test(path)) continue;
    let source;
    try { source = await Deno.readTextFile(url(root, path)); }
    catch (e) {
      // The pinned SystemVerilog import names an engine loader for Node only; the site does not carry it.
      if (!(e instanceof Deno.errors.NotFound) || !path.startsWith("tools/shared/src/sv/")) throw e;
      seen.delete(path);
      continue;
    }
    const code = source.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    for (const m of code.matchAll(IMPORTS)) todo.push(resolve(path, m[1]));
  }
  return [...seen].sort();
}

/** What is wrong with a manifest, as sentences (empty when it can be built). */
export function manifestProblems(m, folder) {
  const out = [];
  if (m.id !== folder) out.push(`id "${m.id}" is not the folder's name "${folder}"`);
  if (typeof m.title !== "string" || !m.title.trim()) out.push("title is missing");
  if (!Array.isArray(m.modules) || !m.modules.length) out.push("modules is not a list of modules");
  else for (const x of m.modules) if (!MODULES[x]) out.push(`module "${x}" cannot be embedded (${Object.keys(MODULES).join(", ")})`);
  if (m.features !== undefined && !Array.isArray(m.features)) out.push("features is not a list");
  const read = Array.isArray(m.modules) ? m.modules.map((x) => READS[x]) : [];
  if (m.start && (!read.includes(m.start.format) || !/^[\w.-]+$/.test(m.start.file ?? ""))) out.push("start needs a format one of its modules reads, and a file beside the manifest");
  // The analyzer's SystemVerilog input needs the synthesis engine, which an embed does not carry; the editors draw all their controls.
  if (m.modules?.includes?.("analyze") && (!Array.isArray(m.features) || m.features.includes("analyze.sv"))) out.push("with analyze, list the features, without \"analyze.sv\"");
  if (m.height !== undefined && !(Number.isFinite(m.height) && m.height > 0)) out.push("height is a number of pixels");
  if (m.keep !== undefined && !["tab", "none"].includes(m.keep)) out.push("keep is \"tab\" or \"none\"");
  return out;
}

/** The stylesheets a module's own page lists in its front matter. */
async function stylesOf(root, folder) {
  const head = (await Deno.readTextFile(url(root, `${folder}/index.qmd`))).split(/^---\s*$/m)[1] ?? "";
  const list = /^css:\s*\n((?:\s+-\s+\S+\s*\n)+)/m.exec(head)?.[1] ?? "";
  return [...list.matchAll(/-\s+(\S+)/g)].map((m) => resolve(`${folder}/index.qmd`, m[1]));
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The embed's page. `theme` is { light, dark, fonts }: file names beside the page, and font stylesheet addresses. */
export function pageFor(m, styles, theme) {
  const config = JSON.stringify({ ...m, schema: `./${SCHEMA}` }).replace(/</g, "\\u003c");
  const modules = JSON.stringify(m.modules.map((x) => ({ id: x, reads: READS[x], editor: EDITORS.includes(x) })));
  const imports = m.modules.map((x, i) => `  import { mount as mount${i} } from "./${MODULES[x]}/src/index.js";`).join("\n");
  return `<!doctype html>
<html lang="en" class="ts-embed">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(m.title)}</title>
${theme.fonts.map((href) => `<link rel="stylesheet" href="${esc(href)}">`).join("\n")}
<link rel="stylesheet" href="${theme.light}">
<link rel="stylesheet" href="${theme.dark}" media="(prefers-color-scheme: dark)">
${styles.map((s) => `<link rel="stylesheet" href="./${s}">`).join("\n")}
<style>
  body { margin: 0; }
  .em-bar { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .4rem .75rem; border-bottom: 1px solid var(--role-rule); background: var(--role-surface); }
  .em-bar h1 { margin: 0; font-size: .95rem; border: 0; }
</style>
</head>
<body class="quarto-light">
<div data-embed-root>
<div class="em-bar"><h1>${esc(m.title)}</h1></div>
<noscript><p>This page needs JavaScript.</p></noscript>
</div>
<script type="module">
${imports}
  import { startEmbed } from "./tools/shared/src/embed.js";
  const config = ${config};
  if (matchMedia("(prefers-color-scheme: dark)").matches) document.body.className = "quarto-dark";
  const root = document.querySelector("[data-embed-root]");
  const start = config.start ? await (await fetch("./" + config.start.file)).text() : null;
  // The embed's own storage, never the full tool's: edits last until the tab closes.
  const key = "embed/" + config.id;
  const keeps = config.keep !== "none" && config.editable !== false;
  const kept = () => { try { return keeps ? sessionStorage.getItem(key) : null; } catch { return null; } };
  const keep = (text) => { try { if (keeps) sessionStorage.setItem(key, text); } catch { /* storage unavailable */ } };
  // What each module is mounted with: its own storage, and the files this folder carries.
  const options = (id) => ({
    "function-lab": { embedded: true, storage: key + "/function-lab/" },
    analyze: { examples: "./tools/shared/src/logic/model/examples/" },
    "schematic-editor": { storage: key + "/schematic/", pack: "./tools/schematic-editor/symbol-pack/", migrate: false },
    timing: { storage: key + "/timing/", editorKey: key + "/schematic/autosave" },
    simulator: { embedded: true, storage: key + "/simulator/" },
    "block-diagram": { embedded: true, storage: key + "/block-diagram/" },
  })[id] ?? {};
  const tools = [], modules = ${modules}, format = config.start?.format;
  for (const [i, mount] of [${m.modules.map((_, i) => `mount${i}`).join(", ")}].entries()) {
    const { id, reads, editor } = modules[i];
    const host = root.appendChild(document.createElement("div"));
    // An editor lays itself over the window; the transform keeps it inside this box, under the bar with Reset.
    if (editor) { host.className = "fe-mount"; Object.assign(host.style, { position: "relative", transform: "translateZ(0)", overflow: "hidden", height: (config.height ?? 640) - 48 + "px" }); }
    host.inert = config.editable === false;
    // The Schematic Editor opens the starting file itself, so it does not ask how to start a figure.
    const opens = id === "schematic-editor" && format === "circuit" ? { open: "./" + config.start.file } : {};
    tools.push({ reads, tool: await mount(host, { features: config.features, links: false, schemaUrl: config.schema, ...options(id), ...opens }) });
  }
  const show = (format, text, except) => { for (const t of tools) if (t.tool !== except && t.reads === format && text) t.tool.load(format, text); };
  show(format, kept() ?? start);
  // The modules stay in step: what one writes, those that read it are given.
  for (const { tool } of tools) tool.on("change", (change) => { if (change.format === format) keep(change.text); show(change.format, change.text, tool); });
  if (start && config.editable !== false) {
    const reset = Object.assign(document.createElement("button"), { type: "button", className: "btn btn-sm fe-btn", textContent: "Reset" });
    reset.addEventListener("click", () => { try { sessionStorage.removeItem(key); } catch { /* storage unavailable */ } show(format, start); });
    root.querySelector(".em-bar").append(reset);
  }
  startEmbed(config.id, { always: true });
</script>
</body>
</html>
`;
}

/** The theme and font stylesheets of a rendered tool page. Null when no rendered page carries them (a partial render). */
async function themeOf(out) {
  for (const page of ["tools/logic/kmap/", "tools/logic/truth-table/", "tools/logic/solver/", "tools/logic/analyze/"]) {
    let html;
    try { html = await Deno.readTextFile(`${out}/${page}index.html`); } catch (e) { if (e instanceof Deno.errors.NotFound) continue; throw e; }
    const links = [...html.matchAll(/<link\b[^>]*>/g)].map((m) => m[0]);
    const attr = (tag, name) => new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1];
    const bootstrap = (mode) => {
      const tag = links.find((l) => attr(l, "id") === "quarto-bootstrap" && attr(l, "data-mode") === mode && (mode === "light" || /quarto-color-alternate/.test(l)));
      return tag ? `${out}/${resolve(`${page}index.html`, attr(tag, "href"))}` : null;
    };
    const light = bootstrap("light"), dark = bootstrap("dark");
    if (!light || !dark) continue;
    const fonts = [...new Set(links.filter((l) => /fonts\.googleapis\.com\/css/.test(l)).map((l) => attr(l, "href").replace(/&amp;/g, "&")))];
    return { light, dark, fonts };
  }
  return null;
}

async function copyFolder(from, to) {
  await Deno.mkdir(to, { recursive: true });
  for await (const e of Deno.readDir(from)) {
    if (e.isDirectory) await copyFolder(new URL(`${e.name}/`, from), `${to}${e.name}/`);
    else await Deno.writeFile(`${to}${e.name}`, await Deno.readFile(new URL(e.name, from)));
  }
}

/** Build every manifest under `root`/embeds into `out`/embeds. Returns the ids built. */
export async function buildEmbeds(root, out) {
  const built = [];
  const folders = [];
  try { for await (const e of Deno.readDir(url(root, "embeds/"))) if (e.isDirectory) folders.push(e.name); }
  catch (e) { if (e instanceof Deno.errors.NotFound) return built; throw e; }
  if (!folders.length) return built;
  const theme = await themeOf(out);
  if (!theme) { console.warn("embeds: skipped, no rendered tool page to take the theme from (partial render); run a full render"); return built; }
  await Deno.remove(`${out}/embeds`, { recursive: true }).catch(() => {});
  for (const folder of folders.sort()) {
    const m = JSON.parse(await Deno.readTextFile(url(root, `embeds/${folder}/embed.json`)));
    const problems = manifestProblems(m, folder);
    if (problems.length) throw new Error(`embeds/${folder}/embed.json: ${problems.join("; ")}`);
    const styles = [...new Set((await Promise.all(m.modules.map((x) => stylesOf(root, PAGES[x] ?? MODULES[x])))).flat())];
    const files = await filesFor(root, [...m.modules.map((x) => `${MODULES[x]}/src/index.js`), "tools/shared/src/embed.js", SCHEMA, ...styles]);
    const dir = `${out}/embeds/${folder}`;
    for (const f of files) {
      await Deno.mkdir(`${dir}/${dirOf(f)}`, { recursive: true });
      await Deno.writeFile(`${dir}/${f}`, await Deno.readFile(url(root, f)));
    }
    await Deno.mkdir(dir, { recursive: true });
    for (const folder of m.modules.flatMap((x) => ASSETS[x] ?? [])) await copyFolder(url(root, folder), `${dir}/${folder}`);
    await Deno.copyFile(theme.light, `${dir}/theme-light.css`);
    await Deno.copyFile(theme.dark, `${dir}/theme-dark.css`);
    if (m.start) await Deno.writeFile(`${dir}/${m.start.file}`, await Deno.readFile(url(root, `embeds/${folder}/${m.start.file}`)));
    const page = pageFor(m, styles, { light: "theme-light.css", dark: "theme-dark.css", fonts: theme.fonts });
    if (/<a\s[^>]*href=/i.test(page)) throw new Error(`embeds/${folder}: the page has a link`);
    await Deno.writeTextFile(`${dir}/index.html`, page);
    built.push(folder);
  }
  return built;
}
