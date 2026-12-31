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
import { S, plural as many } from "./strings.js";
import { ICONS } from "../icons.js";
import { createUiSelect } from "../editor/ui-select.js";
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
  const made = (item) => { try { const files = item.files({}); return files.length ? { files, make: item.files } : { why: S.common.nothingToExport }; } catch (e) { return { why: e.message }; } };
  const ticked = (state) => list.filter((i) => state.items.includes(i.id) && i.files).map((i) => ({ files: i.make(state.values ?? {}) }));
  return {
    targets: { project: false, data: true, figures: false, hardware: false },
    begin() { list = exports().map((i) => ({ id: i.id, label: i.label, ...made(i) })); },
    describe: () => ({ items: list.map((i) => ({ id: i.id, label: i.label, checked: !!i.files, disabled: !i.files, why: i.why ?? "" })), options: options() }),
    files: (_, state) => ({ files: ticked(state).flatMap((i) => i.files.map((f) => ({ path: f.name, data: f.text, size: f.text.length }))) }),
    run(_, state) {
      const files = ticked(state).flatMap((i) => i.files);
      for (const f of files) save(f.name, f.text);
      return many(S.common.downloaded, files.length);
    },
  };
}

/** The icon of a top-rail menu, from its name; a menu with no icon of its own gets the sliders. */
const MENU_ICONS = [[/sample/i, "sample"], [/goal/i, "goal"], [/view/i, "views"], [/task|convert/i, "task"], [/output/i, "output"], [/group/i, "group"], [/form/i, "labelmode"]];
const menuIcon = (name) => MENU_ICONS.find(([re]) => re.test(name))?.[1] ?? "mode";
/** Stand an icon menu beside a native select, which stays (hidden) as the one place its value and options live. */
function selectMenu(select, label, box = null) {
  const rows = () => [...(select.options ?? select.children)].map((o, i) => [String(i), o.textContent, o.disabled]);
  const menu = createUiSelect(document, { options: rows(), value: String(select.selectedIndex ?? 0), label, icon: menuIcon(label) });
  const sync = () => { menu.options = rows(); menu.value = String(select.selectedIndex ?? 0); };
  menu.beforeOpen = sync;
  for (const t of ["pointerenter", "focusin"]) menu.addEventListener(t, sync);
  menu.addEventListener("change", (e) => { e.stopPropagation(); select.selectedIndex = +menu.value; select.dispatchEvent(new Event("change", { bubbles: true })); sync(); });
  select.hidden = true;
  if (box) box.querySelector(".fe-grouplabel").remove();
  select.after(menu);
}
const BUTTON_ICONS = [[/^open/i, "open"], [/^clear/i, "delete"]];
/** A text button becomes its icon; the text is its name, and its title (or the text) its tooltip. */
function iconButton(b) {
  const text = b.textContent.trim(), id = BUTTON_ICONS.find(([re]) => re.test(text))?.[1];
  if (!id) return;
  b.setAttribute("aria-label", text); b.setAttribute("data-tip", b.title || text); b.removeAttribute("title");
  b.innerHTML = `<svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${ICONS[id]}</svg>`;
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

  const boxed = (label, nodes) => {
    const g = make("div", { className: "fe-group" }, ...nodes);
    g.setAttribute("role", "group"); g.setAttribute("aria-label", label);
    return g;
  };
  // STAB2: the top rail shows icons. A select or a set of tabs put there becomes an icon menu, a text button an icon; the tool's own
  // elements stay, so its code and listeners are unchanged. File buttons join the right group, the rest goes before Keys.
  const group = (label, ...nodes) => {
    const g = boxed(label, nodes);
    for (const n of nodes) { if (n?.tagName === "SELECT") selectMenu(n, n.getAttribute("aria-label") || label); else if (n?._label) selectMenu(n._control, n._label, n); else if (n?._tabs) n._tabs.menu(label); else if (n?.tagName === "BUTTON") iconButton(n); }
    const end = shell.toolbar.querySelector(".fe-rail-ctl"), keys = shell.toolbar.querySelector('[aria-label="Help"]');
    for (const n of nodes) if (n?.tagName === "BUTTON" && /^open\b/i.test(n.getAttribute("aria-label") ?? "") && end) end.querySelector('[data-cmd="exportWindow"]') ? end.querySelector('[data-cmd="exportWindow"]').before(n) : end.append(n);
    if (!g.children.length) return g;
    if (keys ?? end) (keys ?? end).before(g); else shell.toolbar.append(g);
    shell.toolbar.watchGroup?.(g);
    return g;
  };
  // Held, not looked up again: a host (the Workbench) moves the pane out of `root`, and tasks built later still add to it.
  const inputsPane = root.querySelector(".lg-inputs");
  const inputGroup = (label, ...nodes) => {
    const g = boxed(label, nodes);
    g.className += " lg-group";
    g.prepend(make("span", { className: "lg-heading label-mono", textContent: label }));
    inputsPane.append(g);
    return g;
  };
  const labelled = (text, control) => Object.assign(make("label", {}, make("span", { className: "fe-grouplabel label-mono", textContent: text }), control), { _label: text, _control: control });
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
    let menuEl = null, now = selected;
    wrap._tabs = { menu(name) {
      menuEl = createUiSelect(document, { options: items.map(([n]) => [n, n]), value: now, label: name, icon: menuIcon(name) });
      menuEl.addEventListener("change", (e) => { e.stopPropagation(); const n = menuEl.value; select(n); items.find(([x]) => x === n)[1](n); });
      wrap.className = "ts-tabmenu"; wrap.removeAttribute("role"); wrap.removeAttribute("aria-label"); wrap.replaceChildren(menuEl);
    } };
    return { el: wrap, select: (n) => { now = n; select(n); if (menuEl) menuEl.value = n; } };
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
  shell.el.addEventListener("click", (e) => { const b = e.target.closest("[data-cmd]"); if (b && !b.disabled) commands[b.getAttribute("data-cmd")]?.(); });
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
