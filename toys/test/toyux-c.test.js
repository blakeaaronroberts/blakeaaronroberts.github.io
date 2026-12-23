// TOYUX1-C: Still Point chrome uses the tools' shared classes and tokens (tools/shared/ui.css).
// The toy art (canvas, iframes) keeps its own look; only controls, panels, type and spacing are checked here.
const here = new URL("../", import.meta.url);
const read = (n) => Deno.readTextFileSync(new URL(n, here));
const fail = (m) => { throw new Error(m); };
const noLiterals = (name, css) => {
  if (/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(css)) fail(`${name}: colour literal`);
  if (/font-family:\s*["'a-zA-Z]/.test(css.replace(/font-family:\s*var\(/g, ""))) fail(`${name}: font set by value`);
  if (/border[a-z-]*:[^;]*\d+px solid/.test(css)) fail(`${name}: hairline border (tools use fills, not rules)`);
  if (/--role-accent\)?;?\s*outline|outline:[^;]*--role-accent\b/.test(css)) fail(`${name}: focus ring must use --role-focus`);
};

Deno.test("Still Point loads ui.css; its dialog is a ui-dialog, not the bordered loom-info", () => {
  const t = read("still-point.qmd");
  if (!t.includes("../tools/shared/ui.css")) fail("ui.css not linked");
  if (t.includes("loom-info")) fail("still uses loom-info chrome");
  if (!/<dialog class="ui-dialog[^"]*" id="stillInfo"/.test(t)) fail("info dialog is not ui-dialog");
  if (!/<h2 id="stillInfoTitle" tabindex="-1" autofocus>/.test(t)) fail("dialog heading lost autofocus target");
  if (!/<div class="b">/.test(t)) fail("dialog body is not .b");
});

Deno.test("Still Point controls are ui-btn in a ui-floatbar", () => {
  const t = read("still-point.qmd");
  if (!/class="still-actions ui-floatbar"/.test(t)) fail("actions are not a ui-floatbar");
  for (const id of ["stillPause", "stillClear", "stillSound", "stillInfoButton", "stillInfoClose"]) {
    const m = t.match(new RegExp(`<button[^>]*id="${id}"[^>]*>`));
    if (!m) fail(`${id} missing`);
    if (!/class="[^"]*\bui-btn\b/.test(m[0])) fail(`${id} is not ui-btn`);
    if (/loom-info-(button|close)/.test(m[0])) fail(`${id} still uses the old bordered button`);
  }
  if (!/id="stillStatus"[^>]*class="[^"]*ui-micro|class="[^"]*ui-micro[^"]*"[^>]*id="stillStatus"/.test(t)) fail("status is not ui-micro");
});

Deno.test("Still Point CSS: tokens only, focus ring is --role-focus", () => {
  const css = read("../assets/css/still-point.css");
  noLiterals("still-point.css", css);
  if (!css.includes("--role-focus")) fail("canvas focus ring does not use --role-focus");
  if (/\.still-actions button\s*\{[^}]*padding:\s*\.\d/.test(css)) fail("button padding by value overrides ui-btn");
  if (css.includes("--bs-font-monospace")) fail("chrome type is not the ui fonts");
});
