// F26: neither the Marp bundle nor an exported deck loads a font from another site.
const assert = (c, m) => { if (!c) throw new Error(m); };
import { exportHtml } from "../src/deck.js";
const here = new URL("../src/third_party/marp/marp.js", import.meta.url);
Deno.test("Marp bundle has no remote @import or font host", async () => {
  const t = await Deno.readTextFile(here);
  assert(!/@import\s+(url\(\s*)?["']?\s*https?:/i.test(t), "remote @import");
  assert(!/fonts\.bunny\.net/.test(t), "bunny");
});
Deno.test("export without fonts has no @import or fonts.* URL", () => {
  const out = exportHtml({ title: "t", html: "<section>a</section>", css: "@import 'https://fonts.bunny.net/x';a{b:c}", roles: "", fonts: [] });
  assert(!/@import/i.test(out) && !/https?:\/\/fonts\./.test(out), "remote font in export");
});
