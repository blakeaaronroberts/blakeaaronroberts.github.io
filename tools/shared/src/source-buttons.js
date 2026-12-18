// The row of buttons under a source box (TM5.2, D5): one list of labels and actions so every tool's source view reads alike.
//   sourceButtonsHtml(B, extra?)  -> markup: Use this source, Upload source, Clear, Save source, Copy, then any `extra` [{ act, label, title? }]
// B is the button class. The actions are data-do values the tool's app handles.
export const SOURCE_BUTTONS = [
  { act: "src-apply", label: "Use this source" },
  { act: "src-upload", label: "Upload source" },
  { act: "src-clear", label: "Clear" },
  { act: "src-save", label: "Save source" },
  { act: "src-copy", label: "Copy" },
];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const sourceButtonsHtml = (B, extra = []) => [...SOURCE_BUTTONS, ...extra]
  .map(({ act, label, title }) => `<button type="button" class="${B}" data-do="${act}"${title ? ` data-tip="${esc(title)}"` : ""}>${esc(label)}</button>`).join("");
