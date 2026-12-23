// TOYUXB: every element using a loom-info button class must be styled: it carries .ui-btn on a page that loads ui.css,
// or loom-info.css holds a base (unconditional) rule for that class. Catches the Still Point break.
const here = new URL("../", import.meta.url);
const root = new URL("../", here);
const fail = (m) => { throw new Error(m); };
const CLASSES = ["loom-info-button", "loom-info-close"];

// Base rule = selector list containing .cls at top level (not inside an @media block).
export function hasBaseRule(css, cls) {
  const top = css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  return new RegExp(`\.${cls}(?![\w-])[^{}]*\{`).test(top);
}
export function unstyled(page, css) {
  const hasUi = page.includes("tools/shared/ui.css");
  const out = [];
  for (const m of page.matchAll(/class="([^"]*)"/g)) {
    const list = m[1].split(/\s+/);
    for (const cls of CLASSES) {
      if (!list.includes(cls)) continue;
      if (!(hasUi && list.includes("ui-btn")) && !hasBaseRule(css, cls)) out.push(`${cls} in class="${m[1]}"`);
    }
  }
  return out;
}

Deno.test("every loom-info button/close element is styled", () => {
  const css = Deno.readTextFileSync(new URL("assets/css/loom-info.css", root));
  let seen = 0;
  for (const e of Deno.readDirSync(here)) {
    if (!e.name.endsWith(".qmd")) continue;
    const page = Deno.readTextFileSync(new URL(e.name, here));
    seen += CLASSES.filter((c) => page.includes(c)).length;
    const bad = unstyled(page, css);
    if (bad.length) fail(`${e.name}: unstyled ${bad.join("; ")}`);
  }
  if (seen < 3) fail("test found no users of the classes; it is vacuous");
});

Deno.test("detector fails on the Still Point case (no ui.css, no ui-btn, no base rule)", () => {
  const page = '<button class="loom-info-button">Info</button>';
  if (unstyled(page, "@media (max-width:700px){.loom-info-button{min-height:44px}}").length !== 1) fail("missed unstyled button");
  if (unstyled(page, ".loom-info-button{color:red}").length !== 0) fail("base rule not accepted");
  if (unstyled('<link href="tools/shared/ui.css"><button class="ui-btn loom-info-button">', "").length !== 0) fail("ui-btn rejected");
});
