import { casesHtml } from "../src/function-cases.js";

const assert = (c, m) => { if (!c) throw new Error(m); };

Deno.test("TM4: the truth-table controls the Timing Diagram had are in Function: ports, cases, check, LaTeX, save and export", () => {
  const html = casesHtml("btn");
  for (const key of ["data-truth-mode", "data-truth-inputs", "data-truth-outputs", "data-truth-grid", "data-truth-table", "data-truth-latex", "data-truth-latex-status", "td-truth-results", "td-truth-ports"]) assert(html.includes(key), key);
  for (const action of ["create", "generate", "check", "save-copy", "export-copy"]) assert(html.includes(`data-truth-action="${action}"`), "action " + action);
  assert(!/hidden>|\shidden[ >]/.test(html.slice(0, 80)), "the pane itself is shown or hidden by its tab");
  assert(!/#[\da-f]{3,6}\b|style="[^"]*colou?r/i.test(html), "no colours in the markup");
});

Deno.test("FN1: Function has one truth table view; the Cases controls live inside it and there is no Cases tab", () => {
  const src = Deno.readTextFileSync(new URL("../src/function.js", import.meta.url));
  assert(!/button\("Cases"/.test(src), "no Cases tab");
  assert(!src.includes('select("cases")'), "nothing selects a cases view");
  assert(/truth-table/.test(src) && /casesPane/.test(src), "the host still gets casesPane");
  assert(/views\.find\(\(v\) => v\.id === "truth-table"\)\.element\.append\(cases\)/.test(src), "cases pane is appended to the truth-table view");
});
