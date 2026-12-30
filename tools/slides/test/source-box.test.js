// SLIDESBUG: the deck is edited in the Markdown box, not in the Theme pane's CSS box, and Export waits for the drawing.
// The stub DOM invents a node for any selector, so the selectors mount asks for are checked against the page's real markup.
import { installDom } from "./dom-stub.js";
import { element, fakeDocument } from "../../shared/test/shell-dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

async function withMount(fn) {
  const dom = installDom();
  try {
    const { mount } = await import("../src/index.js");
    const el = dom.element(), asked = new Set(), one = el.querySelector.bind(el);
    el.querySelector = (s) => { asked.add(s); return one(s); };
    const tool = await mount(el, {});
    try { await fn({ el, tool, asked, dom }); } finally { tool.destroy(); }
  } finally { dom.restore(); }
}

Deno.test("SLIDESBUG: every selector mount looks up finds one element of the page, never the first of several", () => withMount(({ el, asked }) => {
  const page = element("div", fakeDocument());
  page.innerHTML = el.innerHTML;
  assert(page.querySelectorAll("textarea").length >= 2, "the markup did not parse");
  const several = [...asked].map((s) => [s, page.querySelectorAll(s).length]).filter(([, n]) => n > 1);
  assert(!several.length, several.map(([s, n]) => `${s}: ${n}`).join("; "));
}));

Deno.test("SLIDESBUG: the sample deck is in the Markdown box, and typing there changes the deck", () => withMount(async ({ el, tool }) => {
  const box = el.querySelector(".slides-source");
  assert(tool.app.source === box, "the deck's text is held by another box");
  assert(box.value.length > 0, "the Markdown box is empty");
  box.value = "# Typed\n\n---\n\n# Second";
  for (const f of box._ls.get("input")) f();
  await new Promise((ok) => setTimeout(ok, 300));
  assert(tool.app.deckState().markdown.startsWith("# Typed"), "the deck did not change");
  assert(el.querySelector(".slides-list").children.length === 2, `${el.querySelector(".slides-list").children.length} slides listed`);
}));

Deno.test("SLIDESBUG: Export right after typing waits for the new drawing", () => withMount(async ({ el, tool }) => {
  const box = el.querySelector(".slides-source");
  box.value = "# Just typed";
  for (const f of box._ls.get("input")) f();
  const html = await tool.app.exportText();   // no wait for the 250 ms typing pause
  assert(html.includes("Just typed"), "an old drawing was exported");
}));

Deno.test("SLIDESBUG: typing while Export waits: the file holds the newer text, and an old drawing never enables Print", () => withMount(async ({ el, tool }) => {
  const box = el.querySelector(".slides-source"), print = el.querySelector("[data-print]");
  const type = (text) => { box.value = text; for (const f of box._ls.get("input")) f(); };
  type("# Older");
  const file = tool.app.exportText();
  type("# Newer");
  const html = await file;
  assert(html.includes("Newer") && !html.includes("Older"), "an old drawing was exported");
  const drawing = tool.app.update();
  type("# Newest");
  await drawing;
  assert(print.disabled, "Print is on while the typed text is not drawn");
}));
