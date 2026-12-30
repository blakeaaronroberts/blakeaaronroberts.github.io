// The Function tab's truth-table and Cases controls.
import { casesHtml } from "../src/function-cases.js";

const assert = (c, m) => { if (!c) throw new Error(m); };

Deno.test("TM4: the truth-table controls the Timing Diagram had are in Function: ports, cases, check, LaTeX, save and export", () => {
  const html = casesHtml("btn");
  for (const key of ["data-truth-mode", "data-truth-inputs", "data-truth-outputs", "data-truth-grid", "data-truth-table", "data-truth-latex", "data-truth-latex-status", "td-truth-results", "td-truth-ports"]) assert(html.includes(key), key);
  for (const action of ["create", "generate", "check", "save-copy", "export-copy"]) assert(html.includes(`data-truth-action="${action}"`), "action " + action);
  assert(!/hidden>|\shidden[ >]/.test(html.slice(0, 80)), "the pane itself is shown or hidden by its tab");
  assert(!html.includes("<select") && html.includes("data-ui-select") && html.includes("data-truth-mode"), "SEL2: the table source is a ui-select");
  assert(!/#[\da-f]{3,6}\b|style="[^"]*colou?r/i.test(html), "no colours in the markup");
});

Deno.test("FL2: Truth table and Cases are one tab; the Cases controls sit in the truth table's view, and a \"cases\" view id still resolves", () => {
  const src = Deno.readTextFileSync(new URL("../src/function.js", import.meta.url));
  assert(!/\["cases", "Cases"\]/.test(src), "no Cases tab");
  assert(!/casesTab|casesView/.test(src), "no separate Cases view");
  assert(/"truth-table"\)\.element\.append\(cases\)/.test(src), "the cases controls are in the truth table's view");
  assert(/raw === "cases" \? "truth-table"/.test(src), "the retired cases id selects the truth table");
  assert(/casesPane: cases/.test(src), "the host still gets casesPane");
  assert(!/"Cases"/.test(src), "no Cases label");
});
