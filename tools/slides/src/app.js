// The Slides page: a Markdown box, and the deck in an iframe that runs no script. Browser only.

import { figureSvg, loadMathJax, loadPack } from "../../schematic-editor/src/index.js";
import { createDeck, EXAMPLES, mathKey } from "./deck.js";

const EDITOR = new URL("../../schematic-editor/", import.meta.url);
/** The theme roles the deck uses (custom.scss publishes them); their values are copied into the iframe. */
const ROLES = ["--fig-background", "--fig-ink", "--fig-muted", "--fig-rule", "--fig-shade", "--fig-accent", "--fig-high", "--fig-font", "--fig-font-mono", "--role-surface"];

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

export async function mount(element, options = {}) {
  element.innerHTML = `
    <div class="slides-bar ts">
      <label class="slides-attach">Attach circuit file <input type="file" accept=".json,application/json" multiple></label>
      <p role="status" class="slides-status">Loading…</p>
      <button type="button" class="btn fe-btn" data-print disabled>Print / PDF</button>
    </div>
    <textarea class="slides-source" spellcheck="false" aria-label="Markdown"></textarea>
    <iframe class="slides-preview" title="Preview" sandbox="allow-same-origin allow-modals"></iframe>`;
  const source = element.querySelector("textarea"), frame = element.querySelector("iframe");
  const status = element.querySelector(".slides-status"), button = element.querySelector("[data-print]");
  source.value = options.initial?.text ?? SAMPLE;

  const [{ Marp }, theme] = await Promise.all([import("./third_party/marp/marp.js"), text(new URL("marp-theme.css", import.meta.url))]);
  const deck = createDeck(Marp, theme);

  // The iframe: the site's font stylesheets, the theme roles, then the deck's CSS.
  const inner = frame.contentDocument;
  inner.open(); inner.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Slides</title></head><body></body></html>'); inner.close();
  for (const link of document.querySelectorAll('link[rel="stylesheet"][href^="https://fonts.googleapis.com/"]')) inner.head.append(inner.importNode(link));
  const roleStyle = inner.head.appendChild(inner.createElement("style")), deckStyle = inner.head.appendChild(inner.createElement("style"));
  const copyRoles = () => {
    const from = getComputedStyle(document.documentElement);
    roleStyle.textContent = `:root{${ROLES.map((r) => `${r}:${from.getPropertyValue(r)}`).join(";")}}
@media screen { body { margin:0; padding:8px; background:var(--role-surface) } div.marpit > svg { display:block; width:100%; height:auto; margin:0 0 8px } }`;
  };
  copyRoles();
  const themeWatch = new MutationObserver(copyRoles);   // the dark-mode toggle swaps a body class and stylesheets
  themeWatch.observe(document.body, { attributes: true, attributeFilter: ["class"] });

  const drawn = new Map(), attached = new Map();
  let pack = null;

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
    button.disabled = true;
    try {
      for (let pass = 0; pass < 2; pass++) {
        const { html, css, needs } = deck.render(source.value, drawn);
        deckStyle.textContent = css;
        inner.body.innerHTML = html;
        if (!needs.length) break;
        status.textContent = "Loading…";
        for (const key of needs) await draw(key);
        if (run !== latest) return;   // the text changed while drawing
      }
      await Promise.all([...inner.images].map((i) => i.decode().catch(() => {})));
      if (run !== latest) return;
      status.textContent = "";
      button.disabled = false;
    } catch (e) { status.textContent = String(e.message ?? e); }
  }

  let timer = 0;
  source.addEventListener("input", () => { clearTimeout(timer); button.disabled = true; timer = setTimeout(update, 250); });

  /** A circuit block names an attached file by its name, with or without .json. */
  async function attach(name, content) {
    for (const key of [name, name.replace(/\.json$/i, "")]) { attached.set(key, content); drawn.delete(`C:${key}`); }
    await update();
  }
  element.querySelector('input[type="file"]').addEventListener("change", async (e) => {
    for (const f of e.target.files) await attach(f.name, await f.text());
  });

  const print = () => { frame.contentWindow.focus(); frame.contentWindow.print(); };
  button.addEventListener("click", print);
  await update();

  return { print, attach, update, source, frame, destroy() { clearTimeout(timer); latest++; themeWatch.disconnect(); element.replaceChildren(); } };
}
