// The Markdown to LaTeX page (tools/md-to-latex/index.qmd). Markdown in (pasted, or a .md or .qmd file), a complete .tex out:
// copy, download, a live LaTeX preview and a warnings list. Nothing is stored. Stand-alone: it is not a tool-interface module.
// MDLSTYLE: the Engineering Requirement look. The shared form column and cards (form-card.css), the shared select (ui-select)
// and the shared buttons (ui.css). Only layout is local (md-to-latex.css); colours and fonts are roles and tokens.
import { S, fill } from "./strings.js";
import { CLASSES, MAX_BYTES, isSourceName, texName, toDocument } from "./convert.js";
import { createUiSelect } from "../../shared/src/editor/ui-select.js";

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "text") n.textContent = v;
    else if (k === "on") for (const [ev, fn] of Object.entries(v)) n.addEventListener(ev, fn);
    else n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
// A shared form card: a section heading, an optional tinted hint line (ui-note), then the card's content.
const card = (heading, hint, ...kids) => h("section", { class: "ui-form-card" }, heading, hint ? h("p", { class: "ui-note", text: hint }) : null, ...kids);

/** Mount the page into `element`. Returns nothing; all state lives in the page. */
export function mount(element) {
  let current = { tex: "", warnings: [], figures: [], cites: [] }, fileName = "";
  const src = h("textarea", { id: "mdl-src", class: "ui-input mdl-src", rows: "14", spellcheck: "false", placeholder: S.placeholder, "aria-label": S.pasteLabel });
  const file = h("input", { id: "mdl-file", type: "file", accept: ".md,.qmd", "aria-label": S.fileLabel });
  const cls = createUiSelect(document, {
    options: CLASSES.map((c) => [c, c === "IEEEtran" ? S.classIeee : c === "corporate" ? S.classCorporate : S.classArticle]),
    value: CLASSES[0], label: S.classLabel, extra: { id: "mdl-class" },
  });
  const status = h("p", { class: "ui-note mdl-status", role: "status" });
  const preview = h("pre", { class: "mdl-preview", id: "mdl-preview", tabindex: "0" });
  const warnings = h("ul", { class: "mdl-warnings" });
  const named = h("div", { class: "mdl-named" });

  let timer = 0;   // typing re-converts after a short pause, not on every key
  /** The LaTeX of the text as it is now; without any, says why and returns false. */
  const ready = () => {
    if (timer) run();
    if (!current.tex) status.textContent = src.value.trim() ? S.failed : S.empty;
    return !!current.tex;
  };
  const copy = h("button", { type: "button", class: "ui-btn is-primary", text: S.copy, on: { click: async () => {
    if (!ready()) return;
    try { await navigator.clipboard.writeText(current.tex); status.textContent = S.copied; }
    catch {
      const range = document.createRange(); range.selectNodeContents(preview);
      const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
      status.textContent = S.copyFailed;
    }
  } } });
  const download = h("button", { type: "button", class: "ui-btn", text: S.download, on: { click: () => {
    if (!ready()) return;
    const url = URL.createObjectURL(new Blob([current.tex], { type: "application/x-tex" }));
    const a = h("a", { href: url, download: texName(fileName) });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } } });

  const list = (items) => (items.length ? h("ul", {}, ...items.map((t) => h("li", { text: t }))) : h("p", { class: "ui-form-empty", text: S.none }));

  const show = () => {
    preview.textContent = current.tex;
    warnings.replaceChildren(...current.warnings.map((w) => h("li", { text: w.line ? fill(S.atLine, { n: w.line, message: w.message }) : w.message })));
    if (!current.warnings.length) warnings.replaceChildren(h("li", { text: S.noWarnings }));
    named.replaceChildren(
      h("p", { class: "ui-note", text: S.figuresNamed }), list(current.figures),
      h("p", { class: "ui-note", text: S.citesNamed }), list(current.cites),
    );
    status.textContent = current.warnings.length ? fill(S.status, { n: current.warnings.length }) : S.noWarnings;
  };

  const run = () => {
    clearTimeout(timer); timer = 0;
    const md = src.value;
    if (!md.trim()) {
      current = { tex: "", warnings: [], figures: [], cites: [] };
      show(); status.textContent = S.empty; return;
    }
    try { current = toDocument(md, { cls: cls.value }); }
    catch { current = { tex: "", warnings: [{ code: "failed", message: S.failed }], figures: [], cites: [] }; }
    show();
  };

  const forget = () => { fileName = ""; file.value = ""; };   // the text is no longer that file's: the download name follows
  src.addEventListener("paste", () => { if (src.selectionStart === 0 && src.selectionEnd === src.value.length) forget(); });
  src.addEventListener("input", () => {
    if (!src.value) forget();
    clearTimeout(timer); timer = setTimeout(run, 250);
  });
  cls.addEventListener("change", run);
  file.addEventListener("change", async () => {
    const f = file.files?.[0];
    if (!f) return;
    if (!isSourceName(f.name)) { status.textContent = S.notMarkdown; return; }
    if (f.size > MAX_BYTES) { status.textContent = S.tooBig; return; }
    fileName = f.name;
    src.value = await f.text();
    run();
  });

  element.replaceChildren(
    h("div", { class: "ui-form mdl-form" },
      card(h("h3", { text: S.inputHead }), S.intro,
        h("div", { class: "mdl-row" }, h("label", { for: "mdl-file", class: "ui-label", text: S.fileLabel }), file),
        h("div", { class: "mdl-row" }, h("span", { class: "ui-label", text: S.classLabel }), cls),
        h("label", { for: "mdl-src", class: "ui-label", text: S.pasteLabel }),
        src,
        h("div", { class: "mdl-row" }, copy, download),
        status),
      card(h("h3", { text: S.outputHead }), null,
        h("h4", { text: S.previewHead }), h("p", { class: "ui-note", text: S.previewHelp }), preview),
      card(h("h3", { text: S.warnHead }), null, warnings),
      card(h("h3", { text: S.namedHead }), null, named),
    ),
  );
  run();
}
