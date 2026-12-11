// SHELL1.2: the page shown while a tool loads: a progress line and flat blocks where the toolbar, left column and status bar will be.
//
//   skeletonHtml({ message, bar, left })     the inner html; bar and left are the placeholder blocks' html (a tool may size them)
import { esc } from "./html.js";

const BAR = '<i class="fe-sk" style="width:12rem;height:1.6rem"></i><i class="fe-sk" style="width:9rem"></i><i class="fe-sk" style="width:5rem"></i><i class="fe-sk" style="width:6rem"></i><i class="fe-sk fe-sk-end" style="width:9rem"></i><i class="fe-sk" style="width:5rem"></i>';
const LEFT = '<i class="fe-sk" style="height:1.6rem"></i><i class="fe-sk" style="height:2rem"></i><i class="fe-sk" style="height:2rem"></i><i class="fe-sk" style="height:2rem"></i><i class="fe-sk" style="height:2rem"></i>';

export const skeletonHtml = ({ message = "Loading…", bar = BAR, left = LEFT } = {}) => `
    <div class="fe-sk-progress" aria-hidden="true"><i></i></div>
    <div class="fe-toolbar fe-sk-bar" aria-hidden="true">${bar}</div>
    <div class="fe-left fe-sk-left" aria-hidden="true">${left}</div>
    <div class="fe-sk-centre"><p role="status">${esc(message)}</p></div>
    <div class="fe-statusbar" aria-hidden="true"><p class="fe-sk-status">${esc(message)}</p></div>`;

/** The skeleton element, ready to append. */
export function createSkeleton(doc, opts) {
  const el = doc.createElement("div");
  el.className = "fe fe-skeleton"; el.setAttribute("aria-busy", "true");
  el.innerHTML = skeletonHtml(opts);
  return el;
}
