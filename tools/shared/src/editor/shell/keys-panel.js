// SHELL1.2: the Keys panel (the "?" list). The tool supplies its table as [keys, what] rows; the shell draws the dialog and
// opens and closes it. A click on the scrim closes it.
//
//   keysHtml(rows)               the <dialog> html
//   createKeysPanel(dialog)      { el, isOpen(), open(), close(), toggle() }
import { SHELLHTML } from "../../strings.js";
import { BUTTON, esc } from "./html.js";
import { keyChips } from "./keychips.js";

export const keysHtml = (rows) => `<dialog class="fe-help" aria-labelledby="fe-help-title">
      <form method="dialog" class="fe-help-head"><h2 id="fe-help-title">${SHELLHTML.keys}</h2><kbd aria-hidden="true">?</kbd><button class="${BUTTON} fe-help-close" aria-label="${SHELLHTML.close}">✕</button></form>
      <table><tbody>${rows.map(([k, what]) => { const chips = keyChips(k); return `<tr><th scope="row">${chips ? chips.map((c) => `<kbd>${esc(c)}</kbd>`).join(" ") : esc(k)}</th><td>${esc(what)}</td></tr>`; }).join("")}</tbody></table>
    </dialog>`;

export function createKeysPanel(dialog) {
  const panel = {
    el: dialog,
    isOpen: () => !!dialog.open,
    open() { if (!dialog.open) dialog.showModal(); },
    close() { if (dialog.open) dialog.close(); },
    toggle() { if (dialog.open) dialog.close(); else dialog.showModal(); },
  };
  dialog.addEventListener("click", (e) => { if (e.target === dialog) panel.close(); });
  return panel;
}
