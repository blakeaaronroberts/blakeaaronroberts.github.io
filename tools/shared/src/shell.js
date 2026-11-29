// The shared tool shell (browser only). Every tool page is the site navbar, then one toolbar in the Figure Editor's look,
// then the tool. The editors build their own toolbars (they fill the window); the logic tools use mountShell below, and the
// Logic Workbench will mount each tool into the same shell. The look is shared/shell.css; the list of tools is tools.js.
//
//   navHtml(current, extra)   the Tools menu, as markup for a toolbar built from a template string (the Timing Diagram)
//   mountShell(root, opts)    the logic tools' page: { main, group, seg, tab, toolButton, ... }

import { TOOLS, toolHref, toolById } from "./tools.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The Tools menu: one button that opens a list of every tool, the current one marked. `extra` goes after it in the group. */
export function navHtml(current, extra = "") {
  const kinds = [...new Set(TOOLS.map((t) => t.group))];
  const list = kinds.map((k) => `<p class="ts-menu-head" aria-hidden="true">${esc(k)}</p>${TOOLS.filter((t) => t.group === k).map((t) =>
    `<a href="${esc(toolHref(t))}"${t.id === current ? ' aria-current="page"' : ""}>${esc(t.name)}</a>`).join("")}`).join("");
  return `<div class="fe-group fe-group-end" role="navigation" aria-label="Tools">` +
    `<button type="button" class="btn btn-sm fe-btn ts-menubtn" popovertarget="ts-tools-menu" aria-haspopup="true">Tools</button>` +
    `<div id="ts-tools-menu" class="ts-menu" popover>${list}</div>${extra}</div>`;
}

// The menu opens under its button. A popover sits in the top layer, so the toolbar's own scrolling cannot clip it.
if (typeof document !== "undefined") {
  document.addEventListener("beforetoggle", (e) => {
    const menu = e.target;
    if (e.newState !== "open" || !menu.classList?.contains("ts-menu")) return;
    const button = document.querySelector(`[popovertarget="${menu.id}"]`);
    if (!button) return;
    const r = button.getBoundingClientRect();
    menu.style.top = `${Math.round(r.bottom + 2)}px`;
    menu.style.right = `${Math.max(0, Math.round(innerWidth - r.right))}px`;
    menu.style.left = "auto";
  }, true);
}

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
 *   current  the tool's id in tools.js: the Tools menu marks it, and its name is the title in the toolbar and the page's heading
 *            (the title block above is hidden)
 * Returns { shell, toolbar, main, group(label, ...nodes), seg(label, ...buttons), tabs(label, [[name, onselect]...]) }.
 */
export function mountShell(root, { current, title = toolById(current)?.name ?? "" }) {
  const intro = root.querySelector(".ts-intro");
  const toolbar = make("div", { className: "fe-toolbar ts-toolbar" });
  toolbar.setAttribute("role", "toolbar");
  toolbar.setAttribute("aria-label", title);
  toolbar.append(make("div", { className: "fe-name" }, make("span", { className: "fe-name-title", textContent: title })));
  toolbar.insertAdjacentHTML("beforeend", navHtml(current));
  const end = toolbar.lastElementChild;
  const main = make("div", { className: "ts-main" });
  if (intro) main.append(intro);
  const shell = make("div", { className: "ts" }, make("h1", { className: "ts-sr", textContent: title }), toolbar, main);
  root.replaceChildren(shell);

  /** A group of controls, with a thin rule after it. `label` names it for assistive technology. */
  const group = (label, ...nodes) => {
    const g = make("div", { className: "fe-group" }, ...nodes);
    g.setAttribute("role", "group"); g.setAttribute("aria-label", label);
    toolbar.insertBefore(g, end);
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
