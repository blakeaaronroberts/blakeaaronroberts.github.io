// SL2a: Marp directives pass through (local, global, theme classes) and inline HTML/CSS renders behind a sanitiser.
import { Marp } from "../src/third_party/marp/marp.js";
import { createDeck, sanitizeHtml } from "../src/deck.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const theme = await Deno.readTextFile(new URL("../src/marp-theme.css", import.meta.url));
const deck = createDeck(Marp, theme);

Deno.test("local directives reach their slide only", () => {
  const md = "# A\n\n<!-- _class: lead -->\n<!-- _paginate: true -->\n<!-- _header: HEAD -->\n<!-- _footer: FOOT -->\n<!-- _backgroundColor: #123456 -->\n<!-- _color: #abcdef -->\n\n---\n\n# B\n";
  const { html } = deck.render(md);
  const [a, b] = html.split(/(?=<svg data-marpit-svg)/).slice(1, 3);
  assert(/<section[^>]*class="lead"/.test(a), "class on slide 1");
  assert(!/class="lead"/.test(b), "not on slide 2");
  assert(/<header>HEAD<\/header>/.test(a) && /<footer>FOOT<\/footer>/.test(a), "header, footer");
  assert(/data-header|<header/.test(a) && !/HEAD/.test(b), "not carried on");
  assert(/background-color:\s*#123456/.test(a) && /color:\s*#abcdef/.test(a), "colours");
  assert(/data-marpit-pagination="/.test(a), "paginate");
});

Deno.test("global directives carry to every slide", () => {
  const md = "---\npaginate: true\nheader: HH\nfooter: FF\nsize: 4:3\nstyle: |\n  h1 { text-decoration: underline; }\n---\n\n# A\n\n---\n\n# B\n";
  const { html, css } = deck.render(md);
  assert((html.match(/<header>HH<\/header>/g) ?? []).length === 2 && (html.match(/<footer>FF<\/footer>/g) ?? []).length === 2, "both slides");
  assert((html.match(/data-marpit-pagination="/g) ?? []).length === 2, "page numbers");
  assert(/text-decoration:\s*underline/.test(css), "style directive");
  assert(/960px/.test(html + css), "size 4:3");
});

Deno.test("theme provides classes lead, invert, center and header/footer rules", () => {
  const { css } = deck.render("# A\n");
  for (const c of ["section.lead", "section.invert", "section.center", "section header", "section footer"]) assert(css.includes(c), c);
});

Deno.test("inline HTML and CSS render", () => {
  const md = '<style>.x { color: red; }</style>\n\n<div class="x" style="position:absolute;left:10px;top:20px">box</div>\n\n<span>a</span> <br> <b>b</b> <table><tr><td>t</td></tr></table>\n';
  const { html, css } = deck.render(md);
  assert(/<div class="x" style="position:absolute;left:10px;top:20px">box<\/div>/.test(html), html);
  assert(/<br\s*\/?>/.test(html) && /<table>/.test(html) && /<span>a<\/span>/.test(html), "tags kept");
  assert(/\.x\s*\{\s*color:\s*red/.test(css) || /color:\s*red/.test(css), "style block reaches CSS");
});

Deno.test("sanitiser strips active content", () => {
  const evil = '<script>alert(1)</script><img src="x" onerror="alert(1)"><iframe src="data:text/html,x"></iframe><object data="x"></object><embed src="x"><form action="x"><input></form>'
    + '<a href="javascript:alert(1)">l</a><div onclick="x()" style="background:url(https://e.example/a.png)">d</div><link rel="stylesheet" href="x"><meta http-equiv="refresh" content="0"><base href="x">';
  const { html, css } = deck.render("# T\n\n" + evil + "\n");
  assert(!/<script|<iframe|<object|<embed|<form|<link|<meta|<base|<input/i.test(html), html);
  assert(!/\son\w+\s*=/i.test(html) && !/javascript:/i.test(html), html);
  assert(!/https?:\/\//.test(html + css.replace(/xmlns="[^"]*"/g, "")), "no network address");
  assert(sanitizeHtml("<p onclick='x'>ok</p>") === "<p>ok</p>", sanitizeHtml("<p onclick='x'>ok</p>"));
});
