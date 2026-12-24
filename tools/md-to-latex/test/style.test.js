// Static check (no render): the page uses the same shared look as the other text-based tools (Requirements, Interface
// Definition, Doc Generator): the shared sheets, the form column and cards, the shared select, and no raw colours.
const here = new URL(".", import.meta.url);
const read = (rel) => Deno.readTextFile(new URL(rel, here));
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

const qmd = await read("../index.qmd");
const page = await read("../src/page.js");
const css = await read("../src/md-to-latex.css");

const SHARED = ["../shared/ui.css", "../shared/shell.css", "../shared/editor-shell.css", "../shared/form-card.css", "../shared/src/editor/float-field.css"];

Deno.test("index.qmd loads the shared sheets the reference tools load", () => {
  for (const s of SHARED) assert(qmd.includes(s), `index.qmd does not load ${s}`);
  assert(qmd.indexOf("../shared/form-card.css") < qmd.indexOf("src/md-to-latex.css"), "form-card.css must load before the page's own sheet");
});

Deno.test("the page is a shared form column with cards (ui-form, ui-form-card)", () => {
  assert(/ui-form\b/.test(page), "page.js has no ui-form column");
  assert(/ui-form-card/.test(page), "page.js has no ui-form-card section");
});

Deno.test("section heads are the shared heading with a ui-note hint", () => {
  assert(/h\("h3"/.test(page), "page.js has no h3 section heads");
  assert(/ui-note/.test(page), "page.js has no ui-note hint line");
});

Deno.test("buttons use the shared ui-btn class", () => {
  const buttons = page.match(/h\("button", \{[^\n]*/g) ?? [];
  assert(buttons.length >= 2, "expected the Copy and Download buttons");
  for (const b of buttons) assert(/class: "ui-btn/.test(b), `button without ui-btn: ${b.slice(0, 80)}`);
});

Deno.test("the document class is a shared ui-select, not a native select", () => {
  assert(!/h\("select"/.test(page), "page.js still builds a native <select>");
  assert(/createUiSelect\(/.test(page), "page.js does not use createUiSelect");
  assert(/ui-select\.js/.test(page), "page.js does not import ui-select.js");
  assert(/id: "mdl-class"|"mdl-class"/.test(page), "the mdl-class id is gone");
});

Deno.test("the file input and textarea keep their ids", () => {
  for (const id of ["mdl-file", "mdl-src", "mdl-preview"]) assert(page.includes(`"${id}"`), `id ${id} missing`);
});

Deno.test("no raw hex colours or rgb in the page or its stylesheet", () => {
  const bad = /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/;
  assert(!bad.test(page), "raw colour in page.js");
  assert(!bad.test(css), "raw colour in md-to-latex.css");
});

Deno.test("the 375px overflow fix survives", () => {
  assert(/#mdl-file\s*\{[^}]*max-width:\s*100%/.test(css), "#mdl-file max-width:100% removed");
});
