// Curated embeds (scripts/embeds-lib.js): only the chosen modules are shipped, with no links and their own storage.
import { filesFor, manifestProblems, pageFor, MODULES } from "../../../scripts/embeds-lib.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const root = new URL("../../../", import.meta.url);

Deno.test("an embed ships only the chosen modules and shared code", async () => {
  for (const id of Object.keys(MODULES)) {
    const files = await filesFor(root, [`${MODULES[id]}/src/index.js`]);
    assert(files.includes(`${MODULES[id]}/src/app.js`), `${id}: the page code, loaded on demand, is found`);
    const other = files.filter((f) => !f.startsWith(`${MODULES[id]}/`) && !f.startsWith("tools/shared/"));
    assert(!other.length, `${id} ships ${other.join(", ")}`);
    for (const f of files) await Deno.stat(new URL(f, root));
  }
});

Deno.test("every manifest can be built, and its page has no link and keeps its own storage", async () => {
  for await (const e of Deno.readDir(new URL("embeds/", root))) {
    if (!e.isDirectory) continue;
    const m = JSON.parse(await Deno.readTextFile(new URL(`embeds/${e.name}/embed.json`, root)));
    assert(!manifestProblems(m, e.name).length, manifestProblems(m, e.name).join("; "));
    const page = pageFor(m, [], { light: "l.css", dark: "d.css", fonts: [] });
    assert(!/<a\s/i.test(page) && page.includes('name="robots" content="noindex"'));
    assert(page.includes('"embed/" + config.id') && !page.includes("localStorage"));
  }
  assert(manifestProblems({ id: "x", title: "t", modules: ["schematic-editor"] }, "x").length);
});

Deno.test("the quick embeds of the editors keep their own storage", async () => {
  for (const page of ["workbench", "schematic-editor", "timing-diagram"]) {
    const q = await Deno.readTextFile(new URL(`tools/${page}/index.qmd`, root));
    assert(/storage: "embed\//.test(q), page);
  }
});
