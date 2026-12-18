// BUG-WB0: the Workbench's .fe is position: fixed against the navbar; no rule may make a railed .fe relative (it collapsed to ~190 px).
const css = await Deno.readTextFile(new URL("../editor-shell.css", import.meta.url));
const editor = await Deno.readTextFile(new URL("../../schematic-editor/editor.css", import.meta.url));

Deno.test("BUG-WB0: no rule gives a railed .fe a relative position", () => {
  for (const [sheet, text] of [["editor-shell.css", css], ["editor.css", editor]]) {
    for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const [, sel, body] = m;
      if (!/position:\s*relative/.test(body)) continue;
      for (const s of sel.replace(/:is\(\.fe, \.ts\)/g, ".fe").split(",").map((x) => x.trim())) {
        const hitsFe = /(^|[^\w-])\.fe\b/.test(s) || /:is\(\.fe,/.test(s);
        if (hitsFe && /\[data-rail\]$/.test(s) && !/\[data-embedded\]/.test(s)) throw new Error(`${sheet}: "${s}" makes .fe relative`);
      }
    }
  }
});

Deno.test("BUG-WB0: .fe stays fixed in editor.css", () => {
  if (!/\.fe \{\s*position: fixed;/.test(editor)) throw new Error(".fe is not position: fixed");
});
