// PX1.3: the Open project window and the drop target. Text is only ever set with textContent (file names and reasons come from the file).
// `review(bytes)` and `apply(review, take)` are the page's: this module draws the review, takes the choice and reports the result.
// The strings are unapproved (PX1 plan, section 7; listed in docs/batches/PX1.3.md).
import { fill, IMPORTUI } from "./strings.js";
import { ZIP_LIMITS } from "../../shared/src/zip-read.js";

const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else n.setAttribute(k, v); }
  n.append(...kids);
  return n;
};

/**
 * @param {{ root: Element, buttonClass: string, review: (bytes: Uint8Array) => Promise<object>, apply: (review: object, take: Set<string>) => { ok: boolean, error?: string }, done: (result: object, review: object) => void, pick: () => void, status: (msg: string, error?: boolean) => void }} o
 * @returns {{ open(file: File): Promise<void>, pick: () => void }}
 */
export function createProjectImport({ root, buttonClass, review, apply, done, pick, status }) {
  const dialog = el("dialog", { class: "fe-export-dialog fe-import-dialog", "aria-labelledby": "fe-import-title" });
  root.append(dialog);
  let current = null, busy = false;

  const close = () => { if (dialog.open) dialog.close(); current = null; };
  dialog.addEventListener("cancel", () => { current = null; });

  function show(children, focus) {
    dialog.replaceChildren(...children);
    if (!dialog.open) dialog.showModal();
    (focus ? dialog.querySelector(focus) : null)?.focus();
  }
  const title = () => el("h2", { id: "fe-import-title", text: IMPORTUI.openProject });
  const button = (text, props = {}) => el("button", { type: "button", class: `${buttonClass} ${props.class ?? ""}`.trim(), ...Object.fromEntries(Object.entries(props).filter(([k]) => k !== "class")), text });

  function refusal(name, problems) {
    const fatal = problems.filter((p) => p.level === "fatal");
    const list = el("ul", { class: "fe-import-reasons", role: "alert" }, ...(fatal.length ? fatal : problems).map((p) => el("li", { text: p.message })));
    const again = button(IMPORTUI.chooseAnotherFile, { class: "fe-import-again" });
    const cancel = button(IMPORTUI.cancel, { class: "fe-import-cancel" });
    again.addEventListener("click", () => { close(); pick(); });
    cancel.addEventListener("click", close);
    show([title(), el("p", { class: "fe-import-file", text: fill(IMPORTUI.wasNotOpenedNothingWas, { name }) }), list, el("div", { class: "fe-export-options fe-export-end" }, again, cancel)], ".fe-import-cancel");
  }

  function choose(r, fileName) {
    current = r;
    const boxes = [];
    const rows = r.parts.map((p, i) => {
      const id = `fe-import-part-${i}`;
      const box = el("input", { type: "checkbox", id, "data-part": p.part, ...(p.status === "skipped" ? { disabled: "" } : { checked: "" }) });
      boxes.push(box);
      const detail = p.status === "skipped" ? fill(IMPORTUI.skipped, { reason: p.reason }) : [p.label, p.reason, p.replaces ? IMPORTUI.replacesWhatIsOpen : ""].filter(Boolean).join("; ");
      return el("li", { class: "fe-import-part", "data-status": p.status }, box, el("label", { for: id }, el("span", { class: "fe-import-title", text: p.title }), " ", el("span", { class: "fe-import-detail", text: detail })));
    });
    const replaces = r.parts.filter((p) => p.replaces).map((p) => p.title);
    const go = button(replaces.length ? IMPORTUI.replaceCurrent : IMPORTUI.open, { class: "fe-import-go" });
    const cancel = button(IMPORTUI.cancel, { class: "fe-import-cancel" });
    const sync = () => { go.disabled = !boxes.some((b) => b.checked && !b.disabled); };
    for (const b of boxes) b.addEventListener("change", sync);
    cancel.addEventListener("click", close);
    go.addEventListener("click", () => {
      const take = new Set(boxes.filter((b) => b.checked && !b.disabled).map((b) => b.dataset.part));
      const result = apply(r, take);
      if (!result.ok) {
        const msg = el("p", { class: "fe-import-error", role: "alert", text: result.error ?? IMPORTUI.nothingWasChanged });
        dialog.querySelector(".fe-import-error")?.remove();
        dialog.querySelector(".fe-import-reasons, .fe-import-parts").before(msg);
        status(result.error ?? IMPORTUI.nothingWasChanged, true);
        return;
      }
      close();
      done(result, r);
    });
    const kids = [title(), el("p", { class: "fe-import-file", text: r.name ?? fileName })];
    if (r.note) kids.push(el("p", { class: "fe-import-note", role: "status", text: r.note }));
    kids.push(el("ul", { class: "fe-import-parts" }, ...rows));
    if (replaces.length) kids.push(el("p", { class: "fe-import-replaces", text: fill(IMPORTUI.replacesTheEarlierCircuitIs, { list: replaces.join(", ") }) }));
    kids.push(el("div", { class: "fe-export-options fe-export-end" }, cancel, go));
    sync();
    show(kids, replaces.length ? ".fe-import-cancel" : ".fe-import-go");
  }

  async function open(file) {
    if (busy) return;
    busy = true;
    try {
      if (file.size > ZIP_LIMITS.file) { refusal(file.name, [{ level: "fatal", message: IMPORTUI.overTheSizeLimits }]); return; }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const r = await review(bytes);
      if (!r.ok) refusal(file.name, r.problems); else choose(r, file.name);
    } catch (e) {
      refusal(file.name, [{ level: "fatal", message: fill(IMPORTUI.couldNotReadTheFile, { message: e.message }) }]);
    } finally { busy = false; }
  }

  // A ZIP dropped on the editor opens as a project. Other drops (a circuit file, an image) are left to whoever handles them.
  const zipDrag = (e) => {
    const t = e.dataTransfer; if (!t || ![...(t.types ?? [])].includes(IMPORTUI.files)) return false;
    const items = [...(t.items ?? [])];
    return items.length === 0 || items.some((i) => /zip/i.test(i.type ?? "") || i.type === "");
  };
  let depth = 0;
  root.addEventListener("dragenter", (e) => { if (zipDrag(e)) { depth++; root.classList.add("fe-dropping"); } });
  root.addEventListener("dragover", (e) => { if (zipDrag(e)) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } });
  root.addEventListener("dragleave", () => { depth = Math.max(0, depth - 1); if (!depth) root.classList.remove("fe-dropping"); });
  root.addEventListener("drop", (e) => {
    depth = 0; root.classList.remove("fe-dropping");
    const f = [...(e.dataTransfer?.files ?? [])].find((x) => /\.zip$/i.test(x.name) || x.type === "application/zip" || x.type === "application/x-zip-compressed");
    if (!f) return;
    e.preventDefault();
    open(f);
  });

  return { open, pick };
}
