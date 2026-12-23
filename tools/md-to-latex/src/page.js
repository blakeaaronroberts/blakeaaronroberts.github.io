// The Markdown to LaTeX page (tools/md-to-latex/index.qmd). Markdown in (pasted, or a .md or .qmd file), a complete .tex out:
// copy, download, a live LaTeX preview and a warnings list. Nothing is stored. Stand-alone: it is not a tool-interface module.
import { S, fill } from "./strings.js";
import { CLASSES, MAX_BYTES, isSourceName, texName, toDocument } from "./convert.js";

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

/** Mount the page into `element`. Returns nothing; all state lives in the page. */
export function mount(element) {
  let current = { tex: "", warnings: [], figures: [], cites: [] }, fileName = "";
  const src = h("textarea", { id: "mdl-src", class: "mdl-src", rows: "14", spellcheck: "false", placeholder: S.placeholder, "aria-label": S.pasteLabel });
  const file = h("input", { id: "mdl-file", type: "file", accept: ".md,.qmd", "aria-label": S.fileLabel });
  const cls = h("select", { id: "mdl-class", "aria-label": S.classLabel }, ...CLASSES.map((c) => h("option", { value: c, text: c === "IEEEtran" ? S.classIeee : c === "corporate" ? S.classCorporate : S.classArticle })));
  const status = h("p", { class: "mdl-status", role: "status" });
  const preview = h("pre", { class: "mdl-preview", id: "mdl-preview", tabindex: "0" });
  const warnings = h("ul", { class: "mdl-warnings" });
  const named = h("div", { class: "mdl-named" });

  const copy = h("button", { type: "button", text: S.copy, on: { click: async () => {
    try { await navigator.clipboard.writeText(current.tex); status.textContent = S.copied; }
    catch {
      const range = document.createRange(); range.selectNodeContents(preview);
      const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
      status.textContent = S.copyFailed;
    }
  } } });
  const download = h("button", { type: "button", text: S.download, on: { click: () => {
    const url = URL.createObjectURL(new Blob([current.tex], { type: "application/x-tex" }));
    const a = h("a", { href: url, download: texName(fileName) });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } } });

  const list = (items) => (items.length ? h("ul", {}, ...items.map((t) => h("li", { text: t }))) : h("p", { text: S.none }));

  const show = () => {
    preview.textContent = current.tex;
    warnings.replaceChildren(...current.warnings.map((w) => h("li", { text: w.line ? fill(S.atLine, { n: w.line, message: w.message }) : w.message })));
    if (!current.warnings.length) warnings.replaceChildren(h("li", { text: S.noWarnings }));
    named.replaceChildren(
      h("h4", { text: S.namedHead }),
      h("p", { text: S.figuresNamed }), list(current.figures),
      h("p", { text: S.citesNamed }), list(current.cites),
    );
    status.textContent = current.warnings.length ? fill(S.status, { n: current.warnings.length }) : S.noWarnings;
  };

  const run = () => {
    const md = src.value;
    if (!md.trim()) {
      current = { tex: "", warnings: [], figures: [], cites: [] };
      show(); status.textContent = S.empty; return;
    }
    try { current = toDocument(md, { cls: cls.value }); }
    catch { current = { tex: "", warnings: [{ code: "failed", message: S.failed }], figures: [], cites: [] }; }
    show();
  };

  let timer = 0;   // typing re-converts after a short pause, not on every key
  src.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 250); });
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
    h("p", { class: "mdl-intro", text: S.intro }),
    h("div", { class: "mdl-row" }, h("label", { for: "mdl-file", text: S.fileLabel }), file),
    h("div", { class: "mdl-row" }, h("label", { for: "mdl-class", text: S.classLabel }), cls),
    h("label", { for: "mdl-src", text: S.pasteLabel }),
    src,
    h("div", { class: "mdl-row" }, copy, download),
    status,
    h("h3", { text: S.previewHead }), h("p", { class: "mdl-help", text: S.previewHelp }), preview,
    h("h3", { text: S.warnHead }), warnings,
    named,
  );
  run();
}
