// TM4: the truth-table-to-timing controls, which lived in the Timing Diagram's own "Truth table" tab, as the Function section's
// "Cases" tab. The markup is the same; schematic-editor/src/app.js (setupTruthTable) drives it. Plain data in, markup out.
import { uiSelectHtml } from "../../shared/src/editor/ui-select.js";
import { W } from "./strings.js";
export const casesHtml = (B) => `<div class="td-truth" aria-label="Truth table to timing diagram">
        <div class="form-label"><span>${W.tableSource}</span> ${uiSelectHtml({ label: W.tableSource, options: [["circuit", "Schematic nets"], ["arbitrary", "Arbitrary inputs and outputs"]], value: "circuit", attrs: { "data-truth-mode": "" } })}</div>
        <div class="td-truth-fields">
          <label class="form-label">Input ports<input class="form-control form-control-sm" data-truth-inputs list="td-truth-ports" placeholder="A, B, Cin"></label>
          <label class="form-label">Output nets<input class="form-control form-control-sm" data-truth-outputs list="td-truth-ports" placeholder="S, Cout"></label>
          <datalist id="td-truth-ports"></datalist>
        </div>
        <div class="td-truth-grid" data-truth-grid></div>
        <details><summary>CSV or tab-separated source</summary><label class="form-label">Truth table source<textarea class="form-control code-entry td-truth-input" data-truth-table spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="A,B,Cin,S,Cout&#10;0,0,0,0,0" aria-label="Editable truth table"></textarea></label></details>
        <div class="fe-theme-buttons td-truth-actions" role="group" aria-label="Truth table actions">
          <button type="button" class="${B}" data-truth-action="create">Generate empty table</button>
          <button type="button" class="${B}" data-truth-action="generate">Autofill values</button>
          <button type="button" class="${B}" data-truth-action="check">Check table against circuit</button>
        </div>
        <label class="form-label">LaTeX table<textarea class="form-control td-truth-latex" data-truth-latex readonly spellcheck="false" aria-label="Generated LaTeX table"></textarea></label>
        <p class="fe-hint td-truth-latex-status" data-truth-latex-status role="status" aria-live="polite"></p>
        <div class="fe-theme-buttons td-truth-actions" role="group" aria-label="LaTeX table actions">
          <button type="button" class="${B}" data-truth-action="save-copy">Save a copy</button>
          <button type="button" class="${B}" data-truth-action="export-copy">Export .tex</button>
        </div>
        <div class="td-truth-results" role="status" aria-live="polite"></div>
      </div>`;
