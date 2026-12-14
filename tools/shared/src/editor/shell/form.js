// SHELL2.8: the chrome of a form tool (truth table, K-map, solver, ...; "Tier B"): Undo, Redo, Export and Keys in the toolbar, an
// Inputs pane and a Results pane on the rail, the tool's own DOM as the work area (viewport "custom": no camera, no zoom cell).
//
//   formSpec({ label, main, inputs?, results?, cells?, keys?, exportable?, openable? })   a createShell spec
//     The tool wires the [data-cmd] buttons (undo, redo, open, exportWindow, help) and mounts the panes with getView: () => "form", then calls railShow().
//   setWarnings(root, list)    the warning lines at the top of the Results pane; an empty list hides them
import { BUTTON, esc } from "./html.js";
import { ICONS } from "../../icons.js";

export const FORM_VIEW = "form";

const cmd = (id, text, icon, title) => {
  const tip = esc(title ? `${text}. ${title}` : text);
  return `<button type="button" class="${BUTTON}" data-cmd="${id}" data-tip="${tip}" title="${tip}" aria-label="${text}"><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${ICONS[icon]}</svg></button>`;
};

export function formSpec({ label, main = "", inputs = "", results = "", cells = [], keys = [], exportable = true, openable = false }) {
  const groups = [{ label: "Edit", html: cmd("undo", "Undo", "undo") + cmd("redo", "Redo", "redo") }];
  const file = (openable ? cmd("open", "Open", "open") : "") + (exportable ? cmd("exportWindow", "Export", "export", "Ctrl+Enter") : "");
  if (file) groups.push({ label: "File", html: file, end: true });
  groups.push({ label: "Help", html: `<button type="button" class="${BUTTON}" data-cmd="help" title="Keys. ?" aria-label="Keys">?</button>`, end: true });
  return {
    label, groups, viewport: "custom",
    panes: [
      { title: "Inputs", cls: "fe-pane fe-inputs-pane", views: [FORM_VIEW], html: inputs },
      { title: "Results", cls: "fe-pane fe-results-pane", views: [FORM_VIEW], html: `<ul class="fe-form-warnings" role="status" hidden></ul>${results}` },
    ],
    sections: [{ name: FORM_VIEW, html: main }],
    status: {
      cells,
      keys: [...keys, ["Ctrl+Z, Ctrl+Y", "Undo, redo (Ctrl+Shift+Z also redoes)"], ...(exportable ? [["Ctrl+Enter", "Open the Export window"]] : []), ["Ctrl+B", "Show or hide the side pane"], ["?", "Show or hide this list"]],
    },
  };
}

export function setWarnings(root, list) {
  const ul = root.querySelector(".fe-form-warnings");
  if (!ul) return;
  ul.innerHTML = list.map((w) => `<li>${esc(w)}</li>`).join("");
  ul.hidden = !list.length;
}
