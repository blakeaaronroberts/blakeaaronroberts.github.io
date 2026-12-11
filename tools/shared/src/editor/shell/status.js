// SHELL1.2: the status bar: the status text at the left; a tool's own leading html and its cells at the right (grid, zoom, frame...),
// then the Keys dialog and the toast. The tool lists its cells; the shell draws them.
//
//   cell: { cls, text, hidden? }
//   statusHtml({ leading, cells, keys })     the bar, the Keys dialog and the toast
//   cellOf(root, cls)                        a cell's element
import { keysHtml } from "./keys-panel.js";

export const cellHtml = (c) => `<span class="${c.cls}"${c.hidden ? " hidden" : ""}>${c.text ?? ""}</span>`;

export const statusHtml = ({ leading = "", cells = [], keys = [] }) => `
    <div class="fe-statusbar">
      <p class="fe-status" role="status" aria-live="polite"></p>
      <div class="fe-sbar-right">
        ${leading}
        ${cells.map(cellHtml).join("")}
      </div>
    </div>
    ${keysHtml(keys)}
    <div class="fe-toast" role="status" aria-live="polite" hidden></div>`;

export const cellOf = (root, cls) => root.querySelector(`.fe-sbar-right .${cls}`);
