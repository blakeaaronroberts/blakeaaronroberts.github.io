// SHELL1.2: the toolbar as data. A tool lists its groups; the shell draws them, always the same way.
//
//   group:   { label, html, end?, role? }   a labelled group of buttons ("end" pushes it to the right; role defaults to "group")
//            { raw }                        html placed as it is (the name block)
//   toolbarHtml({ label, groups, inputs })  the toolbar element's html; inputs (hidden file inputs) go last, inside the bar
import { esc } from "./html.js";

export const groupHtml = (g) => g.raw !== undefined ? g.raw
  : `<div class="fe-group${g.end ? " fe-group-end" : ""}" role="${g.role ?? "group"}" aria-label="${g.label}">${g.html}</div>`;

export const toolbarHtml = ({ label, groups = [], inputs = "" }) =>
  `<div class="fe-toolbar" role="toolbar" aria-label="${esc(label)}">${groups.map(groupHtml).join("")}${inputs}</div>`;
