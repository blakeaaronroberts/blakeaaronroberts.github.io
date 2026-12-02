// The Slides page: a Markdown box, and the deck in an iframe that runs no script. Browser only.

import { figureSvg, loadMathJax, loadPack } from "../../schematic-editor/src/index.js";
import { createDeck, EXAMPLES, exportHtml, imageType, installNav, mathKey, VIEW_CSS } from "./deck.js";

const EDITOR = new URL("../../schematic-editor/", import.meta.url);
/** The theme roles the deck uses (custom.scss publishes them); their values are copied into the iframe. */
const ROLES = ["--fig-background", "--fig-ink", "--fig-muted", "--fig-rule", "--fig-shade", "--fig-accent", "--fig-high", "--fig-font", "--fig-font-mono", "--role-surface"];
const DRAFT = "slides-draft-v1";

export const SAMPLE = `---
marp: true
paginate: true
---

# Full adder

\`\`\`circuit
full-adder
\`\`\`

---

$$S = A \\oplus B \\oplus C_{in}$$

$C_{out} = AB + C_{in}(A \\oplus B)$
`;

const text = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url.pathname}: HTTP ${r.status}`);
  return r.text();
};
const dataUrl = (file, type) => new Promise((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(`data:${type};base64,${r.result.split(",")[1]}`);
  r.onerror = () => no(r.error);
  r.readAsDataURL(file);
});
const save = (name, content, type) => {
  const a = Object.assign(document.createElement("a"), { download: name, href: URL.createObjectURL(new Blob([content], { type })) });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
const store = {
  get: () => { try { return localStorage.getItem(DRAFT); } catch { return null; } },
  set: (v) => { try { localStorage.setItem(DRAFT, v); } catch { /* private window or blocked: the draft is not kept */ } },
};

export async function mount(element, options = {}) {
  element.innerHTML = `
    <div class="slides-bar ts">
      <button type="button" class="btn fe-btn" data-open>Open .md</button>
      <button type="button" class="btn fe-btn" data-save>Save .md</button>
      <label class="slides-attach btn fe-btn">Add images <input type="file" data-images accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml" multiple hidden></label>
      <label class="slides-attach btn fe-btn">Attach circuit <input type="file" data-circuit accept=".json,application/json" multiple hidden></label>
      <input type="file" data-md accept=".md,.markdown,text/markdown,text/plain" hidden>
      <span class="slides-gap"></span>
      <p role="status" class="slides-status">Loading…</p>
      <button type="button" class="btn fe-btn" data-view aria-pressed="true">Slide view</button>
      <button type="button" class="btn fe-btn" data-prev aria-label="Previous slide">&larr;</button>
      <span class="slides-count" aria-live="polite">–</span>
      <button type="button" class="btn fe-btn" data-next aria-label="Next slide">&rarr;</button>
      <button type="button" class="btn fe-btn" data-present>Present</button>
      <button type="button" class="btn fe-btn" data-html disabled>Download HTML</button>
      <button type="button" class="btn fe-btn" data-print disabled>Print / PDF</button>
    </div>
    <textarea class="slides-source" spellcheck="false" aria-label="Markdown"></textarea>
    <iframe class="slides-preview" title="Preview" allow="fullscreen" allowfullscreen sandbox="allow-same-origin allow-modals"></iframe>`;
  const q = (s) => element.querySelector(s);
  const source = q("textarea"), frame = q("iframe"), status = q(".slides-status"), count = q(".slides-count");
  const [bPrint, bHtml, bView] = [q("[data-print]"), q("[data-html]"), q("[data-view]")];
  source.value = options.initial?.text ?? store.get() ?? SAMPLE;

  const [{ Marp }, theme] = await Promise.all([import("./third_party/marp/marp.js"), text(new URL("marp-theme.css", import.meta.url))]);
  const deck = createDeck(Marp, theme);

  // The iframe: the site's font stylesheets, the theme roles, then the deck's CSS.
  const inner = frame.contentDocument;
  inner.open(); inner.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Slides</title></head><body class="single"></body></html>'); inner.close();
  const fonts = [...document.querySelectorAll('link[rel="stylesheet"][href^="https://fonts.googleapis.com/"]')].map((l) => l.href);
  for (const link of document.querySelectorAll('link[rel="stylesheet"][href^="https://fonts.googleapis.com/"]')) inner.head.append(inner.importNode(link));
  const roleStyle = inner.head.appendChild(inner.createElement("style"));
  const viewStyle = inner.head.appendChild(inner.createElement("style")), deckStyle = inner.head.appendChild(inner.createElement("style"));
  viewStyle.textContent = VIEW_CSS;
  const rolesText = () => { const from = getComputedStyle(document.documentElement); return ROLES.map((r) => `${r}:${from.getPropertyValue(r)}`).join(";"); };
  const copyRoles = () => { roleStyle.textContent = `:root{${rolesText()}}`; };
  copyRoles();
  const themeWatch = new MutationObserver(copyRoles);   // the dark-mode toggle swaps a body class and stylesheets
  themeWatch.observe(document.body, { attributes: true, attributeFilter: ["class"] });

  const nav = installNav(inner, (i, n) => { count.textContent = n ? `${i + 1} / ${n}` : "–"; });
  const setView = (single) => { nav.mode(single); bView.setAttribute("aria-pressed", String(single)); bView.textContent = single ? "Slide view" : "List view"; };

  const drawn = new Map(), attached = new Map(), images = new Map();
  let pack = null, last = null;

  async function drawCircuit(name) {
    let file = attached.get(name);
    if (file === undefined) {
      if (!EXAMPLES.includes(name)) throw new Error(`Circuit not found: ${name}`);
      file = await text(new URL(`examples/${name}.json`, EDITOR));
    }
    pack ??= loadPack((p) => text(new URL(`symbol-pack/${p}`, EDITOR))).catch((e) => { pack = null; throw e; });
    const svg = await figureSvg(file, await pack);
    // A picture, so nothing in an attached file can act in the page.
    return `<img alt="Circuit: ${name.replace(/[&<>"]/g, "")}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}">`;
  }
  async function drawMath(tex, display) {
    const MathJax = await loadMathJax();
    const node = MathJax.tex2svg(tex, { display });
    const svg = node.querySelector(":scope > svg");
    if (!svg || node.querySelectorAll(":scope > svg").length !== 1) throw new Error("MathJax produced no SVG");
    svg.setAttribute("aria-label", tex);
    return new XMLSerializer().serializeToString(svg);
  }
  async function draw(key) {
    try {
      const html = key.startsWith("C:") ? await drawCircuit(key.slice(2)) : await drawMath(key.slice(2), key.startsWith("D:"));
      drawn.set(key, { html });
    } catch (e) { drawn.set(key, { error: String(e.message ?? e) }); }
  }

  let latest = 0;
  async function update() {
    const run = ++latest;
    bPrint.disabled = bHtml.disabled = true;
    try {
      for (let pass = 0; pass < 3; pass++) {
        const { html, css, needs } = deck.render(source.value, drawn, images);
        last = { html, css };
        deckStyle.textContent = css;
        inner.body.innerHTML = html;
        nav.refresh();
        if (!needs.length) break;
        status.textContent = "Loading…";
        for (const key of needs) await draw(key);
        if (run !== latest) return;   // the text changed while drawing
      }
      await Promise.all([...inner.images].map((i) => i.decode().catch(() => {})));
      if (run !== latest) return;
      status.textContent = "";
      bPrint.disabled = bHtml.disabled = false;
    } catch (e) { status.textContent = String(e.message ?? e); }
  }

  let timer = 0;
  source.addEventListener("input", () => { clearTimeout(timer); bPrint.disabled = bHtml.disabled = true; timer = setTimeout(() => { store.set(source.value); update(); }, 250); });

  /** A circuit block names an attached file by its name, with or without .json. */
  async function attach(name, content) {
    for (const key of [name, name.replace(/\.json$/i, "")]) { attached.set(key, content); drawn.delete(`C:${key}`); }
  }
  /** A picture is used in Markdown by its file name: ![](name.png). */
  async function addImage(file, insert = false) {
    const type = imageType(file.name);
    if (!type) { status.textContent = `Not an image type: ${file.name}`; return; }
    images.set(file.name, await dataUrl(file, type));
    if (insert) {
      const at = source.selectionStart ?? source.value.length;
      source.setRangeText(`![${file.name.replace(/\.[^.]+$/, "")}](${file.name})`, at, source.selectionEnd ?? at, "end");
      store.set(source.value);
    }
  }
  /** Any file given to the page (chosen, dropped or pasted): by its type. */
  async function take(files, insert = false) {
    for (const f of files) {
      if (imageType(f.name || "")) await addImage(f, insert);
      else if (/\.json$/i.test(f.name)) await attach(f.name, await f.text());
      else if (/\.(md|markdown|txt)$/i.test(f.name)) { source.value = await f.text(); store.set(source.value); }
      else status.textContent = `Not used: ${f.name}`;
    }
    await update();
  }
  q("[data-images]").addEventListener("change", async (e) => { await take(e.target.files); e.target.value = ""; });
  q("[data-circuit]").addEventListener("change", async (e) => { await take(e.target.files); e.target.value = ""; });
  q("[data-md]").addEventListener("change", async (e) => { await take(e.target.files); e.target.value = ""; });
  q("[data-open]").addEventListener("click", () => q("[data-md]").click());
  q("[data-save]").addEventListener("click", () => save("slides.md", source.value, "text/markdown"));
  source.addEventListener("dragover", (e) => e.preventDefault());
  source.addEventListener("drop", (e) => { if (e.dataTransfer?.files.length) { e.preventDefault(); take([...e.dataTransfer.files], true); } });
  source.addEventListener("paste", (e) => { const f = [...(e.clipboardData?.files ?? [])]; if (f.length) { e.preventDefault(); take(f.map((x) => (x.name ? x : new File([x], `pasted-${Date.now()}.${x.type.split("/")[1]?.replace("svg+xml", "svg") ?? "png"}`, { type: x.type }))), true); } });

  const print = () => { setView(false); frame.contentWindow.focus(); frame.contentWindow.print(); };
  const present = () => { setView(true); frame.contentWindow.focus(); nav.full(); };
  const title = () => (/^#{1,2}\s+(.+)$/m.exec(source.value)?.[1] ?? "Slides").replace(/[*_`$]/g, "");
  const download = () => { if (last) save("slides.html", exportHtml({ title: title(), ...last, roles: rolesText(), fonts }), "text/html"); };
  q("[data-prev]").addEventListener("click", () => { setView(true); nav.prev(); });
  q("[data-next]").addEventListener("click", () => { setView(true); nav.next(); });
  bView.addEventListener("click", () => setView(bView.getAttribute("aria-pressed") !== "true"));
  q("[data-present]").addEventListener("click", present);
  bHtml.addEventListener("click", download);
  bPrint.addEventListener("click", print);
  await update();

  return { print, present, download, attach, addImage, update, source, frame, images, nav, destroy() { clearTimeout(timer); latest++; themeWatch.disconnect(); element.replaceChildren(); } };
}
