// The shared tool shell (browser only). Every tool page is the site navbar, then one toolbar in the Figure Editor's look,
// then the tool. The editors build their own toolbars (they fill the window); the logic tools use mountShell below, and the
// Logic Workbench will mount each tool into the same shell. The look is shared/shell.css; the list of tools is tools.js.
// Moving between tools is the site navbar's job: its Tools menu is the only one.
//
//   mountShell(root, opts)    the logic tools' page: { main, group, seg, tab, toolButton, ... }

import { toolById } from "./tools.js";

const make = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  for (const k of kids) e.append(k);
  return e;
};

/** A button in the toolbar's look. */
export const toolButton = (label, onclick, title = "") =>
  make("button", { type: "button", className: "btn btn-sm fe-btn", textContent: label, title, onclick: (e) => onclick(e.currentTarget) });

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
  toolbar.append(make("div", { className: "fe-name" }, make("span", { className: "fe-name-title", textContent: title })));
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
  return { shell, toolbar, main, group, labelled, tabs };
}
