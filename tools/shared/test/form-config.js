// SHELL2.8: a Tier B demo page (a form tool: its work area is its own DOM, not a drawing). For the tests; not shipped.
import { formSpec } from "../src/editor/shell/form.js";

export const demoSpec = (extra = {}) => formSpec({
  label: "Demo Form",
  main: `<form class="demo-main"><table><tbody><tr><td>0</td></tr></tbody></table></form>`,
  inputs: `<label>Bits <input class="demo-bits" value="4"></label>`,
  results: `<p class="demo-result">10</p>`,
  ...extra,
});
