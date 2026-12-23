// UX2B2 (UXREV5 finding 2): the main preview is chosen by its class, not by DOM order.
// The sandboxed theme preview comes before the main preview in the markup, so a bare iframe selector picks the wrong one.
const read = (u) => Deno.readTextFileSync(new URL(u, import.meta.url));
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
Deno.test("UX2B2: theme preview iframe precedes the main preview in the markup", () => {
  const a = read("../src/app.js");
  const theme = a.indexOf("slides-theme-preview"), main = a.indexOf('class="slides-preview"');
  assert(theme > 0 && main > 0, "both previews present");
  assert(theme < main, "theme preview is first in DOM order (the trap this test guards)");
});
Deno.test("UX2B2: frame is selected by iframe.slides-preview, never the bare iframe", () => {
  const a = read("../src/app.js");
  assert(!/q\(\s*["']iframe["']\s*\)/.test(a), "bare q(\"iframe\") picks the theme preview");
  assert(a.includes('q("iframe.slides-preview")'), "selector iframe.slides-preview");
});
Deno.test("UX2B2: main preview carries the slides-preview class", () => {
  const a = read("../src/app.js");
  assert(/<iframe class="slides-preview"/.test(a), "class slides-preview on the main preview iframe");
});
