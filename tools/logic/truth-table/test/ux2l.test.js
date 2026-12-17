// UX2L: the logic text fields use the shared floating label, and the logic CSS keeps the UX2 tokens.
const read = (u) => Deno.readTextFileSync(new URL(u, import.meta.url));
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
Deno.test("UX2L: truth table and K-map fields float their labels", () => {
  assert(read("../src/app.js").includes("floatLabel(S.inputsField, rowsInputs)"), "truth table");
  assert(read("../../kmap/src/app.js").includes("floatLabel(S.inputsField, inputs)"), "kmap");
  assert(read("../../../shared/src/logic/ui.js").includes("floatField("), "helper");
});
Deno.test("UX2L: focus ring is the focus role, no accent ring", () => {
  for (const f of ["../src/table.css", "../../kmap/src/kmap.css", "../../solver/src/solver.css", "../../number-systems/src/numbers.css"]) {
    assert(!/outline: 2px solid var\(--role-accent\)/.test(read(f)), f);
  }
});
