// SHELL2.11: the logic tools' page. With `chrome: true` (the tool's own page) it is the shared shell's Tier B chrome (editor/shell/form.js):
// toolbar, Inputs and Results panes, status line, Keys and Export. Without it (mounted in a host, such as the Workbench) it is
// mountShell's plain toolbar, unchanged. None of the logic tools keeps a history, so there is no Undo or Redo.
//
//   mountLogicShell(root, { current, chrome, options, exports?, win?, doc? })
//     options   the mount options: embedded, links and storage decide whether the tool is disconnected (embed.js)
//     exports() the files the Export window offers now: [{ id, label, files(values) -> [{ name, text }] }]; leave out for a tool with none
//     exportOptions()  option rows for that window (export-window.js); `values` above are what is chosen
//   Returns mountShell's { main, group, labelled, tabs } plus { inputs (the Inputs pane, or null), outputs (the Results pane's
//   body, or null: copy and export controls go here), inputGroup(label, ...nodes), say(text, bad), destroy() }.
//   inputGroup is `group` for controls that belong in the Inputs pane: in the chrome, a headed block of labelled fields there.
import { createShell } from "../editor/shell/index.js";
import { formSpec, FORM_VIEW } from "../editor/shell/form.js";
import { BUTTON } from "../editor/shell/html.js";
import { normalizeRail, KEEP_FROM } from "../editor/shell/rail.js";
import { mountShell, editableName } from "../shell.js";
import { toolById } from "../tools.js";
import { isDisconnected, storageKey, embedStorage } from "../embed.js";
import { download } from "./ui.js";

const make = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  for (const k of kids) e.append(k);
  return e;
};

/** The Export window's provider for a list of text files. */
/** `options()`: the window's option rows; their values are passed to each item's files(values). */
export function filesProvider(exports, save = download, options = () => []) {
  let list = [];
  const made = (item) => { try { const files = item.files({}); return files.length ? { files, make: item.files } : { why: "Nothing to export yet." }; } catch (e) { return { why: e.message }; } };
  const ticked = (state) => list.filter((i) => state.items.includes(i.id) && i.files).map((i) => ({ files: i.make(state.values ?? {}) }));
  return {
    targets: { project: false, data: true, figures: false, hardware: false },
    begin() { list = exports().map((i) => ({ id: i.id, label: i.label, ...made(i) })); },
    describe: () => ({ items: list.map((i) => ({ id: i.id, label: i.label, checked: !!i.files, disabled: !i.files, why: i.why ?? "" })), options: options() }),
    files: (_, state) => ({ files: ticked(state).flatMap((i) => i.files.map((f) => ({ path: f.name, data: f.text, size: f.text.length }))) }),
    run(_, state) {
      const files = ticked(state).flatMap((i) => i.files);
      for (const f of files) save(f.name, f.text);
      return `Downloaded ${files.length} file${files.length === 1 ? "" : "s"}.`;
    },
  };
}

const store = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

export function mountLogicShell(root, { current, title: heading, chrome = false, options = {}, exports = null, exportOptions, win = globalThis.window, doc = globalThis.document } = {}) {
  if (!chrome) {
    const plain = mountShell(root, { current, title: heading });
    return { ...plain, inputs: null, outputs: null, inputGroup: plain.group, say() {}, destroy() { root.replaceChildren(); } };
  }
  const title = heading ?? toolById(current)?.name ?? "";
  const cut = isDisconnected(options, win);
  const key = (k) => (cut ? embedStorage(k) : storageKey(k, win));
  const intro = root.querySelector(".ts-intro");
  const spec = formSpec({ label: title, main: '<div class="lg-work ts-main"></div>', inputs: '<div class="lg-inputs"></div>', results: '<div class="lg-results"></div>', exportable: !!exports });
  spec.groups = spec.groups.filter((g) => g.label !== "Edit");   // no history
  spec.status.keys = spec.status.keys.filter((k) => k[0] !== "Ctrl+Z, Ctrl+Y");
  const shell = createShell(root, spec, { embed: cut, win, doc });
  shell.toolbar.classList.add("ts-toolbar");
  const main = root.querySelector(".lg-work");
  if (intro) main.append(intro);
  shell.el.prepend(make("h1", { className: "ts-sr", textContent: title }));

  // The project name, shared by the tools; a disconnected tool keeps its own.
  let name = store()?.getItem(key("project-name")) || title;
  const titleEl = make("span", { className: "fe-name-title", textContent: name });
  editableName(titleEl, { get: () => name, set: (next) => {
    name = next; titleEl.textContent = next;
    try { store()?.setItem(key("project-name"), next); } catch { /* storage is optional */ }
  } });
  shell.toolbar.prepend(make("div", { className: "fe-name" }, titleEl));

  const say = (text, bad = false) => { shell.statusEl.textContent = text; shell.statusEl.toggleAttribute("data-error", bad); };

  const group = (label, ...nodes) => {
    const g = make("div", { className: "fe-group" }, ...nodes);
    g.setAttribute("role", "group"); g.setAttribute("aria-label", label);
    shell.toolbar.append(g);
    return g;
  };
  // Held, not looked up again: a host (the Workbench) moves the pane out of `root`, and tasks built later still add to it.
  const inputsPane = root.querySelector(".lg-inputs");
  const inputGroup = (label, ...nodes) => {
    const g = group(label, ...nodes);
    g.className += " lg-group";
    g.prepend(make("span", { className: "lg-heading label-mono", textContent: label }));
    inputsPane.append(g);
    return g;
  };
  const labelled = (text, control) => make("label", {}, make("span", { className: "fe-grouplabel label-mono", textContent: text }), control);
  const tabs = (label, items, selected = items[0]?.[0]) => {
    const wrap = make("span", { className: "fe-seg ts-tabs" });
    wrap.setAttribute("role", "tablist"); wrap.setAttribute("aria-label", label);
    const buttons = items.map(([n, onselect]) => {
      const b = make("button", { type: "button", className: "btn btn-sm fe-btn", textContent: n, onclick: () => { select(n); onselect(n); } });
      b.setAttribute("role", "tab");
      return b;
    });
    const select = (n) => buttons.forEach((b) => b.setAttribute("aria-selected", String(b.textContent === n)));
    select(selected);
    wrap.append(...buttons);
    return { el: wrap, select };
  };

  let xw = null;
  const openExport = async () => {
    if (!exports) return;
    if (!xw) {
      const { createExportWindow } = await import("../editor/shell/export-window.js");
      xw = createExportWindow({ root: shell.el, buttonClass: BUTTON, status: say, provider: filesProvider(exports, download, exportOptions) });
    }
    xw.open();
  };
  const commands = { exportWindow: openExport, help: () => shell.keys.toggle() };
  shell.toolbar.addEventListener("click", (e) => { const b = e.target.closest("[data-cmd]"); if (b && !b.disabled) commands[b.getAttribute("data-cmd")]?.(); });
  const onKey = (e) => {
    if (e.target.closest?.("dialog")) return;
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); openExport(); }
    else if (e.key === "?" && !/^(input|textarea|select)$/i.test(e.target.tagName)) { e.preventDefault(); shell.keys.toggle(); }
  };
  root.addEventListener("keydown", onKey);

  // The rail: the saved state wins; a first visit shows Inputs where the flyout pushes.
  const railKey = key(`logic-rail:${current}`);
  let saved = null;
  try { saved = JSON.parse(store()?.getItem(railKey) ?? null); } catch { /* a bad saved value: the defaults */ }
  const rail = normalizeRail(saved);
  if (!saved && (root.clientWidth || win?.innerWidth || KEEP_FROM) < KEEP_FROM) rail.open[FORM_VIEW] = [];
  const ctl = shell.mountPanes({ rail, getView: () => FORM_VIEW, sheet: false, save: () => { try { store()?.setItem(railKey, JSON.stringify(rail)); } catch { /* storage is optional */ } } });
  ctl.railShow();

  return {
    shell, toolbar: shell.toolbar, main, group, labelled, tabs, say, inputGroup, inputs: root.querySelector(".lg-inputs"), outputs: root.querySelector(".lg-results"),
    destroy() { root.removeEventListener("keydown", onKey); shell.destroy(); root.replaceChildren(); },
  };
}

/** The panes a mounted logic tool exposes, for a host to dock (empty without the chrome). */
export const panesOf = (element) => [...element.querySelectorAll(".fe-pane")];
