// E2.5: the editors follow the shared design language (no drop shadows, no literal colours, ink for "on").
const read = (p) => Deno.readTextFile(new URL(`../../../${p}`, import.meta.url));
const assert = (c, m = "assertion failed") => { if (!c) throw new Error(m); };

Deno.test("editor.css: no drop shadow, no literal colour, no blur, scrim for backdrops", async () => {
  const css = await read("tools/schematic-editor/editor.css");
  assert(!/box-shadow:\s*0\s+[1-9]/.test(css), "a drop shadow remains");
  assert(!/rgba?\(\s*\d|#[0-9a-fA-F]{3,8}\b/.test(css), "a literal colour remains");
  assert(!/backdrop-filter/.test(css), "backdrop-filter");
  assert(!/::backdrop\s*\{[^}]*color-mix/.test(css), "backdrop not using --role-scrim");
  assert(!/--bs-font-monospace/.test(css), "editor.css reads Bootstrap's mono font");
});

Deno.test("selected and pressed editor controls fill with ink, not accent", async () => {
  for (const p of ["tools/shared/shell.css", "tools/timing/src/timing.css", "tools/schematic-editor/editor.css"]) {
    const css = await read(p);
    for (const m of css.matchAll(/([^{}]*\[aria-(?:pressed|selected)="true"\][^{}]*)\{([^}]*)\}/g)) {
      if (/inset|underline|border-bottom/.test(m[2]) || /\.td-subtabs/.test(m[1])) continue;
      assert(!/background:\s*var\(--role-accent/.test(m[2]), `${p}: ${m[1].trim()} fills with accent`);
    }
  }
});

Deno.test("E2.6: no selected, pressed, expanded or on state uses accent", async () => {
  const files = ["tools/shared/shell.css", "tools/shared/ui.css", "tools/shared/editor-shell.css", "tools/timing/src/timing.css", "tools/schematic-editor/editor.css"];
  for (const p of files) {
    const css = await read(p);
    for (const m of css.matchAll(/([^{}]*(?:\[aria-(?:pressed|selected|expanded)="true"\]|\[data-on\])[^{}]*)\{([^}]*)\}/g)) {
      assert(!/--role-accent/.test(m[2]), `${p}: ${m[1].trim()} uses accent`);
    }
  }
  const ui = await read("tools/shared/ui.css");
  assert(/\.ui-tab \{[^}]*linear-gradient\(var\(--role-ink\)/.test(ui), ".ui-tab underline not ink");
  assert(/\.ui-secbar \{[^}]*linear-gradient\(var\(--role-ink\)/.test(ui), ".ui-secbar fill not ink");
});

Deno.test("CODE1: code entry is one shared class, theme tokens only, on every source textarea", async () => {
  const shell = await read("tools/shared/shell.css");
  const rule = shell.match(/\.code-entry \{([^}]*)\}/)?.[1] ?? "";
  assert(rule, ".code-entry missing from shell.css");
  assert(!/#[0-9a-f]{3,8}\b|rgb\(/i.test(rule), ".code-entry hard-codes a colour");
  assert(/var\(--role-ink\)/.test(rule) && /var\(--ui-font-mono\)/.test(rule), ".code-entry must use role and ui tokens");
  for (const [p, re] of [["tools/shared/src/svinput-panel.js", /className: "code-entry svin-text"/], ["tools/figure-editor/src/systemverilog.js", /code-entry svin-text/],
    ["tools/timing/src/shell.js", /code-entry td-srctext/], ["tools/schematic-editor/src/svpanel.js", /code-entry fe-sv-text/],
    ["tools/logic/analyze/src/app.js", /code-entry an-editor/], ["tools/slides/src/app.js", /code-entry slides-source/], ["tools/figure-editor/src/function-cases.js", /code-entry td-truth-input/]]) {
    assert(re.test(await read(p)), `${p} lacks .code-entry`);
  }
  for (const p of ["tools/shared/svinput.css", "tools/shared/logic.css", "tools/timing/src/timing.css"]) {
    assert(!/\.(svin-text|an-editor|td-srctext)\s*\{[^}]*(font-family|background-image)/.test(await read(p)), `${p} restyles code entry`);
  }
});

Deno.test("TM5: the timing Source buttons come from the shared helper, with the same labels everywhere", async () => {
  const { sourceButtonsHtml } = await import("../src/source-buttons.js");
  const html = sourceButtonsHtml("b");
  for (const label of ["Use this source", "Upload source", "Clear", "Save source", "Copy"]) assert(html.includes(`>${label}</button>`), `helper lacks ${label}`);
  assert(/sourceButtonsHtml/.test(await read("tools/timing/src/shell.js")), "timing shell does not use the helper");
});
