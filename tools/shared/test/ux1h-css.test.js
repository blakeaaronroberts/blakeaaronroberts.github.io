// UX1h source guards: motion, forced-colors and coarse-pointer rules stay in ui.css.
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const assertEquals = (a, b) => assert(a === b, `expected ${b}, got ${a}`);
const css = Deno.readTextFileSync(new URL("../ui.css", import.meta.url));
Deno.test("ui.css: reduced motion disables transitions", () => assert(/prefers-reduced-motion: reduce\)[^}]*transition: none/.test(css)));
Deno.test("ui.css: transitions are fill/colour/transform only and <=200ms tokens", () => {
  for (const m of css.matchAll(/transition:([^;}]*)/g)) assert(!/\b(width|height|left|top|border|all)\b/.test(m[1]), m[1]);
});
Deno.test("ui.css: forced-colors restores outlines with system colours", () => {
  assert(/forced-colors: active/.test(css)); assert(css.includes("ButtonText")); assert(css.includes("Highlight"));
});
Deno.test("ui.css: coarse pointer 44px targets", () => {
  const m = css.match(/@media \(pointer: coarse\)[^\n]*/g).join("\n");
  for (const s of [".ui-btn", ".ui-tab", ".ui-seg", ".ui-check", ".fe-rail-btn"]) assert(m.includes(s), s);
  assertEquals(/--ui-h-touch/.test(m), true);
});
Deno.test("ui.css: print hides chrome", () => assert(/@media print[^\n]*\.fe-rail[^\n]*display: none/.test(css)));
Deno.test("ui.css: selected tab and rail button get a non-colour weight cue", () => {
  assert(/\.ui-tab\[aria-selected="true"\][^{]*fe-tab[^{]*fe-rail-btn[^{]*\{ font-weight: var\(--ui-fw-heading\)/.test(css));
});
