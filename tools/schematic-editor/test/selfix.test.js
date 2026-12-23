// SELFIX: propsModel (Selection pane) must not shadow the imported `pair` helper with a later
// `const pair` in the same function. Such a shadow puts `pair` in the temporal dead zone, so a mixed
// wire+element selection threw "Cannot access 'pair' before initialization" (Select All crash).
// propsModel is a closure inside app.js and needs the DOM, so this checks its source directly.

import { assert } from "./helpers.js";

const src = await Deno.readTextFile(new URL("../src/app.js", import.meta.url));
const start = src.indexOf("  function propsModel() {");
const end = src.indexOf("  const panel = { key: null };", start);

Deno.test("propsModel body is found", () => {
  assert(start > 0 && end > start, "propsModel block not located");
});

Deno.test("propsModel does not redeclare pair (TDZ on the level-tag branch)", () => {
  const body = src.slice(start, end);
  const shadow = body.match(/\b(const|let|var)\s+pair\b/g);
  assert(!shadow, `propsModel redeclares pair: ${shadow?.join(", ")}`);
});
