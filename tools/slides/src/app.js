// The Slides page: a Markdown box, and the deck in an iframe that runs no script. Browser only.

import { figureSvg, loadMathJax, loadPack, portsOf } from "../../schematic-editor/src/index.js";
import { pngOf, pngOfPx } from "../../shared/src/svg-png.js";
import { createDeck, EXAMPLES, exportHtml, imageType, installNav, mathKey, refOfKey, VIEW_CSS } from "./deck.js";
import { describeOverflow, formatOf, measureRegions, overflowOf } from "./layout.js";
import { drawFigure, figureImg, figureRolesOf, kindOfJson, loadFigures, namesOf, stemOf, unitOf } from "./figures.js";
import { applyEdit, insertFigure, layoutAt, refOfForm, SAMPLE_DECK, setLayout } from "./insert.js";
import { fencedFigure, parseFigure } from "../../shared/src/figure-ref.js";
import { defaultSlide, layoutThumb, LAYOUTS } from "../../shared/src/slide-layout.js";

const EDITOR = new URL("../../schematic-editor/", import.meta.url);
/** The theme roles the deck uses (custom.scss publishes them); their values are copied into the iframe. */
const ROLES = ["--fig-background", "--fig-ink", "--fig-muted", "--fig-rule", "--fig-shade", "--fig-accent", "--fig-high", "--fig-font", "--fig-font-mono", "--role-surface"];
const DRAFT = "slides-draft-v1";

export const SAMPLE = SAMPLE_DECK;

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
      <button type="button" class="btn fe-btn" data-insert aria-haspopup="dialog">Insert figure</button>
      <button type="button" class="btn fe-btn" data-layout aria-haspopup="dialog">Layout</button>
      <button type="button" class="btn fe-btn" data-sample>Sample deck</button>
      <label class="slides-attach btn fe-btn">Add images <input type="file" data-images accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml" multiple hidden></label>
      <label class="slides-attach btn fe-btn">Attach circuit <input type="file" data-circuit accept=".json,application/json" multiple hidden></label>
      <label class="slides-attach btn fe-btn">Attach timing diagram <input type="file" data-wavedrom accept=".json,application/json" multiple hidden></label>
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
    <iframe class="slides-preview" title="Preview" allow="fullscreen" allowfullscreen sandbox="allow-same-origin allow-modals"></iframe>
    <div class="slides-figures" hidden><h2 class="slides-figures-title">Figures</h2><ul class="slides-figure-list"></ul></div>
    <dialog class="slides-dialog" data-insert-dialog aria-labelledby="slides-insert-title">
      <form method="dialog" class="slides-form">
        <h2 id="slides-insert-title">Insert figure</h2>
        <label>Source <select name="source"></select></label>
        <label>View <select name="view"><option value="circuit">Circuit</option><option value="timing">Timing diagram</option><option value="truth">Truth table</option><option value="kmap">K-map</option></select></label>
        <label data-output>Output <select name="output"></select></label>
        <label>Frame (optional) <input type="number" name="frame" min="0" step="1" inputmode="numeric"></label>
        <label class="slides-check"><input type="checkbox" name="caption"> Add a caption</label>
        <pre class="slides-block" aria-label="Text to insert"></pre>
        <p class="slides-note" role="status"></p>
        <div class="slides-actions"><button type="submit" value="ok" class="btn fe-btn">Insert</button><button type="button" value="cancel" class="btn fe-btn" data-cancel>Cancel</button></div>
      </form>
    </dialog>
    <dialog class="slides-dialog" data-layout-dialog aria-labelledby="slides-layout-title">
      <form method="dialog" class="slides-form">
        <h2 id="slides-layout-title">Layout</h2>
        <p class="slides-note" role="status"></p>
        <label>Filter <input type="search" name="filter" autocomplete="off"></label>
        <div class="slides-layouts" role="group" aria-label="Layouts"></div>
        <div class="slides-actions"><button type="button" class="btn fe-btn" data-remove>No layout</button><button type="button" class="btn fe-btn" data-cancel>Close</button></div>
      </form>
    </dialog>`;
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

  const drawn = new Map(), attached = new Map(), waves = new Map(), images = new Map(), typeset = new Map();
  let figs = null, layouts = [];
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
  /** A `figure` block: the source's circuit text (attached, or an example), its WaveDrom text of the same name, drawn by the Workbench's own code. */
  async function drawFig(key) {
    const ref = refOfKey(key);
    let circuit = attached.get(ref.source);
    if (circuit === undefined && EXAMPLES.includes(ref.source)) circuit = await text(new URL(`examples/${ref.source}.json`, EDITOR));
    pack ??= loadPack((p) => text(new URL(`symbol-pack/${p}`, EDITOR))).catch((e) => { pack = null; throw e; });
    figs ??= loadFigures();
    const root = getComputedStyle(document.documentElement);
    const r = await drawFigure(ref, { circuit, wavedrom: waves.get(ref.source), pack: await pack, figures: await figs, typeset, figureRoles: figureRolesOf((n) => root.getPropertyValue(n)) });
    if (r.svg) return { html: figureImg(r.svg, ref), svg: r.svg, ref };
    return { error: r.error ?? r.cannot.message, ref };
  }
  async function draw(key) {
    try {
      if (key.startsWith("F:")) { drawn.set(key, await drawFig(key)); return; }
      const html = key.startsWith("C:") ? await drawCircuit(key.slice(2)) : await drawMath(key.slice(2), key.startsWith("D:"));
      drawn.set(key, { html });
    } catch (e) { drawn.set(key, { error: String(e.message ?? e) }); }
  }

  /** Region sizes of every slide: all are shown for a moment, since a hidden slide measures as zero. */
  const measured = () => { inner.body.classList.add("measuring"); const m = measureRegions(inner); inner.body.classList.remove("measuring"); return m; };
  let latest = 0;
  async function update() {
    const run = ++latest;
    bPrint.disabled = bHtml.disabled = true;
    try {
      for (let pass = 0; pass < 3; pass++) {
        const { html, css, needs, figures, layouts: used } = deck.render(source.value, drawn, images);
        layouts = used;
        last = { html, css };
        showFigures(figures);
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
      // What does not fit is reported, not shrunk (Marp's auto-scaling script does not run in the preview).
      const notes = [...layouts.flatMap((l) => l.problems.map((p) => `Slide ${l.slide}: ${p}`)), ...describeOverflow(overflowOf(measured()))];
      status.textContent = notes.join(" ");
      status.title = notes.join("\n");
      bPrint.disabled = bHtml.disabled = false;
    } catch (e) { status.textContent = String(e.message ?? e); }
  }

  /** The Figures list: each `figure` block that drew, with its SVG and its PNG (300 dpi). */
  const figBox = q(".slides-figures"), figList = q(".slides-figure-list");
  function showFigures(blocks) {
    const seen = new Set(), items = [];
    for (const b of blocks) { const d = drawn.get(b.key); if (!seen.has(b.key) && d?.svg) { seen.add(b.key); items.push({ ref: b.ref, svg: d.svg }); } }
    figBox.hidden = !items.length;
    figList.replaceChildren(...items.map(({ ref, svg }) => {
      const li = document.createElement("li"), stem = stemOf(ref);
      li.innerHTML = `<span class="slides-figure-name"></span> <button type="button" class="btn fe-btn" data-svg>Download SVG</button> <button type="button" class="btn fe-btn" data-png>Download PNG</button>`;
      li.querySelector(".slides-figure-name").textContent = [ref.source, ref.show.view, ref.show.arg, Number.isInteger(ref.frame) ? `frame ${ref.frame}` : null].filter(Boolean).join(", ");
      li.querySelector("[data-svg]").addEventListener("click", () => save(`${stem}.svg`, svg, "image/svg+xml"));
      li.querySelector("[data-png]").addEventListener("click", async () => {
        try { save(`${stem}.png`, await (unitOf(svg) === "cm" ? pngOf(svg) : pngOfPx(svg)), "image/png"); } catch (e) { status.textContent = String(e.message ?? e); }
      });
      return li;
    }));
  }

  let timer = 0;
  source.addEventListener("input", () => { clearTimeout(timer); bPrint.disabled = bHtml.disabled = true; timer = setTimeout(() => { store.set(source.value); update(); }, 250); });

  /** A circuit block names an attached file by its name, with or without .json. */
  async function attach(name, content) {
    const into = kindOfJson(content) === "wavedrom" ? waves : attached;
    for (const key of namesOf(name)) { into.set(key, content); drawn.delete(`C:${key}`); }
    for (const key of [...drawn.keys()]) if (key.startsWith("F:")) drawn.delete(key);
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
  q("[data-wavedrom]").addEventListener("change", async (e) => { await take(e.target.files); e.target.value = ""; });
  q("[data-md]").addEventListener("change", async (e) => { await take(e.target.files); e.target.value = ""; });
  q("[data-open]").addEventListener("click", () => q("[data-md]").click());
  q("[data-save]").addEventListener("click", () => save("slides.md", source.value, "text/markdown"));
  source.addEventListener("dragover", (e) => e.preventDefault());
  source.addEventListener("drop", (e) => { if (e.dataTransfer?.files.length) { e.preventDefault(); take([...e.dataTransfer.files], true); } });
  source.addEventListener("paste", (e) => { const f = [...(e.clipboardData?.files ?? [])]; if (f.length) { e.preventDefault(); take(f.map((x) => (x.name ? x : new File([x], `pasted-${Date.now()}.${x.type.split("/")[1]?.replace("svg+xml", "svg") ?? "png"}`, { type: x.type }))), true); } });

  /** An edit from insert.js applied to the box as typing, so the browser's own undo still works. */
  function applyToBox(edit) {
    const before = source.value, want = applyEdit(before, edit);
    source.focus();
    source.setSelectionRange(edit.from, edit.to);
    let done = false;
    try { done = document.execCommand("insertText", false, edit.insert) && source.value === want; } catch { /* not offered: set the text below */ }
    if (!done) { source.value = want; source.setSelectionRange(edit.from + edit.insert.length, edit.from + edit.insert.length); source.dispatchEvent(new Event("input", { bubbles: true })); }
  }

  // Insert figure: the form writes a `figure` block, shown as it will be inserted.
  const insDialog = q("[data-insert-dialog]"), insForm = insDialog.querySelector("form"), insNote = insDialog.querySelector(".slides-note"), insBlock = insDialog.querySelector(".slides-block");
  const field = (n) => insForm.elements[n];
  const circuitNames = () => [...new Set([...EXAMPLES, ...[...attached.keys()].filter((k) => !/\.json$/i.test(k))])];
  let caretAt = 0;
  const formRef = () => refOfForm({ source: field("source").value, view: field("view").value, output: field("output").value, frame: field("frame").value });
  const showBlock = () => {
    const ref = formRef(), kmap = ref.show.view === "kmap";
    insForm.querySelector("[data-output]").hidden = !kmap;
    const { ref: back, errors } = parseFigure(fencedFigure(ref).split("\n").slice(1, -1).join("\n"));
    insBlock.textContent = fencedFigure(ref);
    const note = errors.length ? errors.join(" ") : ref.show.view === "timing" && !waves.has(ref.source) ? `No timing diagram is attached for ${ref.source}.` : "";
    insNote.textContent = note;
    insForm.querySelector('[type="submit"]').disabled = !back;
  };
  async function fillOutputs() {
    const name = field("source").value, out = field("output");
    out.replaceChildren();
    field("view").querySelector('[value="timing"]').disabled = !waves.has(name);
    if (field("view").value === "timing" && !waves.has(name)) field("view").value = "circuit";
    try {
      let circuit = attached.get(name);
      if (circuit === undefined && EXAMPLES.includes(name)) circuit = await text(new URL(`examples/${name}.json`, EDITOR));
      pack ??= loadPack((p) => text(new URL(`symbol-pack/${p}`, EDITOR))).catch((e) => { pack = null; throw e; });
      figs ??= loadFigures();
      const { outputs } = portsOf((await figs).designOf(circuit, await pack));
      out.append(...outputs.map((o) => Object.assign(document.createElement("option"), { value: o, textContent: o })));
    } catch { /* an unreadable circuit: the figure itself says so when drawn */ }
    showBlock();
  }
  q("[data-insert]").addEventListener("click", async () => {
    caretAt = source.selectionStart ?? source.value.length;
    const names = circuitNames(), src = field("source");
    src.replaceChildren(...names.map((n) => Object.assign(document.createElement("option"), { value: n, textContent: n })));
    const last = deck.render(source.value).figures.at(-1)?.ref.source;
    if (names.includes(last)) src.value = last;
    insDialog.showModal();
    await fillOutputs();
    src.focus();
  });
  insForm.addEventListener("change", (e) => (e.target === field("source") ? fillOutputs() : showBlock()));
  insForm.addEventListener("input", showBlock);
  insForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const ref = formRef();
    if (!parseFigure(fencedFigure(ref).split("\n").slice(1, -1).join("\n")).ref) return;
    applyToBox(insertFigure(source.value, caretAt, ref, { caption: field("caption").checked }));
    insDialog.close();
  });

  // Layout: a button for each of the shared layouts, drawn by layoutThumb from the figure roles.
  const layDialog = q("[data-layout-dialog]"), layForm = layDialog.querySelector("form"), layList = layDialog.querySelector(".slides-layouts"), layNote = layDialog.querySelector(".slides-note");
  const sizeOf = (md) => formatOf(/^size:\s*(\S+)\s*$/m.exec(md.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "")?.[1]);
  function listLayouts() {
    const root = getComputedStyle(document.documentElement), roles = figureRolesOf((n) => root.getPropertyValue(n));
    const slide = { ...defaultSlide(), format: sizeOf(source.value) }, current = layoutAt(source.value, caretAt), want = layForm.elements.filter.value.trim().toLowerCase();
    layNote.textContent = current ? `Current: ${LAYOUTS[current]?.name ?? current}` : "No layout is set for this slide.";
    layList.replaceChildren(...Object.entries(LAYOUTS).filter(([id, l]) => !want || `${id} ${l.name}`.toLowerCase().includes(want)).map(([id, l]) => {
      const b = Object.assign(document.createElement("button"), { type: "button", className: "slides-layout" });
      b.dataset.id = id;
      b.setAttribute("aria-pressed", String(id === current));
      b.innerHTML = `${layoutThumb(id, slide, roles)}<span></span>`;
      b.lastChild.textContent = l.name;
      return b;
    }));
  }
  q("[data-layout]").addEventListener("click", () => {
    caretAt = source.selectionStart ?? 0;
    layForm.elements.filter.value = "";
    listLayouts();
    layDialog.showModal();
    (layList.querySelector('[aria-pressed="true"]') ?? layForm.elements.filter).focus();
  });
  layForm.addEventListener("input", listLayouts);
  layForm.addEventListener("submit", (e) => e.preventDefault());
  layList.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-id]");
    if (!b) return;
    applyToBox(setLayout(source.value, caretAt, b.dataset.id));
    layDialog.close();
  });
  layDialog.querySelector("[data-remove]").addEventListener("click", () => { applyToBox(setLayout(source.value, caretAt, null)); layDialog.close(); });
  for (const d of [insDialog, layDialog]) {
    d.querySelector("[data-cancel]").addEventListener("click", () => d.close());
    d.addEventListener("close", () => source.focus());
  }
  q("[data-sample]").addEventListener("click", () => applyToBox({ from: 0, to: source.value.length, insert: SAMPLE_DECK }));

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

  return { print, present, download, attach, drawn, waves, addImage, update, source, frame, images, nav, destroy() { clearTimeout(timer); latest++; themeWatch.disconnect(); element.replaceChildren(); } };
}
