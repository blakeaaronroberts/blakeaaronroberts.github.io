// BUG39: the absolute tab bar needs a top inset on the shell; no later rule may zero it.
const css = async (p) => await Deno.readTextFile(new URL(`../../${p}`, import.meta.url));
Deno.test("rail padding shorthand keeps the tab bar inset", async () => {
  const shell = await css("shared/editor-shell.css"), ed = await css("schematic-editor/editor.css");
  if (!/\.fe:has\(\.fe-tabbar\)\s*\{[^}]*padding-top:\s*var\(--fe-tabbar-h\)/.test(ed)) throw new Error("base inset missing");
  const shorthand = /\[data-rail\]\s*\{[^}]*\bpadding:\s*0\b/.test(shell);
  const restore = /\[data-rail\]:has\(\.fe-tabbar\)\s*\{\s*padding-top:\s*var\(--fe-tabbar-h\)/.test(shell);
  if (shorthand && !restore) throw new Error("padding shorthand zeroes the tab bar inset");
});
