// UX3 (UXREV5 B3): selection-pane section headers open as a sliding rail section; keyboard, focus ring and reduced motion kept.
// Source guards only (no browser): panes.js markup and editor-shell.css rules.
import { paneHtml } from "../src/editor/shell/panes.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const css = Deno.readTextFileSync(new URL("../editor-shell.css", import.meta.url));
const ui = Deno.readTextFileSync(new URL("../ui.css", import.meta.url));

Deno.test("panes: a section header is a native summary with the sec class", () => {
  const html = paneHtml({ title: "Selection", cls: "fe-pane", html: "<p>x</p>" });
  assert(/<details class="fe-pane"[^>]*><summary class="label-mono fe-pane-head"/.test(html), html);
});
Deno.test("panes: a section header keeps its tip and keyboard summary", () => {
  const html = paneHtml({ title: "Figure", cls: "fe-pane", tip: "Figure pane", html: "" });
  assert(html.includes('<summary class="label-mono fe-pane-head" data-tip="Figure pane">'), html);
});
Deno.test("css: section body slides open with a keyframe", () => {
  assert(/\.fe-pane-head\s*\+\s*\*|\.fe-pane\[open\] > :not\(summary\)[^{]*\{[^}]*animation: fe-pane-slide/.test(css) || /fe-pane-head[^{]*\{[^}]*animation:\s*fe-pane-slide/.test(css), "slide rule");
  assert(/@keyframes fe-pane-slide\s*\{[^}]*translateY/.test(css), "keyframes");
});
Deno.test("css: section header keeps a focus-visible ring", () => {
  assert(/\.fe-pane-head:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--role-focus\)/.test(css));
});
Deno.test("css: reduced motion stops the section slide", () => {
  assert(/@media \(prefers-reduced-motion: reduce\)[^}]*fe-pane-head[^}]*animation: none/.test(css));
});
Deno.test("css: section slide uses ui duration and ease tokens only", () => {
  const m = css.match(/fe-pane-slide[^;]*;/g) ?? [];
  assert(m.length > 0);
  assert(!/\b\d+ms\b/.test(css.split("\n").filter((l) => l.includes("fe-pane-head")).join("\n")));
});
Deno.test("ui.css: buttons and section heads hover with the role hover token", () => {
  assert(/\.ui-btn:hover[^{]*\{ background: var\(--role-hover\)/.test(ui));
  assert(/\.ui-disc > summary:hover[^{]*\{[^}]*var\(--role-hover\)/.test(ui));
});
