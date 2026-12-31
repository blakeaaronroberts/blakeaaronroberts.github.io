// SHELL2.8: the chrome of a form tool (truth table, K-map, solver, ...; "Tier B"): Undo, Redo, Export and Keys in the toolbar, an
// Inputs pane and a Results pane on the rail, the tool's own DOM as the work area (viewport "custom": no camera, no zoom cell).
//
//   formSpec({ label, main, inputs?, results?, cells?, keys?, exportable?, openable? })   a createShell spec
//     The tool wires the [data-cmd] buttons (undo, redo, open, exportWindow, help) and mounts the panes with getView: () => "form", then calls railShow().
//   setWarnings(root, list)    the warning lines at the top of the Results pane; an empty list hides them
import { FORM, FORMHTML } from "../../strings.js";
import { BUTTON, esc } from "./html.js";
import { ICONS } from "../../icons.js";

export const FORM_VIEW = "form";

const cmd = (id, text, icon, title) => {
  const tip = esc(title ? `${text}. ${title}` : text);
  return `<button type="button" class="${BUTTON}" data-cmd="${id}" data-tip="${tip}" aria-label="${text}"><svg class="fe-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${ICONS[icon]}</svg></button>`;
};

export function formSpec({ label, main = "", inputs = "", results = "", cells = [], keys = [], exportable = true, openable = false }) {
  const groups = [];   // SHELL3: Undo, Redo and Open are the rail's (rail-controls.js); `openable` turns Open on there
  const file = (exportable ? cmd("exportWindow", FORM.export, "export", "Ctrl+Enter") : "");
  if (file) groups.push({ label: "File", html: file, end: true });
  groups.push({ label: FORM.help, html: `<button type="button" class="${BUTTON}" data-cmd="help" data-tip="${FORMHTML.keysTip}" aria-label="${FORMHTML.keys}">?</button>`, end: true });
  return {
    label, groups, viewport: "custom", openable,
    panes: [
      { title: "Inputs", cls: "fe-pane fe-inputs-pane", views: [FORM_VIEW], html: inputs },
      { title: FORM.results, cls: "fe-pane fe-results-pane", views: [FORM_VIEW], html: `<ul class="fe-form-warnings" role="status" hidden></ul>${results}` },
    ],
    sections: [{ name: FORM_VIEW, html: main }],
    status: {
      cells,
      keys: [...keys, ["Ctrl+Z, Ctrl+Y", FORM.undoRedoCtrlShiftZ], ...(exportable ? [["Ctrl+Enter", FORM.openTheExportWindow]] : []), ["Ctrl+B", FORM.showOrHideTheSide], ["?", FORM.showOrHideThisList]],
    },
  };
}

export function setWarnings(root, list) {
  const ul = root.querySelector(".fe-form-warnings");
  if (!ul) return;
  ul.innerHTML = list.map((w) => `<li>${esc(w)}</li>`).join("");
  ul.hidden = !list.length;
}
