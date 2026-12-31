// TM4: the truth-table-to-timing controls, which lived in the Timing Diagram's own "Truth table" tab, as the Function section's
// "Cases" tab. The markup is the same; schematic-editor/src/app.js (setupTruthTable) drives it. Plain data in, markup out.
import { uiSelectHtml } from "../../shared/src/editor/ui-select.js";
import { W, CASES } from "./strings.js";
export const casesHtml = (B) => `<div class="td-truth" aria-label="${CASES.title}">
        <div class="form-label"><span>${W.tableSource}</span> ${uiSelectHtml({ label: W.tableSource, options: [["circuit", CASES.schematicNets], ["arbitrary", CASES.arbitrary]], value: "circuit", attrs: { "data-truth-mode": "" } })}</div>
        <div class="td-truth-fields">
          <label class="form-label">${CASES.inputPorts}<input class="form-control form-control-sm" data-truth-inputs list="td-truth-ports" placeholder="A, B, Cin"></label>
          <label class="form-label">${CASES.outputNets}<input class="form-control form-control-sm" data-truth-outputs list="td-truth-ports" placeholder="S, Cout"></label>
          <datalist id="td-truth-ports"></datalist>
        </div>
        <div class="td-truth-grid" data-truth-grid></div>
        <details><summary>${CASES.sourceSummary}</summary><label class="form-label">${CASES.source}<textarea class="form-control code-entry td-truth-input" data-truth-table spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="A,B,Cin,S,Cout&#10;0,0,0,0,0" aria-label="Editable truth table"></textarea></label></details>
        <div class="fe-theme-buttons td-truth-actions" role="group" aria-label="${CASES.actions}">
          <button type="button" class="${B}" data-truth-action="create">${CASES.create}</button>
          <button type="button" class="${B}" data-truth-action="generate">${CASES.autofill}</button>
          <button type="button" class="${B}" data-truth-action="check">${CASES.check}</button>
        </div>
        <label class="form-label">${CASES.latex}<textarea class="form-control td-truth-latex" data-truth-latex readonly spellcheck="false" aria-label="${CASES.latexLabel}"></textarea></label>
        <p class="fe-hint td-truth-latex-status" data-truth-latex-status role="status" aria-live="polite"></p>
        <div class="fe-theme-buttons td-truth-actions" role="group" aria-label="${CASES.latexActions}">
          <button type="button" class="${B}" data-truth-action="save-copy">${CASES.saveCopy}</button>
          <button type="button" class="${B}" data-truth-action="export-copy">${CASES.exportTex}</button>
        </div>
        <div class="td-truth-results" role="status" aria-live="polite"></div>
      </div>`;
