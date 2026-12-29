// SHELL1.2: createShell, the one editor page every tool mounts in: toolbar (groups), side panes (flyout and icon rail), the viewport
// stack (one or more sections), the status bar and the Keys panel. The Schematic Editor is the reference. A tool gives data (groups,
// pane definitions, sections, status cells, key rows); the shell draws it and owns the chrome's behaviour.
//
//   const shell = createShell(root, spec, { host?, life?, win?, doc?, embed? });
//   embed: the tool is disconnected (embed.js isDisconnected): no link leaves the page and leaving() nodes are removed.
//   spec: { viewport,                   "custom": the sections hold the tool's own DOM, no drawing: no zoom cell (form.js)
//           label,                      the toolbar's and viewport's accessible name
//           groups, inputs,             toolbar groups (toolbar.js) and hidden inputs placed last in the bar
//           panes,                      pane definitions (panes.js): the flyout's contents
//           sections: [{ name, html }], the viewport stack's sections (one cell, the one in view shows)
//           status: { leading, cells, keys },   status bar (status.js)
//           props?,                     SHELL5: { title, cls, html, views?, icon? } the right-docked properties pane (rightHtml)
//           resizer }                   html of the flyout's resizer (default: the standard one)
//   With host: the host already built a shell with slots (data-slot="left" | "resizer" | "right" | "status", .fe-sec[data-sec]); the tool fills
//   them and the toolbar stays the host's.
//   shell: { el, root, toolbar, left, stack, statusEl, keys (Keys panel), mountPanes(ctx), life, destroy() }
//   destroy() gives back what the shell registered on window and document (lifetime.js); listeners on its own nodes go with the nodes.
import { lifetime } from "../lifetime.js";
import { toolbarHtml } from "./toolbar.js";
import { panesHtml, mountPanes, RAIL_HTML } from "./panes.js";
import { statusHtml } from "./status.js";
import { createKeysPanel } from "./keys-panel.js";
import { BUTTON, esc } from "./html.js";
import { ICONS } from "../../icons.js";
import { cutLinks } from "../../embed.js";

export const RESIZER_HTML = `<div class="fe-resizer" data-resize="left" aria-hidden="true"></div>`;
export const leftHtml = (panes) => `${RAIL_HTML}<div class="fe-left" role="region" aria-label="Editor controls">${panesHtml(panes)}</div>`;
/** SHELL5: the properties pane (`spec.props`: { title, cls, html, views?, icon? }) and its grip. It is one rail pane (key "selection") that opens apart from the flyout. */
export const RIGHT_RESIZER_HTML = `<div class="fe-resizer" data-resize="right" aria-hidden="true"></div>`;
/** STAB2 A2: the pane's header, with the same Close as the flyout's. */
const PROPS_HEAD = `<div class="fe-fly-head" role="group" aria-label="Side pane"><button type="button" class="${BUTTON} fe-fly-close" data-props-close aria-label="Close" data-tip="Close"><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${ICONS.close}</svg></button></div>`;
export const rightHtml = (p) => {
  if (!p) return "";
  const views = (p.views ? ` data-views="${p.views.join(" ")}"` : "") + (p.icon ? ` data-icon="${esc(p.icon)}"` : "");
  return `${RIGHT_RESIZER_HTML}<div class="fe-right" role="region" aria-label="${esc(p.title ?? "Properties")}" data-pane="selection" data-title="${esc(p.title ?? "")}"${views}>${PROPS_HEAD}<div class="${p.cls ?? "fe-pane fe-selection-pane"}">${p.html ?? ""}</div></div>`;
};
const sectionHtml = (s) => `<div class="fe-sec" data-sec="${s.name}">${s.html}</div>`;

/** A custom viewport has no camera, so no zoom cell. */
const statusOf = (spec) => {
  const s = spec.status ?? {};
  return spec.viewport === "custom" ? { ...s, cells: (s.cells ?? []).filter((c) => !c.cls.split(" ").includes("fe-sb-zoom")) } : s;
};

/** The page's html for a spec (no host). */
export const shellHtml = (spec) => `
  <div class="fe">
    ${toolbarHtml({ label: spec.label, groups: spec.groups, inputs: spec.inputs })}${leftHtml(spec.panes)}
    ${spec.resizer ?? RESIZER_HTML}
    <div class="fe-stack" role="region" aria-label="${spec.label}">
      ${spec.sections.map(sectionHtml).join("")}
    </div>${rightHtml(spec.props)}${statusHtml(statusOf(spec))}
  </div>`;

export function createShell(root, spec, opts = {}) {
  const life = opts.life ?? lifetime();
  if (opts.host) {
    if (spec.props && !root.querySelector('[data-slot="right"]')) throw new Error('createShell: host markup has no data-slot="right" for the props pane (WBFIX)');
    const slot = (name, html) => { const el = root.querySelector(`[data-slot="${name}"]`); if (el) el.outerHTML = html; };
    slot("left", leftHtml(spec.panes)); slot("resizer", spec.resizer ?? RESIZER_HTML); slot("right", rightHtml(spec.props)); slot("status", statusHtml(statusOf(spec)) + (spec.inputs ?? ""));
    for (const s of spec.sections) { const sec = root.querySelector(`.fe-sec[data-sec="${s.name}"]`); if (sec) sec.innerHTML = s.html; }
  } else {
    root.innerHTML = shellHtml(spec);
  }
  if (spec.viewport) root.querySelector(".fe")?.setAttribute("data-viewport", spec.viewport);
  if (opts.embed) { cutLinks(root); root.querySelector(".fe")?.setAttribute("data-embed", ""); }
  const el = root.querySelector(".fe"), left = root.querySelector(".fe-left"), right = root.querySelector(".fe-right");
  { const o = root.querySelector('.fe-rail-ctl [data-cmd="open"]'); if (o) { o.hidden = !spec.openable; if (spec.openable) { o.disabled = false; o.dataset.openable = "1"; } } }   // BUG42: Open shows only for a tool that opens files   // SHELL3: a tool that opens files turns the rail's Open on
  const keys = createKeysPanel(root.querySelector(".fe-help"));
  return {
    el, root, left, right, life, keys,
    toolbar: root.querySelector(".fe-toolbar"),
    stack: root.querySelector(".fe-stack"),
    statusEl: root.querySelector(".fe-status"),
    /** Wire the icon rail and flyout (panes.js mountPanes); `ctx` adds what only the tool knows: rail, getView, sheet, save, onRefit, selectionPane. */
    mountPanes: (ctx) => mountPanes({ root, editor: el, leftEl: left, life, win: opts.win, doc: opts.doc, ...ctx }),
    destroy: () => life.dispose(),
  };
}
