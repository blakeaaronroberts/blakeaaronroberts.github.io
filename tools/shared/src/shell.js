// The shared tool shell (browser only). Every tool page is the site navbar, then one toolbar in the Figure Editor's look,
// then the tool. The editors build their own toolbars (they fill the window); the logic tools use mountShell below, and the
// Logic Workbench will mount each tool into the same shell. The look is shared/shell.css; the list of tools is tools.js.
// Moving between tools is the site navbar's job: its Tools menu is the only one.
//
//   mountShell(root, opts)    the logic tools' page: { main, group, seg, tab, toolButton, ... }

import { fill, PROJECTNAME } from "./strings.js";
import { toolById } from "./tools.js";
import { storageKey } from "./embed.js";
import { followSiteTheme } from "./theme.js";
import { NAME_MAX, projectSlug, resolveName } from "./projectname.js";

if (typeof document !== "undefined" && document.body) { try { followSiteTheme(); } catch { /* a page without the full DOM keeps the site's own switch */ } }   // BUG28b: the slider in the top right

const make = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  for (const k of kids) e.append(k);
  return e;
};

/** A button in the toolbar's look. */
export const toolButton = (label, onclick, title = "") =>
  make("button", { type: "button", className: "btn btn-sm fe-btn", textContent: label, title, onclick: (e) => onclick(e.currentTarget) });

/**
 * NB2: make the title in the toolbar editable. Click, Enter, Space or F2 on the title turns it into a text box with the
 * file stem it generates shown (and announced) beside it; Enter or leaving the box saves, Escape cancels. A blank name cancels.
 *   el      the title element (`.fe-name-title`); the caller keeps its text up to date
 *   get()   the current name         set(name, stem)   called with the new name and its lowercase_underscore stem
 * Returns { edit(), editing(), refreshLabel() }.
 */
export function editableName(el, { get, set, label = PROJECTNAME.projectName }) {
  let box = null;
  el.setAttribute("role", "button"); el.tabIndex = 0;
  el.classList.add("fe-name-editable");
  const refreshLabel = () => el.setAttribute("aria-label", `${label}: ${get()}. Edit`);
  refreshLabel();
  el.setAttribute("data-tip", `${label}. Click to rename; file names follow it.`);
  function edit() {
    if (box) return;
    const input = make("input", { type: "text", className: "form-control form-control-sm fe-name-input", value: get(), maxLength: NAME_MAX, spellcheck: false });
    input.setAttribute("aria-label", label);
    const hint = make("span", { className: "fe-name-file label-mono" });
    hint.setAttribute("aria-live", "polite");
    const show = () => { const r = resolveName(input.value); hint.textContent = r ? fill(PROJECTNAME.files, { stem: r.stem }) : PROJECTNAME.typeAName; };
    const wrap = make("span", { className: "fe-name-edit" }, input, hint);
    box = wrap; show();
    input.addEventListener("input", show);
    let done = false;
    const finish = (save, refocus) => {
      if (done) return; done = true;
      const r = save ? resolveName(input.value) : null;
      box = null; wrap.replaceWith(el);
      if (r && r.name !== get()) set(r.name, r.stem);
      refreshLabel();
      if (refocus) el.focus();
    };
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); finish(true, true); }
      else if (e.key === "Escape") { e.preventDefault(); finish(false, true); }
    });
    input.addEventListener("blur", () => finish(true, false));
    el.replaceWith(wrap);
    input.focus(); input.select();
  }
  el.addEventListener("click", edit);
  el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " " || e.key === "F2") { e.preventDefault(); edit(); } });
  return { edit, editing: () => !!box, refreshLabel };
}

const NAME_KEY = () => storageKey("project-name");
const NAME_STORE = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

/**
 * NB3: the editable project name for a page that builds its own toolbar (Timing, Simulator, Slides). Puts the title first
 * in `bar`, kept in the same browser storage as mountShell's, so every tool shows the one name.
 * Returns { name(), stem(), onChange(fn) }.
 */
export function attachProjectName(bar, fallback) {
  let projectName = NAME_STORE()?.getItem(NAME_KEY()) || fallback;
  const listeners = [];
  const titleEl = make("span", { className: "fe-name-title", textContent: projectName });
  editableName(titleEl, {
    get: () => projectName,
    set: (name, stem) => {
      projectName = name; titleEl.textContent = name;
      try { NAME_STORE()?.setItem(NAME_KEY(), name); } catch { /* storage is optional */ }
      for (const fn of listeners) fn(name, stem);
    },
  });
  bar.prepend(make("div", { className: "fe-name" }, titleEl));
  return { name: () => projectName, stem: () => projectSlug(projectName), onChange: (fn) => listeners.push(fn) };
}
const store = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

/**
 * The logic tools' page. Replaces what is inside `root` with the toolbar and an empty main column; the page's own intro
 * (a `.ts-intro` paragraph placed inside `root` in the .qmd) moves into the column.
 *   current  the tool's id in tools.js: its name is the title in the toolbar and the page's heading
 *            (the title block above is hidden)
 * Returns { shell, toolbar, main, group(label, ...nodes), seg(label, ...buttons), tabs(label, [[name, onselect]...]) }.
 */
export function mountShell(root, { current, title = toolById(current)?.name ?? "" }) {
  const intro = root.querySelector(".ts-intro");
  const toolbar = make("div", { className: "fe-toolbar ts-toolbar" });
  toolbar.setAttribute("role", "toolbar");
  toolbar.setAttribute("aria-label", title);
  // NB2: the project name, kept in this browser and shared by the tools that use mountShell; the tool's own name until one is typed.
  let projectName = store()?.getItem(NAME_KEY()) || title;
  const listeners = [];
  const titleEl = make("span", { className: "fe-name-title", textContent: projectName });
  const project = { name: () => projectName, stem: () => projectSlug(projectName), onChange: (fn) => listeners.push(fn) };
  const nameEdit = editableName(titleEl, {
    get: () => projectName,
    set: (name, stem) => {
      projectName = name; titleEl.textContent = name;
      try { store()?.setItem(NAME_KEY(), name); } catch { /* storage is optional */ }
      for (const fn of listeners) fn(name, stem);
    },
  });
  toolbar.append(make("div", { className: "fe-name" }, titleEl));
  const main = make("div", { className: "ts-main" });
  if (intro) main.append(intro);
  const shell = make("div", { className: "ts" }, make("h1", { className: "ts-sr", textContent: title }), toolbar, main);
  root.replaceChildren(shell);

  /** A group of controls, with a thin rule after it. `label` names it for assistive technology. */
  const group = (label, ...nodes) => {
    const g = make("div", { className: "fe-group" }, ...nodes);
    g.setAttribute("role", "group"); g.setAttribute("aria-label", label);
    toolbar.append(g);
    return g;
  };
  /** A visible label for a control (small capitals, as the editors' "Grid"), wrapping it so a click reaches the control. */
  const labelled = (text, control) => make("label", {}, make("span", { className: "fe-grouplabel label-mono", textContent: text }), control);
  /** Tabs in the segmented look. `items` are [name, onselect]; returns { el, select(name) }. */
  const tabs = (label, items, selected = items[0]?.[0]) => {
    const wrap = make("span", { className: "fe-seg ts-tabs" });
    wrap.setAttribute("role", "tablist"); wrap.setAttribute("aria-label", label);
    const buttons = items.map(([name, onselect]) => {
      const b = make("button", { type: "button", className: "btn btn-sm fe-btn", textContent: name, onclick: () => { select(name); onselect(name); } });
      b.setAttribute("role", "tab");
      return b;
    });
    const select = (name) => buttons.forEach((b) => b.setAttribute("aria-selected", String(b.textContent === name)));
    select(selected);
    wrap.append(...buttons);
    return { el: wrap, select };
  };
  return { shell, toolbar, main, group, labelled, tabs, project, nameEdit };
}
