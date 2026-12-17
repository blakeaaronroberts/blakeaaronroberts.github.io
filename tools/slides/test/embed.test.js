// EMB1.1: Slides in an outside page keeps its own storage, apart from the site's.
import { storageFor } from "../src/index.js";
import { EDIT_STORAGE } from "../src/edit.js";
import { assert, assertEquals } from "../../schematic-editor/test/helpers.js";

Deno.test("standalone keeps its keys; an embed gets its own", () => {
  for (const q of ["", "?x=1"]) assertEquals(storageFor(q), { draft: "slides-draft-v1", edit: EDIT_STORAGE });
  for (const q of ["?embed", "?a=1&embed=1"]) {
    const s = storageFor(q);
    assertEquals(s.draft, "embed/slides/draft-v1");
    for (const k of [s.edit.storage, s.edit.timingStorage]) assert(k.startsWith("embed/slides/"));
  }
});

Deno.test("the page starts the embed and picks keys through storageFor", async () => {
  const q = await Deno.readTextFile(new URL("../index.qmd", import.meta.url));
  assert(q.includes('startEmbed("slides")') && q.includes("storageFor(location.search)"));
});

Deno.test("the app reads its keys from options, and has no link out", async () => {
  const a = await Deno.readTextFile(new URL("../src/app.js", import.meta.url));
  assert(a.includes("options.storage?.draft") && a.includes("...editStorage"));
  assert(!/<a [^>]*href=["']https?:/.test(a));
});

Deno.test("EDITOR_CSS loads float-field.css, and the file exists", async () => {
  const src = await Deno.readTextFile(new URL("../src/app.js", import.meta.url));
  const m = src.match(/EDITOR_CSS = \[([^\]]*)\]/);
  assert(m, "EDITOR_CSS found");
  const hrefs = [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
  const href = hrefs.find((h) => h.endsWith("float-field.css"));
  assert(href, "float-field.css listed");
  await Deno.stat(new URL(href, new URL("../src/app.js", import.meta.url)));
});
