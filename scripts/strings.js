// Strings documents (STR1). <module folder>/strings.md is the editable copy of a module's strings.js.
//   quarto run scripts/strings.js            print changed keys, old and new
//   quarto run scripts/strings.js --write    builder: refresh documents and state from code, keep pending edits
//   quarto run scripts/strings.js --accept   after edits are applied and tests pass: record state
//   quarto run scripts/strings.js --migrate  move the central strings/ files into the module folders
// Modules are folders under tools/ or assets/js/ (toys) holding strings.json, plus any still listed in strings/manifest.json.
// See scripts/README.strings.md.

const EMAIL = new RegExp("[\\w.+-]+" + String.fromCharCode(64) + "[\\w-]+\\.[A-Za-z]{2,}");
const PHONE = /(?<![\w.])(\+?1[-. ])?(\(\d{3}\) ?|\d{3}[-. ])\d{3}[-. ]\d{4}(?![\w])/;

const read = async (p) => { try { return await Deno.readTextFile(p); } catch (e) { if (e instanceof Deno.errors.NotFound) return null; throw e; } };
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
const fileUrl = (p) => new URL("file:///" + p.replace(/\\/g, "/").replace(/^\//, "").split("/").map((s, i) => (i === 0 && /^[A-Za-z]:$/.test(s) ? s : encodeURIComponent(s))).join("/")).href;
const json = async (p) => {
  try { return JSON.parse((await read(p)) ?? "{}"); } catch (e) { throw new Error(`${p}: ${e.message}`); }
};

// ---- where the files are ----
const FILES = ["strings.md", "strings.json", "strings.state.json"];
export const moduleFiles = (folder) => FILES.map((f) => `${folder}/${f}`);

async function walk(root, dir, out) {
  try {
    for await (const e of Deno.readDir(`${root}/${dir}`)) {
      if (e.isDirectory && e.name !== "node_modules") await walk(root, `${dir}/${e.name}`, out);
      else if (e.isFile && FILES.includes(e.name)) out.push(`${dir}/${e.name}`);
    }
  } catch (e) { if (!(e instanceof Deno.errors.NotFound)) throw e; }
  return out;
}

const ROOTS = ["tools", "assets/js"];
async function moduleTree(root) {
  const out = [];
  for (const dir of ROOTS) await walk(root, dir, out);
  return out;
}

const central = (root) => json(`${root}/strings/manifest.json`);

// Every module, by name: paths are relative to root.
async function modules(root) {
  const out = new Map();
  const add = (name, m) => {
    if (out.has(name)) throw new Error(`module ${name} is configured twice (${out.get(name).doc} and ${m.doc})`);
    out.set(name, m);
  };
  for (const [name, entry] of Object.entries(await central(root))) {
    add(name, { ...entry, doc: `strings/${name}.md`, state: `strings/.state/${name}.json` });
  }
  for (const file of (await moduleTree(root)).filter((f) => f.endsWith("/strings.json")).sort()) {
    const folder = file.slice(0, file.lastIndexOf("/"));
    const config = await json(`${root}/${file}`);
    // A toy is flat: strings.js sits in its folder, and the literal check covers that whole folder.
    const toy = folder.startsWith("assets/");
    add(config.name ?? folder.slice(folder.lastIndexOf("/") + 1), {
      ...config, ...(toy ? { src: folder } : {}), path: `${folder}/${config.path ?? (toy ? "strings.js" : "src/strings.js")}`, doc: `${folder}/strings.md`, state: `${folder}/strings.state.json`,
    });
  }
  return out;
}

// ---- code side ----
function flatten(value, key, out) {
  if (typeof value === "string") {
    if (out.has(key)) throw new Error(`duplicate key ${key}`);
    out.set(key, value.replace(/\r\n/g, "\n"));
  } else if (typeof value === "function") throw new Error(`${key} is a function; make it a template with {name} slots`);
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) flatten(v, `${key}.${k}`, out);
}

async function fromCode(root, entry) {
  const file = `${root}/${entry.path}`;
  const stamp = await sha(await Deno.readTextFile(file)); // a changed file is re-imported
  const mod = await import(`${fileUrl(file)}?v=${stamp}`);
  const out = new Map();
  for (const name of entry.exports) {
    if (!(name in mod)) throw new Error(`${entry.path} has no export ${name}`);
    flatten(mod[name], name, out);
  }
  return out;
}

// ---- document side ----
const escape = (s) => s.replace(/\\/g, "\\\\")
  .replace(/^\s+|\s+$/g, (w) => w.replace(/ /g, "\\s").replace(/\n/g, "\\n").replace(/\t/g, "\\t"))
  .replace(/^#/gm, "\\#");
const unescape = (s) => s.replace(/\\([\\snt#])/g, (m, c) => ({ "\\": "\\", s: " ", n: "\n", t: "\t", "#": "#" })[c]);

export function format(name, strings) {
  let out = `# ${name}\n`, group = null;
  for (const [key, text] of strings) {
    const g = key.split(".")[0];
    if (g !== group) { group = g; out += `\n## ${g}\n`; }
    out += `\n### \`${key}\`\n${escape(text)}\n`;
  }
  return out;
}

export function parse(md) {
  const out = new Map(), twice = [];
  let key = null, body = [];
  const close = () => {
    if (key === null) return;
    if (out.has(key)) twice.push(key);
    out.set(key, unescape(body.join("\n").trim()));
    key = null;
  };
  for (const line of md.replace(/^﻿/, "").replace(/\r\n/g, "\n").split("\n")) {
    const h = /^###\s+`(.+)`\s*$/.exec(line);
    if (h) { close(); key = h[1]; body = []; } else if (/^##?\s/.test(line)) close(); else body.push(line);
  }
  close();
  return { strings: out, twice };
}

// ---- compare ----
const slots = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join(" ");

async function inspectModule(root, name, entry) {
  const code = await fromCode(root, entry);
  const md = await read(`${root}/${entry.doc}`);
  const { strings: doc, twice } = parse(md ?? "");
  const state = await json(`${root}/${entry.state}`);
  const changes = [], rejected = twice.map((k) => `${name}: key repeated in document: ${k}`);
  for (const key of new Set([...code.keys(), ...doc.keys(), ...Object.keys(state)])) {
    const c = code.get(key), d = doc.get(key), s = state[key];
    const ch = c === undefined ? null : await sha(c), dh = d === undefined ? null : await sha(d);
    const add = (kind) => changes.push({ key, kind, code: c, doc: d });
    if (c === undefined) {
      if (s === undefined) rejected.push(`${name}: key added in document: ${key}`);
      else add(d === undefined || dh === s ? "removed" : "conflict");
    } else if (d === undefined) {
      if (s === undefined) add("added");
      else rejected.push(`${name}: key deleted from document: ${key}`);
    } else if (c !== d) {
      if (ch === s) add("edited");
      else add(dh === s ? "code" : "conflict");
    }
  }
  return { name, entry, code, doc, state, changes, rejected };
}

export async function inspect(root) {
  const out = [];
  for (const [name, entry] of await modules(root)) out.push(await inspectModule(root, name, entry));
  return out;
}

async function record(root, m, doc, state) {
  const stateFile = `${root}/${m.entry.state}`;
  await Deno.mkdir(stateFile.slice(0, stateFile.lastIndexOf("/")), { recursive: true });
  if (doc !== null) await Deno.writeTextFile(`${root}/${m.entry.doc}`, doc);
  const sorted = Object.fromEntries(Object.keys(state).sort().map((k) => [k, state[k]]));
  await Deno.writeTextFile(stateFile, JSON.stringify(sorted, null, 1) + "\n");
}

const show = (v) => (v === undefined ? "(none)" : JSON.stringify(v));
function describe(name, { key, kind, code, doc }) {
  if (kind === "edited") {
    const warn = slots(code) === slots(doc) ? "" : "\n  WARNING: {slots} differ";
    return `${name} ${key}: edited in document\n  old: ${show(code)}\n  new: ${show(doc)}${warn.replace("{slots}", "slots")}`;
  }
  if (kind === "conflict") return `${name} ${key}: CONFLICT, ask Blake\n  code: ${show(code)}\n  document: ${show(doc)}`;
  return `${name} ${key}: ${kind === "code" ? "changed in code" : kind + " in code"} (run --write)\n  old: ${show(doc)}\n  new: ${show(code)}`;
}

export async function run(root, mode) {
  const lines = [];
  let ok = true;
  for (const m of await inspect(root)) {
    lines.push(...m.rejected);
    if (m.rejected.length) { ok = false; lines.push(`${m.name}: not written; restore the keys first`); continue; }
    const by = new Map(m.changes.map((c) => [c.key, c]));
    const state = { ...m.state };
    if (mode === "write") {
      const doc = new Map();
      for (const [key, text] of m.code) {
        const kind = by.get(key)?.kind;
        if (kind === "edited" || kind === "conflict") doc.set(key, m.doc.get(key));
        else { doc.set(key, text); state[key] = await sha(text); }
      }
      for (const { key, kind } of m.changes) {
        if (kind === "removed") delete state[key];
        if (kind === "conflict" && !m.code.has(key)) doc.set(key, m.doc.get(key));
      }
      await record(root, m, format(m.name, doc), state);
      for (const c of m.changes) {
        if (c.kind === "conflict") { ok = false; lines.push(describe(m.name, c)); }
      }
    } else if (mode === "accept") {
      for (const [key, text] of m.code) if (!by.has(key)) state[key] = await sha(text);
      await record(root, m, null, state);
      if (m.changes.length) ok = false;
      lines.push(...m.changes.map((c) => "not accepted: " + describe(m.name, c)));
    } else lines.push(...m.changes.map((c) => describe(m.name, c)));
  }
  return { ok, text: lines.join("\n") || (mode ? "done" : "no changes") };
}

// ---- migrate ----
const exists = async (p) => { try { await Deno.stat(p); return true; } catch (e) { if (e instanceof Deno.errors.NotFound) return false; throw e; } };

// Moves each central entry's document and state into its module folder. Checks every target first.
export async function migrate(root) {
  const plan = [], folders = new Set();
  for (const [name, { path, exports, allow }] of Object.entries(await central(root))) {
    const folder = path.endsWith("/src/strings.js") ? path.slice(0, -"/src/strings.js".length) : path.slice(0, path.lastIndexOf("/"));
    if (!folder.startsWith("tools/")) throw new Error(`${name}: ${path} is not under tools/`);
    if (folders.has(folder)) throw new Error(`${name}: two modules share ${folder}`);
    folders.add(folder);
    for (const file of moduleFiles(folder)) if (await exists(`${root}/${file}`)) throw new Error(`${file} already exists; nothing moved`);
    const inside = path.slice(folder.length + 1);
    const config = {
      ...(folder.endsWith(`/${name}`) ? {} : { name }),
      ...(inside === "src/strings.js" ? {} : { path: inside }),
      exports, allow: allow ?? [],
    };
    plan.push({ name, folder, config });
  }
  for (const { name, folder, config } of plan) {
    for (const [from, to] of [[`strings/${name}.md`, "strings.md"], [`strings/.state/${name}.json`, "strings.state.json"]]) {
      if (await exists(`${root}/${from}`)) await Deno.rename(`${root}/${from}`, `${root}/${folder}/${to}`);
    }
    await Deno.writeTextFile(`${root}/${folder}/strings.json`, JSON.stringify(config) + "\n");
  }
  if (plan.length) {
    await Deno.remove(`${root}/strings/manifest.json`);
    try { await Deno.remove(`${root}/strings/.state`); } catch { /* absent, or holds files the manifest does not list */ }
  }
  return plan.map((p) => `${p.name} -> ${p.folder}`);
}

// ---- agreement ----
// String literals put straight on screen. A pattern check: strings built another way slip past it.
const PROP = "textContent|title|placeholder|label|ariaLabel";
const LITERAL = new RegExp(
  `(?:\\.(?:${PROP})\\s*\\+?=(?!=)|(?<![\\w$.])(?:${PROP}|["']aria-label["'])\\s*:|setAttribute\\(\\s*["'](?:title|placeholder|label|aria-label)["']\\s*,)` +
  `\\s*("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\])*\`)`, "g");

export function literals(source) {
  return [...source.matchAll(LITERAL)].map((m) => m[1].slice(1, -1)).filter((s) => /\p{L}/u.test(s.replace(/\$\{[^}]*\}/g, "")));
}

async function jsFiles(dir) {
  const out = [];
  for await (const e of Deno.readDir(dir)) {
    if (e.isDirectory) out.push(...await jsFiles(`${dir}/${e.name}`));
    else if (e.name.endsWith(".js") && e.name !== "strings.js") out.push(`${dir}/${e.name}`);
  }
  return out;
}

const glob = (pattern) => new RegExp("^" + pattern.replace(/^\.?\//, "").replace(/\/$/, "/**")
  .replace(/[.+^${}()|[\]\\]/g, "\\$&")
  .replace(/\*\*\/|\*\*|\*/g, (w) => ({ "**/": "(?:.*/)?", "**": ".*", "*": "[^/]*" })[w]) + "$");

// files: strings files (relative paths) that no render or resources pattern may pick up.
export function quartoProblems(yml, files = []) {
  const lists = {};
  let list = null;
  for (const line of yml.split(/\r?\n/)) {
    const head = /^\s+(render|resources):\s*$/.exec(line);
    const item = /^\s+-\s+["']?([^"'#]+?)["']?\s*(#.*)?$/.exec(line);
    if (head) list = lists[head[1]] = [];
    else if (list && item) list.push(item[1]);
    else if (!/^\s*(#.*)?$/.test(line)) list = null;
  }
  const out = [];
  for (const [name, items] of Object.entries(lists)) {
    out.push(...items.filter((i) => /^(\.?\/)?(strings|\*\*)(\/|$)/.test(i)).map((i) => `_quarto.yml ${name} includes strings/: ${i}`));
    const not = items.filter((i) => i.startsWith("!")).map((i) => glob(i.slice(1)));
    const yes = items.filter((i) => !i.startsWith("!")).map((i) => [i, glob(i)]);
    for (const file of files) {
      const hit = yes.find(([, re]) => re.test(file));
      if (hit && !not.some((re) => re.test(file))) out.push(`_quarto.yml ${name} publishes ${file}: ${hit[0]}`);
    }
  }
  if (!lists.render?.length) out.push("_quarto.yml has no render list, so strings/ would be rendered");
  return out;
}

export async function agreement(root) {
  let entries;
  try { entries = await modules(root); } catch (e) { return [e.message]; }
  const loose = await moduleTree(root);
  const planned = [...entries.values()].flatMap((m) => moduleFiles(m.src ?? m.path.replace(/(\/src)?\/[^/]+$/, "")));
  const problems = quartoProblems((await read(`${root}/_quarto.yml`)) ?? "", [...new Set([...planned, ...loose])]);
  const texts = [...loose];
  if (await exists(`${root}/strings`)) {
    for await (const e of Deno.readDir(`${root}/strings`)) {
      if (!e.isFile) continue;
      texts.push(`strings/${e.name}`);
      if (e.name.endsWith(".md") && e.name !== "README.md" && !entries.has(e.name.slice(0, -3))) problems.push(`strings/${e.name}: not in the manifest`);
    }
  }
  const configured = new Set([...entries.values()].map((m) => m.doc));
  for (const file of texts) {
    const text = await Deno.readTextFile(`${root}/${file}`);
    if (EMAIL.test(text)) problems.push(`${file}: email pattern`);
    if (PHONE.test(text)) problems.push(`${file}: phone pattern`);
    if (ROOTS.some((d) => file.startsWith(`${d}/`)) && file.endsWith("/strings.md") && !configured.has(file)) problems.push(`${file}: no strings.json beside it`);
  }
  for (const [name, entry] of entries) {
    try {
      const m = await inspectModule(root, name, entry);
      problems.push(...m.rejected);
      for (const key of new Set([...m.code.keys(), ...m.doc.keys(), ...Object.keys(m.state)])) {
        const c = m.code.get(key);
        if (c === undefined || !m.doc.has(key) || m.state[key] !== await sha(c)) problems.push(`${name} ${key}: code, document and state disagree (run --write or --accept)`);
      }
      const src = entry.src ?? entry.path.slice(0, entry.path.lastIndexOf("/"));
      for (const file of await jsFiles(`${root}/${src}`)) {
        for (const text of literals(await Deno.readTextFile(file))) {
          if (!(entry.allow ?? []).includes(text)) problems.push(`${file.slice(root.length + 1)}: literal outside strings.js: ${show(text)}`);
        }
      }
    } catch (e) {
      problems.push(`${name}: ${e.message}`);
    }
  }
  return problems;
}

if (import.meta.main) {
  const root = Deno.cwd().replace(/\\/g, "/");
  const modes = ["--write", "--accept", "--migrate"];
  if (Deno.args.length > 1 || Deno.args.some((a) => !modes.includes(a))) { console.error(`usage: strings.js [${modes.join(" | ")}]`); Deno.exit(2); }
  const mode = Deno.args[0]?.slice(2);
  if (mode === "migrate") console.log((await migrate(root)).join("\n") || "nothing to migrate");
  else {
    const result = await run(root, mode);
    console.log(result.text);
    if (!result.ok) Deno.exit(1);
  }
}
