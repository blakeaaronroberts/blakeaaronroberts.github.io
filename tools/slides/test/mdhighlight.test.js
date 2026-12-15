// BUG19: the Markdown highlighter keeps every character, in order, and marks what it should.
import { highlight } from "../src/mdhighlight.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const plain = (h) => h.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

Deno.test("highlight keeps the text exactly", () => {
  const t = "---\nmarp: true\n---\n\n# Title <b>\n\n- one **two** `x` $a<b$\n\n```figure\nsource: a & b\n```\n<!-- note -->\nplain *it*\n";
  assert(plain(highlight(t)) === t, "text changed");
});
Deno.test("highlight marks headings, code, bold, rules", () => {
  const h = highlight("# Hi\n\n---\n\n**b** `c`\n```\nx\n```");
  for (const c of ["md-head", "md-rule", "md-mark", "md-code", "md-fence"]) assert(h.includes(c), c);
  assert(!highlight("<script>").includes("<script>"), "escaped");
});
