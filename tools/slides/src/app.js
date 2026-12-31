// The Slides page: the deck in an iframe that runs no script, edited on the slide or in its Markdown. Browser only.

import { highlight } from "./mdhighlight.js";
import { wrapSelection } from "./wrap.js";
import { figureSvg, loadMathJax, loadPack, portsOf } from "../../schematic-editor/src/index.js";
import { pngOf, pngOfPx } from "../../shared/src/svg-png.js";
import { createDeck, EXAMPLES, exportHtml, imageType, installNav, mathKey, PREVIEW_CSP, refOfKey, stripMarks, VIEW_CSS } from "./deck.js";
import { editableName } from "../../shared/src/shell.js";
import { createShell } from "../../shared/src/editor/shell/index.js";
import { BUTTON } from "../../shared/src/editor/shell/html.js";
import { MODES, placeFileCommands, TOOLBAR } from "./toolbar.js";
import { embedStorage, isDisconnected, storageKey } from "../../shared/src/embed.js";
import { projectSlug } from "../../shared/src/projectname.js";
import { slidesExports } from "./export.js";
import { stripJpegMetadata } from "./jpeg.js";
import { describeOverflow, formatOf, measureRegions, overflowOf } from "./layout.js";
import { mountOutputActions } from "../../shared/src/output-actions.js";
import { circuitFormats, figureFormats, mathFormats } from "./outputs.js";
import { watchTheme } from "./themewatch.js";
import { openLibrary } from "../../shared/src/library.js";
import { installLibrary } from "./librarypane.js";
import { drawFigure, figureCode, figureImg, figureRolesOf, kindOfJson, loadFigures, namesOf, stemOf, unitOf } from "./figures.js";
import { themeEdit } from "./themes.js";
import { addBox } from "./boxes.js";
import { buildTheme, BUILDER_FIELDS, COLOURS, DEFAULTS, FONTS, previewCss, readSpec } from "./themebuilder.js";
import { TOKENS, EMOJI, directiveAt, setBackground, setColor, notesAt, setNotes, insertAt, toggleFit } from "./essentials.js";
import { applyEdit, linesOf, insertFigure, layoutAt, classAt, setClass, slideAt, toggleClass, CLASS_LAYOUTS, refOfForm, SAMPLE_DECK, setFigureForm, setLayout } from "./insert.js";
import { buildDeckZip, deckFiles, imageDataUrl, openDeckFiles, openDeckZip, stemsOf } from "./bundle.js";
import { connectEdit, EDIT_STORAGE, invalidate, replaceSource } from "./edit.js";
import { fencedFigure, figureBlocks, parseFigure } from "../../shared/src/figure-ref.js";
import { defaultSlide, layoutThumb, LAYOUTS } from "../../shared/src/slide-layout.js";
import { deleteSlide, duplicateSlide, insertBlock, moveSlide, newSlide, slidesOf, STYLES, titleOf } from "./blocks.js";
import { EDIT_CSS, installCanvas } from "./canvas.js";
import { createHistory } from "../../shared/src/history.js";
import { ICONS } from "../../shared/src/icons.js";
import { normalizeRail } from "../../shared/src/editor/shell/rail.js";
import { S } from "./strings.js";
import { AUTHOR_BUTTONS, installAuthoring } from "./authorui.js";
import { bibList } from "./cite.js";
import { imageBoxAt, setImageAlt, setImageBox } from "./imagebox.js";
import { hydrateSelects, uiSelectHtml } from "../../shared/src/editor/ui-select.js";
import { syncFloat } from "../../shared/src/editor/float-field.js";
const VIEWS = [["circuit", "Circuit"], ["timing", "Timing diagram"], ["truth", "Truth table"], ["kmap", "K-map"]];

const EDITOR = new URL("../../schematic-editor/", import.meta.url);
/** The theme roles the deck uses (custom.scss publishes them); their values are copied into the iframe. */
const ROLES = ["--fig-background", "--fig-ink", "--fig-muted", "--fig-rule", "--fig-shade", "--fig-accent", "--fig-high", "--fig-font", "--fig-font-mono", "--role-surface"];
const DRAFT = "slides-draft-v1";
/** The Workbench's own stylesheets (its page lists the same), loaded the first time the Edit drawer opens. */
const EDITOR_CSS = ["../../schematic-editor/editor.css", "../../timing/src/timing.css", "../../shared/logic.css", "../../logic/truth-table/src/table.css", "../../logic/kmap/src/kmap.css", "../../logic/solver/src/solver.css", "../../logic/number-systems/src/numbers.css", "../../shared/svinput.css", "../../shared/src/editor/float-field.css", "../../simulator/src/simulator.css"];

export const SAMPLE = SAMPLE_DECK;

/** A string from strings.js with its {name} slots filled. */
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (slot, key) => values[key] ?? slot);
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const button = (attrs, label) => `<button type="button" class="${BUTTON}" ${attrs}>${esc(label)}</button>`;
const attach = (label, data, accept, many = " multiple") => `<label class="slides-attach ${BUTTON}">${label} <input type="file" ${data} accept="${accept}"${many} hidden></label>`;
const PICTURES = "image/png,image/jpeg,image/gif,image/webp,image/svg+xml", JSON_FILES = ".json,application/json";
const STYLE_NAMES = { text: S.styleText, h1: S.styleH1, h2: S.styleH2, h3: S.styleH3, h4: S.styleH4, h5: S.styleH5, h6: S.styleH6, bullet: S.styleBullet, bullet2: S.styleBullet2, bullet3: S.styleBullet3, number: S.styleNumber };
const SNIPPETS = { text: [S.addText, S.textSnippet], heading: [S.addHeading, S.headingSnippet], list: [S.addList, S.listSnippet], table: [S.addTable, S.tableSnippet], equation: [S.addEquation, S.equationSnippet] };

/** The shared shell: toolbar, the Slides and Insert panes, the work area (slide and Markdown) and the status line. */
/** The Theme pane: the builder form (colour and font selects from the site tokens; options set in the page), a live preview, Add and Save, and paste or open CSS. */
const themePaneHtml = () => `<div class="slides-pane-actions" data-build-pane><p>Colours and fonts are the site's own tokens. The preview follows your choices. Add puts the theme in this deck's list.</p>${BUILDER_FIELDS.map(([k, label, kind]) => (kind === "text" || kind === "number" ? `<label class="slides-attach ui-label ui-float"><span class="ui-float-text">${esc(label)}</span><input class="ui-input" data-b="${k}" value="${esc(String(DEFAULTS[k]))}"${kind === "number" ? ' type="number" step="0.05"' : ""}></label>` : `<span class="slides-attach">${esc(label)} ${uiSelectHtml({ label, attrs: { "data-b": k } })}</span>`)).join("")}<iframe class="slides-theme-preview" data-build-preview title="Theme preview" sandbox="" aria-label="Theme preview"></iframe><p data-build-msg role="alert"></p><button type="button" class="${BUTTON}" data-build-add>Add theme</button><button type="button" class="${BUTTON}" data-build-save>Save .css</button><details class="slides-theme-paste"><summary>Paste or open a theme CSS</summary><textarea class="code-entry" data-theme-css rows="8" spellcheck="false" aria-label="Theme CSS"></textarea><p data-theme-msg role="alert"></p><label class="${BUTTON}">Open .css <input type="file" data-theme-file accept=".css,text/css" hidden></label><button type="button" class="${BUTTON}" data-theme-add>Add CSS</button></details></div>`;
const SPEC = {
  label: S.appName, openable: true,   // SHELL3: Undo, Redo and Open are the rail's; Open runs "Open .md"
  panes: [
    { title: S.paneSlides, cls: "slides-pane", views: ["slide"], name: "fe-doc", html: `<ol class="slides-list"></ol><div class="slides-pane-actions">${[["new", S.newSlide], ["duplicate", S.duplicate], ["up", S.up], ["down", S.down], ["delete", S.remove]].map(([id, name]) => button(`data-slide="${id}"`, name)).join("")}</div>` },
    { title: S.paneInsert, cls: "slides-pane", views: ["slide"], name: "fe-doc", html: `<div class="slides-pane-actions">${Object.entries(SNIPPETS).map(([id, [name]]) => button(`data-block="${id}"`, name)).join("")}${attach(esc(S.addPicture), "data-picture", PICTURES, "")}${AUTHOR_BUTTONS.map(([id, name]) => button(`data-author="${id}"`, name)).join("")}<button type="button" class="${BUTTON}" data-insert aria-haspopup="dialog">Insert figure</button><button type="button" class="${BUTTON}" data-layout aria-haspopup="dialog">Layout</button><button type="button" class="${BUTTON}" data-sample>Sample deck</button><span class="slides-attach">Background ${uiSelectHtml({ label: S.slideBackgroundLabel, attrs: { "data-bg": "" } })}</span><span class="slides-attach">Text colour ${uiSelectHtml({ label: S.slideTextColourLabel, attrs: { "data-fg": "" } })}</span><span class="slides-attach">Emoji ${uiSelectHtml({ label: S.insertEmojiLabel, attrs: { "data-emoji": "" } })}</span><button type="button" class="${BUTTON}" data-notes aria-haspopup="dialog">Notes</button><button type="button" class="${BUTTON}" data-fit>Fit title</button><span class="slides-attach">Theme ${uiSelectHtml({ label: S.themeLabel, attrs: { "data-theme": "" } })}</span><button type="button" class="${BUTTON}" data-theme-load aria-haspopup="dialog">Add theme</button><button type="button" class="${BUTTON}" data-add-box>Add box</button>${attach("Add images", "data-images", PICTURES)}${attach("Attach circuit", "data-circuit", JSON_FILES)}${attach("Attach timing diagram", "data-wavedrom", JSON_FILES)}${attach(esc(S.importBib), "data-bib", ".bib", "")}</div>` },
    { title: S.paneFigures, cls: "slides-pane", views: ["slide"], name: "fe-doc", html: `<div class="slides-figures" data-figures hidden><h2 class="slides-figures-title">${S.figuresTitle}</h2><ul class="slides-figure-list"></ul></div><div class="slides-figures slides-others" hidden><h2 class="slides-figures-title">${S.othersTitle}</h2><ul class="slides-figure-list"></ul></div><div class="slides-figures slides-library"><h2 class="slides-figures-title">${S.libTitle}</h2><p data-lib-empty>${S.libEmpty}</p><ul class="slides-figure-list"></ul></div>` },
    { title: S.paneTheme, cls: "slides-pane", views: ["slide"], name: "fe-doc", html: themePaneHtml() },
  ],
  groups: TOOLBAR,
  inputs: `<input type="file" data-md accept=".md,.markdown,text/markdown,text/plain" hidden><input type="file" data-zip accept=".zip,application/zip" hidden><input type="file" data-folder webkitdirectory hidden>`,
  status: { keys: [["Ctrl+Enter", "Open the Export window"], ["Arrows, PageUp, PageDown, Space", "Previous and next slide (in the preview)"], ["F", "Full screen (in the preview)"], ["L", "List or slide view (in the preview)"], ["?", "Show or hide this list"], ["Enter", S.keyEdit], ["Escape", S.keyEscape], ["Ctrl+Z, Ctrl+Y", S.keyUndo], ["Delete", S.keyDelete]] },
  sections: [{ name: "slides", html: `
  <div class="slides-work" data-mode="both">
    <div class="slides-format" role="toolbar" aria-label="${S.formatBar}">
      ${[["bold", S.bold], ["italic", S.italic], ["code", S.code]].map(([id, name]) => button(`data-format="${id}" disabled`, name)).join("")}
      ${uiSelectHtml({ label: S.style, options: STYLES.map((id) => [id, STYLE_NAMES[id]]), value: STYLES[0], attrs: { "data-style": "", disabled: "" } })}
      <label class="slides-width">${S.pictureWidth} <input class="ui-input" type="number" data-width min="20" step="10" disabled></label>
      <label class="slides-width">${S.altText} <input class="ui-input" type="text" data-alt disabled></label>
      ${[["up", S.blockUp], ["down", S.blockDown], ["source", S.blockSource], ["remove", S.blockDelete]].map(([id, name]) => button(`data-act="${id}" disabled`, name)).join("")}
    </div>
    <div class="slides-source-wrap"><pre class="code-entry slides-hl" aria-hidden="true"></pre><textarea class="code-entry slides-source" spellcheck="false" aria-label="Markdown"></textarea></div>
    <iframe class="slides-preview" title="Preview" allow="fullscreen" allowfullscreen sandbox="allow-same-origin allow-modals"></iframe>
    <section class="slides-drawer" data-drawer aria-labelledby="slides-drawer-title" hidden>
      <div class="slides-drawer-head"><h2 id="slides-drawer-title" tabindex="-1">Edit figure</h2><p role="status" class="slides-note" data-drawer-note></p><label class="slides-check" data-drawer-code hidden><input type="checkbox"> ${S.showAsCode}</label><button type="button" class="btn fe-btn" data-drawer-close>Close</button></div>
      <div class="slides-drawer-mount fe-mount"></div>
    </section>
    <dialog class="slides-dialog" data-insert-dialog aria-labelledby="slides-insert-title">
      <form method="dialog" class="slides-form">
        <h2 id="slides-insert-title">Insert figure</h2>
        <span class="slides-field">${S.fieldSource} ${uiSelectHtml({ label: S.fieldSource, attrs: { name: "source" } })}</span>
        <span class="slides-field">${S.fieldView} ${uiSelectHtml({ label: S.fieldView, options: VIEWS, value: "circuit", attrs: { name: "view" } })}</span>
        <span class="slides-field" data-output>${S.fieldOutput} ${uiSelectHtml({ label: S.fieldOutput, attrs: { name: "output" } })}</span>
        <label class="ui-label ui-float"><span class="ui-float-text">Frame (optional)</span><input class="ui-input" type="number" name="frame" min="0" step="1" inputmode="numeric"></label>
        <label class="slides-check" data-code><input type="checkbox" name="code"> ${S.insertAsCode}</label>
        <label class="slides-check"><input type="checkbox" name="caption"> Add a caption</label>
        <pre class="code-entry slides-block" aria-label="Text to insert"></pre>
        <p class="slides-note" role="status"></p>
        <div class="slides-actions"><button type="submit" value="ok" class="btn fe-btn">Insert</button><button type="button" value="cancel" class="btn fe-btn" data-cancel>Cancel</button></div>
      </form>
    </dialog>
    <dialog class="slides-dialog" data-layout-dialog aria-labelledby="slides-layout-title">
      <form method="dialog" class="slides-form">
        <h2 id="slides-layout-title">Layout</h2>
        <p class="slides-note" role="status"></p>
        <label class="ui-label ui-float"><span class="ui-float-text">Filter</span><input class="ui-input" type="search" name="filter" autocomplete="off"></label>
        <h3 class="slides-group">${S.gridLayouts}</h3>
        <div class="slides-layouts" role="group" aria-label="${S.gridLayouts}" data-grid></div>
        <h3 class="slides-group">${S.classLayouts}</h3>
        <p class="slides-note">${S.classNote}</p>
        <div class="slides-classes" role="group" aria-label="${S.classLayouts}"></div>
        <div class="slides-actions"><button type="button" class="btn fe-btn" data-remove>No layout</button><button type="button" class="btn fe-btn" data-cancel>Close</button></div>
      </form>
    </dialog>
  </div>` }],
};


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
const draftStore = (key) => ({
  get: () => { try { return localStorage.getItem(key); } catch { return null; } },
  set: (v) => { try { localStorage.setItem(key, v); } catch { /* private window or blocked: the draft is not kept */ } },
});

export async function mount(element, options = {}) {
  // A disconnected (embedded) tool keeps its draft, drawer work and project name under "embed/".
  const off = isDisconnected(options);
  const own = (k) => (off ? embedStorage(k) : k);
  const store = draftStore(own(options.storage?.draft ?? DRAFT)), edit = options.storage?.edit ?? EDIT_STORAGE;
  const editStorage = { ...edit, storage: own(edit.storage), timingStorage: own(edit.timingStorage) };
  const win = globalThis.window, doc = document;
  const shell = createShell(element, SPEC, { embed: off, win, doc });
  if (options.embedded) shell.el.setAttribute("data-embedded", "");
  const q = (s) => element.querySelector(s);
  hydrateSelects(element, element.ownerDocument ?? document);   // SEL2
  // UX2SL: floating labels on text fields written as markup; the label drops back when the field is empty.
  for (const w of element.querySelectorAll("label.ui-float")) {
    w.__ctl = w.querySelector("input"); syncFloat(w);
    w.__ctl.addEventListener("input", () => syncFloat(w)); w.__ctl.addEventListener("blur", () => syncFloat(w));
  }
  const source = q(".slides-source"), hl = q(".slides-hl"), frame = q("iframe.slides-preview"), status = shell.statusEl, count = q(".slides-count");
  status.classList.add("slides-status");
  status.textContent = S.loading;
  const [bPrint, bView] = [q("[data-print]"), q("[data-view]")];
  let ready = false;
  const setReady = (yes) => { ready = yes; bPrint.disabled = !yes; };
  source.value = options.initial?.text ?? store.get() ?? SAMPLE;

  // The project name, shared by the tools; a disconnected tool keeps its own.
  const nameStore = draftStore(own(storageKey("project-name")));
  let projectName = nameStore.get() || "Slides";
  const titleEl = Object.assign(document.createElement("span"), { className: "fe-name-title", textContent: projectName });
  editableName(titleEl, { get: () => projectName, set: (name) => { projectName = name; titleEl.textContent = name; nameStore.set(name); } });
  const nameBox = Object.assign(document.createElement("div"), { className: "fe-name" });
  nameBox.append(titleEl);
  shell.toolbar.prepend(nameBox);
  const stem = () => projectSlug(projectName);
  const [{ Marp }, theme, lecture] = await Promise.all([import("./third_party/marp/marp.js"), text(new URL("marp-theme.css", import.meta.url)), text(new URL("lecture-theme.css", import.meta.url))]);
  const deck = createDeck(Marp, theme, [lecture]);

  // The iframe: the theme roles, then the deck's CSS.
  const inner = frame.contentDocument;
  inner.open(); inner.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}"><title>Slides</title></head><body class="single"></body></html>`); inner.close();
  const roleStyle = inner.head.appendChild(inner.createElement("style"));
  const viewStyle = inner.head.appendChild(inner.createElement("style")), deckStyle = inner.head.appendChild(inner.createElement("style"));
  viewStyle.textContent = VIEW_CSS;
  inner.head.appendChild(inner.createElement("style")).textContent = EDIT_CSS;
  const rolesText = () => { const from = getComputedStyle(document.documentElement); return ROLES.map((r) => `${r}:${from.getPropertyValue(r)}`).join(";"); };
  const copyRoles = () => { roleStyle.textContent = `:root{${rolesText()}}`; };
  copyRoles();
  // The toggle swaps a body class and stylesheets one after the other: wait for it to settle, copy the roles, draw figures and circuits again.
  const stopTheme = watchTheme(document, () => { copyRoles(); for (const k of [...drawn.keys()]) if (/^[FC]:/.test(k)) drawn.delete(k); update(); });

  // Undo and redo cover the whole text, however it was changed: on the slide, in the box, by a dialog or a pane.
  const history = createHistory({ limit: 200 });
  let committed = source.value, canvas = null, nav = null;
  const bUndo = q('[data-cmd="undo"]'), bRedo = q('[data-cmd="redo"]');
  const historyState = () => { bUndo.disabled = !history.canUndo && source.value === committed; bRedo.disabled = !history.canRedo; };
  const commit = () => { history.record(committed, source.value); committed = source.value; historyState(); };
  nav = installNav(inner, (i, n) => { count.textContent = n ? `${i + 1} / ${n}` : "–"; if (nav) markSlide(); });
  const setView = (single) => { nav.mode(single); bView.setAttribute("aria-pressed", String(single)); };

  const drawn = new Map(), attached = new Map(), waves = new Map(), images = new Map(), typeset = new Map();
  let figs = null, layouts = [], blocked = 0, notice = "";
  const taken = new Map(), deckMaps = { attached, waves, images, taken };   // S2d: `taken` is the library hash of what the deck took
  const lib = installLibrary({
    box: q(".slides-library"), library: openLibrary({ own: off }), key: own(options.storage?.draft ?? DRAFT), deck: deckMaps,
    say: (m) => { status.textContent = m; },
    insert: (t) => applyToBox(insertAt(source.selectionStart ?? source.value.length, t)),
    figure: (name, view) => applyToBox(insertFigure(source.value, source.selectionStart ?? source.value.length, refOfForm({ source: name, view, output: "", frame: "", code: false }), { caption: false })),
    changed: (name) => { invalidate(drawn, name); update(); },
  });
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
    return { html: `<img alt="Circuit: ${name.replace(/[&<>"]/g, "")}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}">`, svg };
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
    if (r.code !== undefined) return { html: figureCode(r.code, r.lang), ref };
    return { error: r.error ?? r.cannot.message, ref };
  }
  async function draw(key) {
    try {
      if (key.startsWith("F:")) { drawn.set(key, await drawFig(key)); return; }
      if (key.startsWith("C:")) { drawn.set(key, await drawCircuit(key.slice(2))); return; }
      const svg = await drawMath(key.slice(2), key.startsWith("D:"));
      drawn.set(key, { html: svg, svg });
    } catch (e) { drawn.set(key, { error: String(e.message ?? e) }); }
  }

  /** Region sizes of every slide: all are shown for a moment, since a hidden slide measures as zero. */
  const measured = () => { inner.body.classList.add("measuring"); const m = measureRegions(inner); inner.body.classList.remove("measuring"); return m; };
  let latest = 0, drawing = null, timer = 0;
  /** BUG19: the coloured copy of the Markdown behind the transparent box. */
  const paintSource = () => { hl.innerHTML = `${highlight(source.value)}\n`; hl.scrollTop = source.scrollTop; hl.scrollLeft = source.scrollLeft; };
  source.addEventListener("scroll", () => { hl.scrollTop = source.scrollTop; hl.scrollLeft = source.scrollLeft; });
  source.addEventListener("input", paintSource);
  const update = () => (drawing = drawDeck());
  async function drawDeck() {
    paintSource();
    listSlides();
    if (canvas?.editing) return;   // drawn again when the edit on the slide ends
    const run = ++latest;
    setReady(false);
    try {
      for (let pass = 0; pass < 3; pass++) {
        const { html, css, needs, figures, layouts: used, blocked: refused, shown } = deck.render(source.value, drawn, images, { marks: true });
        layouts = used; blocked = refused;
        last = { html: stripMarks(html), css };
        showFigures(figures);
        showOthers(shown);
        deckStyle.textContent = css;
        if (canvas?.editing) return;
        inner.body.innerHTML = html;
        nav.refresh();
        canvas?.refresh();
        if (!needs.length) break;
        status.textContent = S.loading;
        for (const key of needs) await draw(key);
        if (run !== latest) return;   // the text changed while drawing
      }
      await Promise.all([...inner.images].map((i) => i.decode().catch(() => {})));
      if (run !== latest) return;
      // What does not fit is reported, not shrunk (Marp's auto-scaling script does not run in the preview).
      const notes = [...(notice ? [notice] : []), ...(blocked ? [`${blocked} picture address(es) outside the deck were not loaded.`] : []), ...layouts.flatMap((l) => l.problems.map((p) => `Slide ${l.slide}: ${p}`)), ...describeOverflow(overflowOf(measured()))];
      status.textContent = notes.join(" ");
      status.title = notes.join("\n"); notice = "";
      setReady(!timer);   // text typed meanwhile is drawn next
    } catch (e) { status.textContent = String(e.message ?? e); }
  }

  /** The Figures list: each `figure` block that drew, with its SVG and its PNG (300 dpi). */
  const figBox = q("[data-figures]"), figList = figBox.querySelector("ul");
  function showFigures(blocks) {
    const seen = new Set(), items = [];
    for (const b of blocks) { if (!seen.has(b.key)) { seen.add(b.key); items.push({ ref: b.ref, key: b.key, svg: drawn.get(b.key)?.svg ?? null }); } }
    figBox.hidden = !items.length;
    figList.replaceChildren(...items.map(({ ref, key, svg }) => {
      const li = document.createElement("li"), stem = stemOf(ref);
      li.innerHTML = `<span class="slides-figure-name"></span> <button type="button" class="btn fe-btn" data-svg>Download SVG</button> <button type="button" class="btn fe-btn" data-png>Download PNG</button> <label class="slides-check" data-as-code><input type="checkbox"> ${S.showAsCode}</label> <button type="button" class="btn fe-btn" data-edit>Edit figure</button> <button type="button" class="btn fe-btn" data-replace>Replace source</button> <button type="button" class="btn fe-btn" data-lib-save>${S.libSave}</button>`;
      li.querySelector("[data-svg]").hidden = li.querySelector("[data-png]").hidden = !svg;
      const codable = ["timing", "circuit"].includes(ref.show.view), box = li.querySelector("[data-as-code]");
      box.hidden = !codable; box.querySelector("input").checked = ref.as === "code";
      box.querySelector("input").addEventListener("change", (e) => setForm(ref, e.target.checked));
      li.querySelector("[data-edit]").hidden = !hasSource(ref.source);
      li.querySelector("[data-edit]").addEventListener("click", (e) => openEditor(ref, e.currentTarget));
      li.querySelector("[data-replace]").addEventListener("click", () => replaceFile(ref.source));
      li.querySelector("[data-lib-save]").hidden = !hasSource(ref.source);
      li.querySelector("[data-lib-save]").addEventListener("click", async () => {
        const circuit = await circuitText(ref.source), wave = waves.get(ref.source), shot = drawn.get(key)?.svg ?? "";
        await lib.save(ref.source, "circuit", circuit, ref.show.view === "circuit" ? shot : "");
        if (ref.show.view === "timing" && wave !== undefined) await lib.save(ref.source, "wavedrom", wave, shot);
      });
      // Formats are read from the drawing at click time, so they follow the figure as drawn now.
      mountOutputActions(li, { label: stem, formats: figureFormats(ref, stem, () => drawn.get(key)?.svg ?? null, rasterOf) });
      li.querySelector(".slides-figure-name").textContent = [ref.source, ref.show.view, ref.show.arg, Number.isInteger(ref.frame) ? `frame ${ref.frame}` : null].filter(Boolean).join(", ");
      li.querySelector("[data-svg]").addEventListener("click", () => save(`${stem}.svg`, svg, "image/svg+xml"));
      li.querySelector("[data-png]").addEventListener("click", async () => {
        try { save(`${stem}.png`, await (unitOf(svg) === "cm" ? pngOf(svg) : pngOfPx(svg)), "image/png"); } catch (e) { status.textContent = String(e.message ?? e); }
      });
      return li;
    }));
  }

  /** Equations and circuit blocks of the deck, each with Copy and Export. */
  const othersBox = q(".slides-others"), othersList = othersBox.querySelector("ul");
  function showOthers(keys) {
    const items = keys.filter((k) => /^[DIC]:/.test(k) && drawn.get(k)?.svg);
    othersBox.hidden = !items.length;
    othersList.replaceChildren(...items.map((key) => {
      const li = document.createElement("li"), name = key.slice(2), math = key[0] !== "C";
      const label = document.createElement("span");
      label.className = "slides-figure-name";
      label.textContent = math ? `${key[0] === "D" ? "Equation" : "Formula"}: ${name}` : `Circuit: ${name}`;
      li.append(label);
      const svgOf = () => drawn.get(key)?.svg ?? null;
      mountOutputActions(li, { label: math ? `equation-${name}` : `${name}-circuit`, formats: math ? mathFormats(name, key[0] === "D", svgOf, rasterOf) : circuitFormats(name, svgOf, rasterOf) });
      return li;
    }));
  }
  const rasterOf = (svg) => (unitOf(svg) === "cm" ? pngOf(svg) : pngOfPx(svg));

  const typed = () => { clearTimeout(timer); timer = 0; commit(); store.set(source.value); update(); };
  source.addEventListener("input", () => {
    canvas?.abandon(); bUndo.disabled = false;
    clearTimeout(timer); setReady(false); timer = setTimeout(typed, 250);
  });
  /** The deck as one HTML file, once the text as it is now has been drawn. */
  async function exportText() {
    canvas?.finish();
    for (let seen = null; timer || seen !== drawing;) { if (timer) typed(); seen = drawing; await seen; }   // more may be typed, or drawn, meanwhile
    if (!ready || !last) throw new Error(S.notDrawn);
    return exportHtml({ title: title(), ...last, roles: rolesText() });
  }

  /** A whole new text from a pane, a dialog or the block bar: one undo step. */
  function apply(next) {
    canvas?.finish();
    commit();
    source.value = next;
    commit(); store.set(next);
    return update();
  }
  function step(back) {
    canvas?.finish();
    commit();
    const next = back ? history.undo(source.value) : history.redo(source.value);
    if (next === null) return;
    source.value = committed = next; store.set(next);
    historyState();
    update();
  }
  // The box's caret follows what is chosen on the slide, so the Insert figure and Layout dialogs act there.
  const caretTo = (at) => { if (document.activeElement !== source) source.setSelectionRange?.(at, at); };
  const slideEnd = (i) => { const sl = slidesOf(source.value)[i]; return sl ? sl.start + source.value.slice(sl.start, sl.end).trimEnd().length : source.value.length; };

  // ---- the slide list ----
  const slideList = q(".slides-list");
  let listed = "";
  function listSlides() {
    const titles = slidesOf(source.value).map((sl) => titleOf(source.value, sl) || S.untitled);
    if (titles.join("\n") !== listed) {
      listed = titles.join("\n");
      slideList.replaceChildren(...titles.map((t, i) => {
        const li = document.createElement("li"), b = Object.assign(document.createElement("button"), { type: "button", className: "slides-item", textContent: t });
        b.dataset.index = i;
        li.append(b);
        return li;
      }));
    }
    markSlide();
  }
  function markSlide() {
    for (const [i, li] of [...(slideList.children ?? [])].entries()) li.children[0]?.setAttribute("aria-current", String(i === nav.index));
  }
  const goSlide = (i) => { canvas?.finish(); canvas?.select(null); setView(true); nav.go(i); caretTo(slideEnd(i)); };
  slideList.addEventListener("click", (e) => { const b = e.target.closest("[data-index]"); if (b) goSlide(Number(b.dataset.index)); });
  const SLIDE_OPS = {
    new: (md, i) => newSlide(md, i, S.newSlideText), duplicate: duplicateSlide, delete: deleteSlide,
    up: (md, i) => moveSlide(md, i, -1), down: (md, i) => moveSlide(md, i, 1),
  };
  for (const [id, op] of Object.entries(SLIDE_OPS)) q(`[data-slide="${id}"]`).addEventListener("click", async () => {
    canvas?.finish(); canvas?.select(null);
    const r = op(source.value, nav.index);
    await apply(r.text);
    goSlide(r.index);
  });
  for (const [id, [, snippet]] of Object.entries(SNIPPETS)) q(`[data-block="${id}"]`).addEventListener("click", () => addBlock(snippet));
  /** A new block after the selected one (else at the end of the slide in view), ready to type in. */
  async function addBlock(snippet) {
    canvas.finish();
    const r = insertBlock(source.value, nav.index, canvas.selected, snippet);
    await apply(r.text);
    setView(true);
    canvas.select(r.line);
    if (mode !== "source") canvas.begin(r.line);
  }
  q("[data-picture]").addEventListener("change", async (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    if (!imageType(f.name)) { status.textContent = fill(S.notImage, { name: f.name }); return; }
    await addImage(f);
    if (images.has(f.name)) await addBlock(`![${f.name.replace(/\.[^.]+$/, "")}](${f.name})`);
  });

  // ---- editing on the slide ----
  const format = q(".slides-format"), styleSelect = q("[data-style]");
  const FORMATS = ["bold", "italic", "code"], ACTS = { up: () => canvas.move(-1), down: () => canvas.move(1), source: () => canvas.editSource(), remove: () => canvas.remove() };
  const barButtons = [...FORMATS.map((k) => q(`[data-format="${k}"]`)), ...Object.keys(ACTS).map((a) => q(`[data-act="${a}"]`))];
  let picked = false;
  const PICK_TIP = "Click a block on the slide first";
  const tipFor = (b) => b.setAttribute("data-tip", b.disabled ? PICK_TIP : b.textContent);
  barButtons.forEach(tipFor);
  canvas = installCanvas({
    inner, label: S.blockSourceLabel,
    text: () => source.value,
    live: (next) => { source.value = next; bUndo.disabled = false; setReady(false); store.set(next); listSlides(); },
    commit, render: () => update(), undo: () => step(true), redo: () => step(false), exportWindow: () => openExport(),
    changed: (info) => {
      picked = !!info;
      barButtons.forEach((b, i) => { b.disabled = !info || (i < FORMATS.length && !info.rich); tipFor(b); });
      styleSelect.disabled = !info?.rich;
      showWidth(info?.block ?? null);
      if (!info) return;
      styleSelect.value = info.style;
      const l = linesOf(source.value)[info.block.last];
      caretTo(l.at + l.text.length);
    },
  });
  // S2b: the picked picture's width (Marp's w:).
  const widthBox = q("[data-width]");
  const altBox = q("[data-alt]");
  let widthSpan = null;
  function showWidth(block) {
    const lines = block ? linesOf(source.value) : [], a = lines[block?.first], b = lines[block?.last];
    widthSpan = a && b ? [a.at, b.at + b.text.length] : null;
    const box = widthSpan ? imageBoxAt(source.value, ...widthSpan) : null;
    widthBox.disabled = !box;
    widthBox.value = box?.w ?? "";
    altBox.disabled = !box;
    altBox.value = box?.rest ?? "";
    if (!box) widthSpan = null;
  }
  widthBox.addEventListener("change", () => {
    if (!widthSpan) return;
    const w = Number(widthBox.value);
    apply(setImageBox(source.value, ...widthSpan, { w: w >= 20 ? w : null }));
  });
  altBox.addEventListener("change", () => { if (widthSpan) apply(setImageAlt(source.value, ...widthSpan, altBox.value)); });
  format.addEventListener("mousedown", (e) => { if (e.target.closest("button, [role=listbox]")) e.preventDefault(); });   // the words stay selected, and the style list is not redrawn under the press
  // Caret in the source box and no block picked: the bar formats the selected Markdown.
  const syncBar = () => { if (picked) return; FORMATS.forEach((k) => { const b = q(`[data-format="${k}"]`); b.disabled = document.activeElement !== source; tipFor(b); }); };
  for (const ev of ["focus", "blur"]) source.addEventListener(ev, () => setTimeout(syncBar));
  for (const k of FORMATS) q(`[data-format="${k}"]`).addEventListener("click", () => {
    if (picked) return canvas.format(k);
    if (document.activeElement !== source) return;
    const r = wrapSelection(source.value, source.selectionStart, source.selectionEnd, k);
    source.value = r.text; source.setSelectionRange(r.from, r.to);
    source.dispatchEvent(new Event("input", { bubbles: true }));
  });
  for (const [a, fn] of Object.entries(ACTS)) q(`[data-act="${a}"]`).addEventListener("click", fn);
  styleSelect.addEventListener("change", () => canvas.style(styleSelect.value));
  // In the box, the caret's slide is the one shown.
  const follow = () => {
    const at = source.selectionStart ?? 0, i = slidesOf(source.value).findIndex((sl) => at <= sl.end);
    if (i >= 0 && i !== nav.index) nav.go(i);
  };
  source.addEventListener("keyup", follow);
  source.addEventListener("click", follow);
  source.addEventListener("keydown", (e) => {   // one undo for every way of editing
    const k = e.key.toLowerCase();
    if (!(e.ctrlKey || e.metaKey) || e.altKey || (k !== "z" && k !== "y")) return;
    e.preventDefault(); clearTimeout(timer); store.set(source.value); step(k === "z" && !e.shiftKey);
  });

  // ---- slide, Markdown or both ----
  const work = q(".slides-work"), modeStore = draftStore(own("slides-mode"));
  let mode = "both";
  function setMode(next, keep = true) {
    canvas.finish();
    mode = MODES.some(([id]) => id === next) ? next : "both";
    work.setAttribute("data-mode", mode);
    for (const [id] of MODES) q(`button[data-mode="${id}"]`).setAttribute("aria-pressed", String(id === mode));
    if (keep) modeStore.set(mode);
  }
  for (const [id] of MODES) q(`button[data-mode="${id}"]`).addEventListener("click", () => setMode(id));
  setMode(modeStore.get(), false);
  const focusText = () => (mode === "slides" ? frame.contentWindow.focus?.() : source.focus());

  // S2c: the .bib file is kept with the draft, so that a reload can still number the citations.
  const bibStore = draftStore(own("slides-bib"));
  let bib = bibStore.get() ?? "";
  const setBib = (content) => { bib = content; bibStore.set(content); };
  async function importBib(file) {
    const content = await file.text(), { entries, errors } = bibList(content);
    if (entries.length) setBib(content);
    status.textContent = [entries.length ? fill(S.bibOpened, { name: file.name, n: entries.length }) : S.emptyBib, ...errors].join(" ");
  }
  q("[data-bib]").addEventListener("change", async (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) await importBib(f); });

  installAuthoring({
    bib: () => bib, caret: () => { canvas.finish(); return source.selectionStart ?? source.value.length; },
    root: element, text: () => source.value, index: () => nav.index, selected: () => canvas.selected, apply, goSlide, images, addImage, focusText: () => focusText(),
    deckFigures: () => deckChoices(), library: lib,
    themes: () => deck.themes(), say: (m) => { status.textContent = m; },
  });

  /** S2g: what the deck already has, for one side of a pair: [label, side]. */
  function deckChoices() {
    const out = [], seen = new Set();
    const add = (label, side) => { const k = JSON.stringify(side); if (!seen.has(k)) { seen.add(k); out.push([label, side]); } };
    const refSide = (r) => ({ figure: r.source, view: r.show.view, output: r.show.arg ?? "", frame: r.frame ?? "" });
    for (const b of figureBlocks(source.value)) if (b.ref) add([b.ref.source, b.ref.show.view, b.ref.show.arg].filter(Boolean).join(" "), refSide(b.ref));
    for (const name of stemsOf(attached).keys()) add(`${name} circuit`, { figure: name, view: "circuit", output: "", frame: "" });
    for (const name of stemsOf(waves).keys()) if (attached.has(name)) add(`${name} timing`, { figure: name, view: "timing", output: "", frame: "" });
    for (const name of images.keys()) add(name, { picture: name });
    return out;
  }

  /** A circuit block names an attached file by its name, with or without .json. */
  async function attach(name, content) {
    const into = kindOfJson(content) === "wavedrom" ? waves : attached;
    for (const key of namesOf(name)) into.set(key, content);
    invalidate(drawn, name);   // M2.6: only the blocks that name this source are drawn again
    lib.keep(); lib.refresh();
  }
  /** A picture is used in Markdown by its file name: ![](name.png). */
  async function addImage(file, insert = false) {
    const type = imageType(file.name);
    if (!type) { status.textContent = fill(S.notImage, { name: file.name }); return; }
    if (type === "image/jpeg") {
      // The camera's location, time and device are not kept: the picture is added without its metadata.
      try {
        const { bytes, removed } = stripJpegMetadata(new Uint8Array(await file.arrayBuffer()));
        images.set(file.name, imageDataUrl(bytes, type));
        if (removed) { notice = `Removed location and camera data from ${file.name}.`; status.textContent = notice; }
      } catch (e) { status.textContent = fill(S.notAdded, { name: file.name, error: e.message }); return; }
    } else images.set(file.name, await dataUrl(file, type));
    lib.keep();
    if (insert) {
      const at = source.selectionStart ?? source.value.length;
      source.setRangeText(`![${file.name.replace(/\.[^.]+$/, "")}](${file.name})`, at, source.selectionEnd ?? at, "end");
      commit(); store.set(source.value);
    }
  }
  /** Any file given to the page (chosen, dropped or pasted): by its type. */
  async function take(files, insert = false) {
    for (const f of files) {
      if (imageType(f.name || "")) await addImage(f, insert);
      else if (/\.json$/i.test(f.name)) await attach(f.name, await f.text());
      else if (/\.bib$/i.test(f.name)) await importBib(f);
      else if (/\.(md|markdown|txt)$/i.test(f.name)) { canvas.finish(); commit(); source.value = await f.text(); commit(); store.set(source.value); }
      else status.textContent = fill(S.notUsed, { name: f.name });
    }
    await update();
  }
  q("[data-images]").addEventListener("change", async (e) => { await take(e.target.files); e.target.value = ""; });
  q("[data-circuit]").addEventListener("change", async (e) => { await take(e.target.files); e.target.value = ""; });
  q("[data-wavedrom]").addEventListener("change", async (e) => { await take(e.target.files); e.target.value = ""; });
  q("[data-md]").addEventListener("change", async (e) => { await take(e.target.files); e.target.value = ""; });
  q("[data-save]").addEventListener("click", () => save(`${stem()}.md`, source.value, "text/markdown"));
  source.addEventListener("dragover", (e) => e.preventDefault());
  source.addEventListener("drop", (e) => { if (e.dataTransfer?.files.length) { e.preventDefault(); take([...e.dataTransfer.files], true); } });
  source.addEventListener("paste", (e) => { const f = [...(e.clipboardData?.files ?? [])]; if (f.length) { e.preventDefault(); take(f.map((x) => (x.name ? x : new File([x], `pasted-${Date.now()}.${x.type.split("/")[1]?.replace("svg+xml", "svg") ?? "png"}`, { type: x.type }))), true); } });

  /** An edit from insert.js, the caret left after it. */
  function applyToBox(edit) {
    apply(applyEdit(source.value, edit));
    source.setSelectionRange?.(edit.from + edit.insert.length, edit.from + edit.insert.length);
  }

  /** SL1: show a placed figure as its drawing or as its source code, wherever the block is in the deck. */
  function setForm(ref, code) { apply(setFigureForm(source.value, ref, code)); }

  // Insert figure: the form writes a `figure` block, shown as it will be inserted.
  const insDialog = q("[data-insert-dialog]"), insForm = insDialog.querySelector("form"), insNote = insDialog.querySelector(".slides-note"), insBlock = insDialog.querySelector(".slides-block");
  const field = (n) => insForm.elements[n] ?? insForm.querySelector(`[name="${n}"]`);   // SEL2: the lists are ui-select roots, not form elements
  const circuitNames = () => [...new Set([...EXAMPLES, ...[...attached.keys()].filter((k) => !/\.json$/i.test(k))])];
  let caretAt = 0;
  const formRef = () => refOfForm({ source: field("source").value, view: field("view").value, output: field("output").value, frame: field("frame").value, code: field("code").checked });
  const showBlock = () => {
    const ref = formRef(), kmap = ref.show.view === "kmap";
    insForm.querySelector("[data-output]").hidden = !kmap;
    insForm.querySelector("[data-code]").hidden = !["timing", "circuit"].includes(ref.show.view);
    const { ref: back, errors } = parseFigure(fencedFigure(ref).split("\n").slice(1, -1).join("\n"));
    insBlock.textContent = fencedFigure(ref);
    const note = errors.length ? errors.join(" ") : ref.show.view === "timing" && !waves.has(ref.source) ? `No timing diagram is attached for ${ref.source}.` : "";
    insNote.textContent = note;
    insForm.querySelector('[type="submit"]').disabled = !back;
  };
  async function fillOutputs() {
    const name = field("source").value, out = field("output");
    out.options = []; out.value = "";
    field("view").options = VIEWS.map(([v, t]) => [v, t, v === "timing" && !waves.has(name)]);
    if (field("view").value === "timing" && !waves.has(name)) field("view").value = "circuit";
    try {
      let circuit = attached.get(name);
      if (circuit === undefined && EXAMPLES.includes(name)) circuit = await text(new URL(`examples/${name}.json`, EDITOR));
      pack ??= loadPack((p) => text(new URL(`symbol-pack/${p}`, EDITOR))).catch((e) => { pack = null; throw e; });
      figs ??= loadFigures();
      const { outputs } = portsOf((await figs).designOf(circuit, await pack));
      out.options = outputs.map((o) => [o, o]); out.value = outputs[0] ?? "";
    } catch { /* an unreadable circuit: the figure itself says so when drawn */ }
    showBlock();
  }
  q("[data-insert]").addEventListener("click", async () => {
    caretAt = source.selectionStart ?? source.value.length;
    const names = circuitNames(), src = field("source");
    src.options = names.map((n) => [n, n]); src.value = names[0] ?? "";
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
  const layDialog = q("[data-layout-dialog]"), layForm = layDialog.querySelector("form"), layList = layDialog.querySelector(".slides-layouts"), layNote = layDialog.querySelector(".slides-note"), layClasses = layDialog.querySelector(".slides-classes");
  const sizeOf = (md) => formatOf(/^size:\s*(\S+)\s*$/m.exec(md.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "")?.[1]);
  function listLayouts() {
    const root = getComputedStyle(document.documentElement), roles = figureRolesOf((n) => root.getPropertyValue(n));
    const slide = { ...defaultSlide(), format: sizeOf(source.value) }, current = layoutAt(source.value, caretAt), want = layForm.elements.filter.value.trim().toLowerCase();
    const classes = classAt(source.value, caretAt), on = classes.split(/\s+/);
    layNote.textContent = current ? `Current: ${LAYOUTS[current]?.name ?? current}` : classes ? `Current: ${classes}` : "No layout is set for this slide.";
    layClasses.replaceChildren(...CLASS_LAYOUTS.filter((id) => !want || id.includes(want)).map((id) => {
      const b = Object.assign(document.createElement("button"), { type: "button", className: "slides-layout", textContent: id });
      b.dataset.class = id;
      b.setAttribute("aria-pressed", String(on.includes(id)));
      return b;
    }));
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
  // Class layouts combine (split truth out2), so the window stays open and shows what is on.
  layClasses.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-class]");
    if (!b) return;
    const s = slideAt(source.value, caretAt), start = s.lines[s.first]?.at ?? source.value.length;
    applyToBox(setClass(source.value, caretAt, toggleClass(classAt(source.value, caretAt), b.dataset.class)));
    caretAt = start;
    listLayouts();
    layClasses.querySelector(`[data-class="${b.dataset.class}"]`)?.focus();
  });
  layDialog.querySelector("[data-remove]").addEventListener("click", () => { applyToBox(setLayout(source.value, caretAt, null)); layDialog.close(); });
  for (const d of [insDialog, layDialog]) {
    d.querySelector("[data-cancel]").addEventListener("click", () => d.close());
    d.addEventListener("close", focusText);
  }
  q("[data-sample]").addEventListener("click", () => applyToBox({ from: 0, to: source.value.length, insert: SAMPLE_DECK }));
  // SL2b: pick a Marp theme (ours, default, gaia, uncover, or one added); add a theme from a file or pasted CSS.
  const themeSel = q("[data-theme]");
  const fillThemes = (pick) => { themeSel.options = deck.themes().map((n) => [n, n]); if (pick) themeSel.value = pick; };
  fillThemes();
  themeSel.addEventListener("change", () => applyToBox(themeEdit(source.value, themeSel.value)));
  // SL2c2: the Theme pane is the theme builder (no dialog). "Add theme" in the toolbar opens it. Choices come from the site tokens only.
  const FIELDS = BUILDER_FIELDS, buildDialog = q("[data-build-pane]");
  const bmsg = buildDialog.querySelector("[data-build-msg]"), bspec = () => Object.fromEntries(FIELDS.map(([k]) => [k, buildDialog.querySelector(`[data-b="${k}"]`).value.trim()]));
  const setField = (k, v) => { buildDialog.querySelector(`[data-b="${k}"]`).value = String(v); };
  for (const [k, , kind] of FIELDS) {
    const f = buildDialog.querySelector(`[data-b="${k}"]`);
    if (kind === "colour") f.options = COLOURS;
    if (kind === "font") f.options = FONTS;
    if (kind !== "text") setField(k, DEFAULTS[k]);
  }
  // Live preview: a sample slide in a sandboxed frame (no script), built from the same CSS the theme gets, with the site's roles.
  const preview = buildDialog.querySelector("[data-build-preview]");
  const previewDoc = (css) => `<!doctype html><html><head><meta charset="utf-8"><style>:root{${rolesText()}}html,body{margin:0;overflow:hidden;background:var(--role-surface)}</style><style>${css}</style><style>section{width:1280px;height:720px;zoom:.25;box-sizing:border-box;overflow:hidden}</style></head><body><section><h1>Heading</h1><p>Body text with <a href="#">a link</a>.</p><pre><code>x = 1</code></pre></section></body></html>`;
  const paintPreview = () => { const css = previewCss(bspec()); preview.srcdoc = css ? previewDoc(css) : ""; };
  for (const [k] of FIELDS) { const f = buildDialog.querySelector(`[data-b="${k}"]`); f.addEventListener("input", paintPreview); f.addEventListener("change", paintPreview); }
  paintPreview();
  q("[data-theme-load]").addEventListener("click", () => {
    const p = panes.listedNow().find((x) => x.title === S.paneTheme);
    if (p) panes.setOpen(p.el, true);
    buildDialog.querySelector('[data-b="name"]').focus();
  });
  q("[data-add-box]").addEventListener("click", () => { const r = addBox(source.value, slideEnd(nav.index), { x: 80, y: 80, w: 300, h: 100, text: "Text" }); applyToBox({ from: 0, to: source.value.length, insert: r.text }); });
  buildDialog.querySelector("[data-build-add]").addEventListener("click", () => {
    const b = buildTheme(bspec(), deck.themes());
    if (!b.ok) { bmsg.textContent = b.errors.join(" "); return; }
    const r = deck.addTheme(b.css);
    if (!r.ok) { bmsg.textContent = r.errors.join(" "); return; }
    fillThemes(r.name); applyToBox(themeEdit(source.value, r.name)); bmsg.textContent = "";
  });
  buildDialog.querySelector("[data-build-save]").addEventListener("click", () => {
    const b = buildTheme(bspec());
    if (!b.ok) { bmsg.textContent = b.errors.join(" "); return; }
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([b.css], { type: "text/css" })), download: `${b.name}.css` });
    a.click(); URL.revokeObjectURL(a.href);
  });
  // Paste or open a theme CSS (a theme from elsewhere, refused if it loads from the web). A builder theme fills the form.
  const themeCss = buildDialog.querySelector("[data-theme-css]"), themeMsg = buildDialog.querySelector("[data-theme-msg]");
  buildDialog.querySelector("[data-theme-file]").addEventListener("change", async (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    themeCss.value = await f.text();
    const s = readSpec(themeCss.value);
    if (s) for (const [k] of FIELDS) setField(k, s[k]);
    paintPreview();
  });
  buildDialog.querySelector("[data-theme-add]").addEventListener("click", () => {
    const r = deck.addTheme(themeCss.value);
    if (!r.ok) { themeMsg.textContent = r.errors.join(" "); return; }
    fillThemes(r.name); applyToBox(themeEdit(source.value, r.name)); themeMsg.textContent = "";
  });

  // SL2c: per-slide background and text colour (theme tokens), emoji, speaker notes, fit-to-slide title.
  const bgSel = q("[data-bg]"), fgSel = q("[data-fg]"), emojiSel = q("[data-emoji]");
  const opts = (first) => [["", first], ...TOKENS.map(([n, v]) => [v, n])];
  bgSel.options = opts("Background"); fgSel.options = opts("Text colour");
  emojiSel.options = [["", "Emoji"], ...EMOJI.map((e) => [e, e])];
  const caret = () => source.selectionStart ?? 0;
  const syncPick = () => { bgSel.value = directiveAt(source.value, caret(), "backgroundColor") ?? ""; fgSel.value = directiveAt(source.value, caret(), "color") ?? ""; };
  source.addEventListener("keyup", syncPick); source.addEventListener("click", syncPick);
  bgSel.addEventListener("change", () => applyToBox(setBackground(source.value, caret(), bgSel.value || null)));
  fgSel.addEventListener("change", () => applyToBox(setColor(source.value, caret(), fgSel.value || null)));
  emojiSel.addEventListener("change", () => { if (emojiSel.value) applyToBox(insertAt(caret(), emojiSel.value)); emojiSel.value = ""; });
  q("[data-fit]").addEventListener("click", () => applyToBox(toggleFit(source.value, caret())));
  const notesDialog = Object.assign(document.createElement("dialog"), { className: "slides-dialog" });
  notesDialog.innerHTML = `<form method="dialog"><h2>Speaker notes</h2><textarea data-notes-text rows="8" aria-label="Speaker notes for this slide"></textarea><button type="button" class="${BUTTON}" data-notes-save>Save</button><button type="button" class="${BUTTON}" data-notes-cancel>Close</button></form>`;
  document.body.append(notesDialog);
  const notesText = notesDialog.querySelector("[data-notes-text]");
  let notesAtCaret = 0;
  q("[data-notes]").addEventListener("click", () => { notesAtCaret = caret(); notesText.value = notesAt(source.value, notesAtCaret); notesDialog.showModal(); notesText.focus(); });
  notesDialog.querySelector("[data-notes-cancel]").addEventListener("click", () => notesDialog.close());
  notesDialog.querySelector("[data-notes-save]").addEventListener("click", () => { applyToBox(setNotes(source.value, notesAtCaret, notesText.value)); notesDialog.close(); });

  // ---- the deck as a folder or ZIP (M2.6) ----
  let project = null;   // an opened project's other files and details (PX1.5); a save writes them back unchanged
  const deckState = () => ({ markdown: source.value, circuits: stemsOf(attached), waves: stemsOf(waves), images, bib, project });
  /** Replace the whole deck: the text, the attached sources and the pictures. */
  async function useDeck(d, from) {
    closeEditor();
    canvas.abandon(); canvas.select(null); history.clear();
    attached.clear(); waves.clear(); images.clear(); drawn.clear(); taken.clear();
    for (const [n, t] of d.circuits) for (const k of namesOf(n)) attached.set(k, t);
    for (const [n, t] of d.waves) for (const k of namesOf(n)) waves.set(k, t);
    for (const [n, u] of d.images) images.set(n, u);
    project = d.project ?? null;
    lib.keep(); lib.refresh();
    setBib(d.bib ?? "");
    source.value = committed = d.markdown; store.set(source.value);
    historyState();
    await update();
    const kept = (d.project?.before.length ?? 0) + (d.project?.after.length ?? 0);
    const note = `Opened ${from}: ${d.circuits.size} circuit(s), ${d.waves.size} timing diagram(s), ${d.images.size} picture(s).${kept ? ` The other ${kept} file(s) of the project are kept when you save.` : ""}`;
    status.textContent = [note, ...d.problems].join(" ");
    status.title = status.textContent;
  }
  const failed = (e) => { status.textContent = e?.code ? `Could not open the ZIP: ${e.message}` : String(e?.message ?? e); };
  q("[data-open-deck]").addEventListener("click", () => q("[data-zip]").click());
  q("[data-zip]").addEventListener("change", async (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (f) try { await useDeck(await openDeckZip(f), f.name); } catch (err) { failed(err); }
  });
  q("[data-open-folder]").addEventListener("click", () => q("[data-folder]").click());
  q("[data-folder]").addEventListener("change", async (e) => {
    const list = [...e.target.files]; e.target.value = "";
    if (!list.length) return;
    try {
      const files = await Promise.all(list.map(async (f) => ({ name: f.webkitRelativePath || f.name, data: new Uint8Array(await f.arrayBuffer()) })));
      await useDeck(await openDeckFiles(files), (list[0].webkitRelativePath || "").split("/")[0] || "the folder");
    } catch (err) { failed(err); }
  });
  q("[data-save-deck]").addEventListener("click", async () => {
    drawerLink?.flush();
    try { save("deck.zip", await buildDeckZip(deckState()), "application/zip"); } catch (err) { failed(err); }
  });
  const bFolder = q("[data-save-folder]");
  bFolder.hidden = typeof window.showDirectoryPicker !== "function";   // the browser's folder picker is not in every browser
  bFolder.addEventListener("click", async () => {
    drawerLink?.flush();
    try {
      const root = await window.showDirectoryPicker({ mode: "readwrite" });
      for (const f of deckFiles(deckState())) {
        const parts = f.path.replace(/^deck\//, "").split("/");
        let dir = root;
        for (const d of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(d, { create: true });
        const w = await (await dir.getFileHandle(parts.at(-1), { create: true })).createWritable();
        await w.write(f.data); await w.close();
      }
      status.textContent = S.savedFolder;
    } catch (err) { if (err?.name !== "AbortError") failed(err); }
  });

  // ---- Edit figure: the Workbench in a drawer, through interface 1 only (M2.6) ----
  const drawer = q("[data-drawer]"), drawerNote = q("[data-drawer-note]"), drawerMount = q(".slides-drawer-mount"), host = q(".slides-work");
  let editor = null, drawerLink = null, drawerOpener = null, pushTimer = 0;
  const hasSource = (name) => attached.has(name) || EXAMPLES.includes(name);
  /** The source text under a name: an attached file, else the example. */
  const circuitText = async (name) => attached.get(name) ?? (EXAMPLES.includes(name) ? text(new URL(`examples/${name}.json`, EDITOR)) : undefined);
  /** The drawer's change reaches the deck: the named blocks are drawn again, the others stay. */
  function setSource(name, kind, content) {
    for (const k of namesOf(name)) (kind === "wavedrom" ? waves : attached).set(k, content);
    invalidate(drawn, name);
    lib.keep();
    clearTimeout(pushTimer); pushTimer = setTimeout(update, 250);
  }
  /** Mounted with the circuit to open, so the Workbench's start dialog never shows; later sources go in by load(). */
  async function mountEditor(circuit) {
    for (const href of EDITOR_CSS) {
      const url = new URL(href, import.meta.url).href;
      if (![...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => l.href === url)) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: url }));
    }
    const { mount: mountWorkbench } = await import("../../figure-editor/src/index.js");
    return mountWorkbench(drawerMount, { ...editStorage, migrate: false, open: URL.createObjectURL(new Blob([circuit], { type: "application/json" })), pack: new URL("../../schematic-editor/symbol-pack/", import.meta.url).href });
  }
  async function openEditor(ref, opener) {
    const name = ref.source;
    drawerLink?.flush(); drawerLink?.stop(); drawerLink = null;
    drawerOpener = opener ?? null;
    host.classList.add("slides-editing");
    drawer.hidden = false;
    drawer.querySelector("h2").textContent = fill(S.editFigure, { name });
    drawerNote.textContent = S.loading;
    const dc = drawer.querySelector("[data-drawer-code]"), dcBox = dc.querySelector("input");
    dc.hidden = !["timing", "circuit"].includes(ref.show.view); dcBox.checked = ref.as === "code";
    dcBox.onchange = () => { ref = { ...ref, as: dcBox.checked ? "code" : undefined }; setForm({ ...ref }, dcBox.checked); };
    drawer.querySelector("h2").focus();
    try {
      const circuit = await circuitText(name);
      if (circuit === undefined) throw new Error(`Source not found: ${name}`);
      const wave = waves.get(name);
      if (editor) editor.load("circuit", circuit); else editor = await mountEditor(circuit);
      if (wave !== undefined) editor.load("wavedrom", wave);
      drawerLink = connectEdit(editor, { wavedrom: wave !== undefined, onSource: (kind, t) => setSource(name, kind, t) });
      drawerNote.textContent = S.editReach;
    } catch (e) { drawerNote.textContent = String(e?.message ?? e); }
  }
  function closeEditor() {
    if (drawer.hidden) return;
    drawerLink?.flush(); drawerLink?.stop(); drawerLink = null;
    drawer.hidden = true;
    host.classList.remove("slides-editing");
    const back = drawerOpener?.isConnected && !drawerOpener.hidden ? drawerOpener : source;
    back.focus();
    drawerOpener = null;
  }
  q("[data-drawer-close]").addEventListener("click", closeEditor);
  drawer.addEventListener("keydown", (e) => { if (e.key === "Escape" && e.target.matches("[data-drawer-close], .slides-drawer-head *")) closeEditor(); });

  /** Replace source: a circuit or timing diagram saved elsewhere takes the place of the one this name has in the deck. */
  function replaceFile(name) {
    const input = Object.assign(document.createElement("input"), { type: "file", accept: ".json,application/json" });
    input.addEventListener("change", async () => {
      const f = input.files[0];
      if (!f) return;
      const r = replaceSource(await f.text());
      if (r.error) { status.textContent = r.error; return; }
      if (!drawer.hidden && drawer.querySelector("h2").textContent === fill(S.editFigure, { name })) closeEditor();
      await attach(`${name}.json`, r.text);
      await update();
      status.textContent = fill(S.replaced, { kind: r.kind === "wavedrom" ? S.kindTiming : S.kindCircuit, name, file: f.name });
    });
    input.click();
  }

  const print = () => { if (mode === "source") setMode("both", false); canvas.finish(); setView(false); frame.contentWindow.focus(); frame.contentWindow.print(); };
  const present = () => { if (mode === "source") setMode("both", false); canvas.finish(); canvas.select(null); setView(true); frame.contentWindow.focus(); nav.full(); };
  const title = () => (/^#{1,2}\s+(.+)$/m.exec(source.value)?.[1] ?? "Slides").replace(/[*_`$]/g, "");
  const download = () => { if (last) save(`${stem()}.html`, exportHtml({ title: title(), ...last, roles: rolesText() }), "text/html"); };
  q("[data-prev]").addEventListener("click", () => { setView(true); nav.prev(); });
  q("[data-next]").addEventListener("click", () => { setView(true); nav.next(); });
  bView.addEventListener("click", () => setView(bView.getAttribute("aria-pressed") !== "true"));
  q("[data-present]").addEventListener("click", present);
  bPrint.addEventListener("click", print);
  // ---- Export window (made on first use), Keys, and their shortcuts
  let xw = null;
  async function openExport() {
    drawerLink?.flush();
    if (!xw) {
      const { createExportWindow } = await import("../../shared/src/editor/shell/export-window.js");
      xw ??= createExportWindow({   // a second press may have come while the module loaded
        root: shell.el, buttonClass: BUTTON, status: (msg) => { status.textContent = msg; },
        provider: slidesExports({
          stem, save, html: exportText,
          markdown: () => source.value,
          deck: () => buildDeckZip(deckState()),
        }),
      });
    }
    xw.open();
  }
  const commands = { undo: () => step(true), redo: () => step(false), open: () => q("[data-md]").click(), exportWindow: openExport, help: () => shell.keys.toggle() };
  shell.el.addEventListener("click", (e) => { const b = e.target.closest("[data-cmd]"); if (b && !b.disabled) commands[b.getAttribute("data-cmd")]?.(); });
  const onKey = (e) => {
    if (e.target.closest?.("dialog, .slides-drawer")) return;   // the drawer's Workbench has its own keys
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), t = e.target;
    if (mod && !e.altKey && (k === "z" || k === "y") && !(/^(input|textarea|select)$/i.test(t?.tagName) || t?.isContentEditable)) { e.preventDefault(); step(k === "z" && !e.shiftKey); }   // native undo would skip the store
    else if (mod && e.key === "Enter") { e.preventDefault(); openExport(); }
    else if (e.key === "?" && !/^(input|textarea|select)$/i.test(e.target.tagName)) { e.preventDefault(); shell.keys.toggle(); }
  };
  element.addEventListener("keydown", onKey);
  // The shared shell's icon rail and flyout; which pane is open is kept.
  const railStore = draftStore(own("slides-rail"));
  const saved = () => { try { return JSON.parse(railStore.get()); } catch { return null; } };
  const rail = normalizeRail(saved() ?? { open: { slide: ["slides"] } });
  const panes = shell.mountPanes({ root: shell.el, rail, getView: () => "slide", sheet: false, save: () => railStore.set(JSON.stringify(rail)) });
  placeFileCommands(element);
  panes.railShow();
  historyState();
  // S2d: the attached files and pictures of the draft come back; a host's own text brings its own.
  if (options.initial?.text === undefined) await lib.restore();
  lib.refresh();
  q(".slides-library").addEventListener("pointerenter", () => lib.refresh());   // another tab may have saved a figure
  await update();

  return { print, present, openEditor, closeEditor, deckState, exportText, useDeck, replaceFile, download, attach, drawn, waves, addImage, update, source, frame, images, nav, canvas, destroy() { canvas.destroy(); clearTimeout(timer); clearTimeout(pushTimer); drawerLink?.stop(); latest++; stopTheme(); element.removeEventListener("keydown", onKey); shell.destroy(); element.replaceChildren(); } };
}
