// TM5: hiding the grid (the last lane undone) must not drop the keys to the page, or Ctrl+Y never reaches the pane.
import { keepKeys } from "../src/canvas.js";
const assert = (c, m) => { if (!c) throw new Error(m); };
const box = (...kids) => ({ contains: (x) => kids.includes(x) });

Deno.test("TM5: focus inside a part that is about to hide moves to the fallback", () => {
  const cell = {}, stripButton = {};
  for (const active of [cell, stripButton]) {
    let got = 0;
    keepKeys(active, [box(cell), box(stripButton), null], { focus: () => got++ });
    assert(got === 1, "moved once");
  }
});

Deno.test("TM5: focus elsewhere is left alone", () => {
  let got = 0;
  keepKeys({}, [box(), null], { focus: () => got++ });
  keepKeys(null, [box()], null);
  assert(got === 0, "not moved");
});
