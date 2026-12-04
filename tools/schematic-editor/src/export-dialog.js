// PX1.4: the Export window. One window for every export: what to export (left), its contents and options (middle), the files that
// would be written with sizes (right), and a foot with a summary line, Cancel and Export. The strings are unapproved (listed in
// docs/batches/PX1.4.md). Text from outside (file names, reasons) is only ever set with textContent.
// The DOM-free helpers are exported for the tests; `createExportWindow` draws the window. What each target holds, which files it
// writes and how it writes them is the page's: it is passed in as a `provider` (see below).

const TITLES = { project: "Project", figures: "Figures", hardware: "Hardware", data: "Data", slides: "Slides (Markdown)" };

/** 999 B, 1.5 kB, 310 kB, 2.4 MB (decimal). */
export function formatSize(n) {
  if (n < 1000) return `${n} B`;
  if (n < 1e6) return n < 1e4 ? `${(n / 1000).toFixed(1)} kB` : `${Math.round(n / 1000)} kB`;
  return `${(n / 1e6).toFixed(1)} MB`;
}

/** "14 files, about 310 kB". */
export function summaryLine(files) {
  if (!files.length) return "No files";
  const total = files.reduce((s, f) => s + (f.size || 0), 0);
  return `${files.length} file${files.length === 1 ? "" : "s"}, about ${formatSize(total)}`;
}

/**
 * The file tree as flat rows in reading order: `project.json` first, the other files of a folder, then its sub-folders (each followed
 * by its own). A row is { dir, depth, name, path, size?, group?, data? }.
 */
export function fileTree(files) {
  const rows = [];
  const walk = (list, base, depth) => {
    const here = list.filter((f) => !f.path.slice(base.length).includes("/"));
    here.sort((a, b) => (a.path === "project.json" ? -1 : b.path === "project.json" ? 1 : 0) || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
    for (const f of here) rows.push({ ...f, dir: false, depth, name: f.path.slice(base.length) });
    const dirs = [...new Set(list.filter((f) => f.path.slice(base.length).includes("/")).map((f) => f.path.slice(base.length).split("/")[0]))].sort();
    for (const d of dirs) {
      rows.push({ dir: true, depth, name: d, path: `${base}${d}` });
      walk(list.filter((f) => f.path.startsWith(`${base}${d}/`)), `${base}${d}/`, depth + 1);
    }
  };
  walk(files, "", 0);
  return rows;
}

/** The index a key moves the target list to (arrows wrap round, Home and End jump), or null for any other key. */
export function nextTarget(index, key, count) {
  if (key === "ArrowDown" || key === "ArrowRight") return (index + 1) % count;
  if (key === "ArrowUp" || key === "ArrowLeft") return (index + count - 1) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}

/** The targets shown: Project and Slides only where the Workbench lends the ZIP, Data only where it lends the function tables; frames: Figures alone. */
export function targetList({ project, data, slides = false, frames = false }) {
  const ids = frames ? ["figures"] : [...(project ? ["project"] : []), "figures", "hardware", ...(data ? ["data"] : []), ...(slides ? ["slides"] : [])];
  return ids.map((id) => ({ id, title: TITLES[id] }));
}

/** The author's name is kept on this device only while the person ticks "Remember on this device". */
export const rememberedAuthor = {
  load(store, key) { const a = store.get(key); return { author: a ?? "", remember: !!a }; },
  save(store, key, author, remember) { if (remember && author) store.set(key, author); else store.remove(key); },
};

const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v === false || v == null) continue; if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else n.setAttribute(k, v === true ? "" : v); }
  n.append(...kids.filter((k) => k != null && k !== false));
  return n;
};

/**
 * @param {{ root: Element, buttonClass: string, status: (msg: string, error?: boolean) => void, provider: {
 *   targets: { project: boolean, data: boolean },
 *   begin: (mode: "view" | "frames") => void,
 *   describe: (target: string) => { items: { id: string, label: string, checked?: boolean, disabled?: boolean, why?: string }[], options: object[] },
 *   files: (target: string, state: object) => Promise<{ files: { path: string, size: number, group?: string, data?: any }[], note?: string }>,
 *   run: (target: string, state: object, progress: (msg: string) => void) => Promise<string | null>,
 * } }} o
 * An option is { kind: "text" | "date" | "area" | "check" | "radio", name, label, value | checked | choices: [{ value, label }] }.
 * `state` is { items: string[] (the ticked), values: { [option name]: string | boolean } }.
 * @returns {{ open: (o: { mode?: "view" | "frames", target?: string }) => void, isOpen: boolean, dialog: HTMLDialogElement }}
 */
export function createExportWindow({ root, buttonClass, status, provider }) {
  const title = el("h2", { id: "fe-export-title", text: "Export" });
  const closeX = el("button", { type: "button", class: `${buttonClass} fe-xw-x`, "aria-label": "Close" }, "✕");
  const what = el("div", { class: "fe-xw-what", role: "tablist", "aria-orientation": "vertical", "aria-label": "What" });
  const contents = el("div", { class: "fe-xw-contents" });
  const options = el("div", { class: "fe-xw-options" });
  const panel = el("div", { class: "fe-xw-main", role: "tabpanel" }, el("h3", { class: "label-mono", text: "Contents" }), contents, options);
  const summary = el("summary", { class: "fe-xw-summary", text: "Files" });
  const tree = el("ul", { class: "fe-xw-tree" });
  const thumb = el("img", { class: "fe-xw-thumb", alt: "", hidden: true });
  const filesNote = el("p", { class: "fe-xw-note", role: "status" });
  const files = el("details", { class: "fe-xw-files" }, summary, filesNote, tree, thumb);
  const total = el("p", { class: "fe-xw-total", role: "status" });
  const progress = el("p", { class: "fe-xw-progress" });
  const cancel = el("button", { type: "button", class: `${buttonClass} fe-xw-cancel`, text: "Cancel" });
  const go = el("button", { type: "button", class: `${buttonClass} fe-xw-go`, text: "Export" });
  const foot = el("div", { class: "fe-xw-foot" }, el("div", { class: "fe-xw-line" }, total, progress), cancel, go);
  const dialog = el("dialog", { class: "fe-export-dialog fe-xw", "aria-labelledby": "fe-export-title" },
    el("div", { class: "fe-xw-head" }, title, closeX),
    el("div", { class: "fe-xw-body" }, what, panel, files), foot);
  root.append(dialog);

  let targets = [], current = "figures", opener = null, busy = false, token = 0, thumbUrl = null, mode = "view", listed = [];

  const state = () => ({
    items: [...contents.querySelectorAll('input[type="checkbox"][data-item]:checked')].map((b) => b.dataset.item),
    values: Object.fromEntries([...options.querySelectorAll("[data-option]")].filter((n) => n.type !== "radio" || n.checked).map((n) => [n.dataset.option, n.type === "checkbox" ? n.checked : n.value])),
  });
  const syncGo = () => { const any = !contents.querySelector("[data-item]") || contents.querySelector("[data-item]:checked"); go.disabled = busy || !any; };

  function renderTargets() {
    what.replaceChildren(...targets.map((t) => el("button", { type: "button", class: "fe-xw-tab", role: "tab", id: `fe-xw-tab-${t.id}`, "data-target": t.id, "aria-selected": String(t.id === current), tabindex: t.id === current ? "0" : "-1" }, t.title)));
    panel.setAttribute("aria-labelledby", `fe-xw-tab-${current}`);
    // a narrow window scrolls the row sideways: keep the chosen tab in view
    what.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }

  function renderPanel() {
    const d = provider.describe(current);
    contents.replaceChildren();
    const rows = d.items.map((it) => {
      const id = `fe-xw-item-${it.id}`;
      const box = el("input", { type: "checkbox", id, "data-item": it.id, checked: !!it.checked && !it.disabled, disabled: !!it.disabled });
      return el("li", { class: "fe-xw-item", "data-state": it.disabled ? "off" : "on" }, box,
        el("label", { for: id }, el("span", { class: "fe-xw-label", text: it.label }), " ", el("span", { class: "fe-xw-size", "data-size": it.id }), it.why ? el("span", { class: "fe-hint fe-xw-why", text: it.why }) : null));
    });
    if (d.items.length) {
      const all = el("button", { type: "button", class: `${buttonClass} fe-xw-all`, text: "Select all" }), none = el("button", { type: "button", class: `${buttonClass} fe-xw-none`, text: "Select none" });
      const set = (on) => { for (const b of contents.querySelectorAll("[data-item]:not(:disabled)")) b.checked = on; syncGo(); refresh(); };
      all.addEventListener("click", () => set(true)); none.addEventListener("click", () => set(false));
      contents.append(el("div", { class: "fe-xw-bulk" }, all, none), el("ul", { class: "fe-xw-items" }, ...rows));
    }
    if (d.note) contents.append(el("p", { class: "fe-xw-note", text: d.note }));
    options.replaceChildren();
    const opts = d.options ?? [];
    if (opts.length) options.append(el("h3", { class: "label-mono", text: "Options" }));
    for (const o of opts) {
      const id = `fe-xw-opt-${o.name}`;
      if (o.kind === "check") options.append(el("label", { class: "fe-xw-check", for: id }, el("input", { type: "checkbox", id, "data-option": o.name, checked: !!o.checked }), ` ${o.label}`));
      else if (o.kind === "radio") options.append(el("fieldset", { class: "fe-xw-radios" }, el("legend", { class: "label-mono", text: o.label }),
        ...o.choices.map((c, i) => el("label", { for: `${id}-${i}` }, el("input", { type: "radio", id: `${id}-${i}`, name: `fe-xw-${o.name}`, value: c.value, "data-option": o.name, checked: c.value === o.value }), ` ${c.label}`))));
      else if (o.kind === "area") options.append(el("label", { class: "fe-xw-field", for: id }, el("span", { text: o.label }), el("textarea", { id, class: "form-control form-control-sm", rows: "3", "data-option": o.name }, o.value ?? "")));
      else options.append(el("label", { class: "fe-xw-field", for: id }, el("span", { text: o.label }), el("input", { id, class: "form-control form-control-sm", type: o.kind === "date" ? "date" : "text", "data-option": o.name, value: o.value ?? "", autocomplete: o.name === "author" ? "name" : "off" })));
    }
    syncGo();
  }

  function showThumb(f) {
    if (thumbUrl) { URL.revokeObjectURL(thumbUrl); thumbUrl = null; }
    const kind = /\.svg$/i.test(f?.path ?? "") ? "image/svg+xml" : /\.png$/i.test(f?.path ?? "") ? "image/png" : null;
    if (!f || !kind || f.data == null) { thumb.hidden = true; thumb.removeAttribute("src"); return; }
    thumbUrl = URL.createObjectURL(f.data instanceof Blob ? f.data : new Blob([f.data], { type: kind }));
    thumb.src = thumbUrl; thumb.alt = f.path; thumb.hidden = false;
  }

  function drawFiles(list, note) {
    listed = list;
    total.textContent = summaryLine(list);
    summary.textContent = `Files (${list.length}${list.length ? `, ${formatSize(list.reduce((s, f) => s + (f.size || 0), 0))}` : ""})`;
    filesNote.textContent = note ?? "";
    tree.replaceChildren(...fileTree(list).map((r) => r.dir
      ? el("li", { class: "fe-xw-dir", style: `--depth:${r.depth}` }, el("span", { text: `${r.name}/` }))
      : el("li", { class: "fe-xw-file", style: `--depth:${r.depth}` }, el("button", { type: "button", class: "fe-xw-pick", "data-path": r.path }, el("span", { class: "fe-xw-name", text: r.name }), el("span", { class: "fe-xw-bytes", text: r.size ? formatSize(r.size) : "" })))));
    const sizes = new Map();
    for (const f of list) if (f.group) sizes.set(f.group, (sizes.get(f.group) ?? 0) + (f.size || 0));
    for (const s of contents.querySelectorAll("[data-size]")) s.textContent = sizes.has(s.dataset.size) ? formatSize(sizes.get(s.dataset.size)) : "";
    showThumb(list.find((f) => /\.(svg|png)$/i.test(f.path) && f.data != null));
  }

  async function refresh() {
    const mine = ++token;
    syncGo();
    total.textContent = "Working out the files...";
    try {
      const r = await provider.files(current, state());
      if (mine === token && dialog.open) drawFiles(r.files, r.note);
    } catch (e) {
      if (mine === token && dialog.open) { drawFiles([], `Could not list the files (${e.message}).`); }
    }
  }

  function choose(id, focus = false) {
    if (busy) return;
    current = id;
    renderTargets(); renderPanel();
    if (focus) what.querySelector(`[data-target="${id}"]`)?.focus();
    refresh();
  }

  async function run() {
    if (busy || go.disabled) return;
    busy = true; go.disabled = true; go.textContent = "Writing..."; progress.textContent = ""; progress.removeAttribute("role");
    try {
      const msg = await provider.run(current, state(), (m) => { progress.textContent = m; });
      busy = false;
      close();
      if (msg) status(msg);
    } catch (e) {
      progress.textContent = e.message; progress.setAttribute("role", "alert");
      status(e.message, true);
    } finally { busy = false; go.textContent = "Export"; syncGo(); }
  }

  function close() {
    if (dialog.open) dialog.close();
    token++;
    showThumb(null);
    if (opener && opener.isConnected) opener.focus();
    opener = null;
  }

  what.addEventListener("click", (e) => { const t = e.target.closest("[data-target]"); if (t) choose(t.dataset.target); });
  what.addEventListener("keydown", (e) => {
    const i = targets.findIndex((t) => t.id === current), n = nextTarget(i, e.key, targets.length);
    if (n == null) return;
    e.preventDefault();
    choose(targets[n].id, true);
  });
  panel.addEventListener("change", () => { syncGo(); refresh(); });
  tree.addEventListener("click", (e) => { const b = e.target.closest("[data-path]"); if (b) showThumb(listed.find((f) => f.path === b.dataset.path)); });
  go.addEventListener("click", run);
  cancel.addEventListener("click", close);
  closeX.addEventListener("click", close);
  dialog.addEventListener("cancel", (e) => { if (busy) { e.preventDefault(); return; } token++; showThumb(null); if (opener?.isConnected) opener.focus(); opener = null; });
  // Ctrl+Enter exports from any field. Enter alone only presses the button that has focus; it never exports from a field.
  dialog.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });

  return {
    get isOpen() { return dialog.open; },
    dialog,
    open({ mode: m = "view", target } = {}) {
      if (dialog.open) return;
      mode = m;
      provider.begin(mode);
      targets = targetList({ ...provider.targets, frames: mode === "frames" });
      current = target && targets.some((t) => t.id === target) ? target : targets[0].id;
      title.textContent = mode === "frames" ? "Export frames" : "Export";
      opener = root.contains(document.activeElement) ? document.activeElement : null;
      progress.textContent = ""; go.textContent = "Export";
      files.open = typeof matchMedia === "function" ? !matchMedia("(max-width: 640px)").matches : true;
      renderTargets(); renderPanel();
      dialog.showModal();
      refresh();
    },
  };
}
