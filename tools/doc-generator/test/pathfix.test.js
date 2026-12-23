// Figure file names: URL-encoded paths decode once; spaces, parentheses, +, commas, non-ASCII and nested folders are kept;
// anything that could break out of \includegraphics{...} or inject TeX stays rejected with an unsafe-figure warning.
import { mdToLatex } from "../src/markdown.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(a === b, `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const has = (s, part, m = "") => assert(s.includes(part), `${m} expected to find ${JSON.stringify(part)} in ${JSON.stringify(s)}`);
const codes = (r) => r.warnings.map((w) => w.code);
const incl = (file) => `\\includegraphics[width=\\linewidth]{${file}}`;

const one = (src) => mdToLatex(`![Cap](${src})\n`);

const accepted = [
  ["Photos/IMG%201234.jpg", "Photos/IMG 1234.jpg", "%20 decodes to a space"],
  ["Photos/IMG%20%281%29.jpg", "Photos/IMG (1).jpg", "%28 and %29 decode to parentheses"],
  ["a+b.png", "a+b.png", "plus is kept"],
  ["fig,2.png", "fig,2.png", "comma is kept"],
  ["Caf%C3%A9.png", "Café.png", "percent-encoded UTF-8 decodes to non-ASCII letters"],
  ["Caf%C3%A9%20%E6%97%A5.png", "Café 日.png", "raw non-ASCII letters (encoded space) are kept"],
  ["my_img.png", "my_img.png", "underscore is kept"],
  ["a/b/c%20d.png", "a/b/c d.png", "nested folders with a space"],
  ["Plot%20v2.0.svg", "Plot v2.0", "svg extension stripped, dots kept"],
];

for (const [src, file, why] of accepted) {
  Deno.test(`figure file accepted: ${why}`, () => {
    const r = one(src);
    has(r.tex, incl(file), `${src}:`);
    assert(!codes(r).includes("unsafe-figure"), `${src}: unexpected unsafe-figure`);
    assert(!r.tex.includes("\\fbox{figure}"), `${src}: still a placeholder`);
  });
}

const rejected = [
  ["../x.png", "parent segment"],
  ["a/../x.png", "parent segment inside a path"],
  ["/etc/x.png", "absolute path"],
  ["a{b}.png", "raw braces"],
  ["a%7Bb%7D.png", "encoded braces"],
  ["a\\b.png", "backslash"],
  ["a%5Cb.png", "encoded backslash"],
  ["a%25b.png", "%25 decodes to a literal percent sign, a TeX comment character"],
  ["a%zz.png", "malformed percent escape"],
  ["a%23b.png", "encoded hash"],
  ["a%24b.png", "encoded dollar"],
  ["a%26b.png", "encoded ampersand"],
  ["a%5Ebb.png", "encoded caret"],
  ["a~b.png", "tilde"],
  ["C:x.png", "colon"],
  ["a%0Ab.png", "encoded newline (control character)"],
];

for (const [src, why] of rejected) {
  Deno.test(`figure file rejected: ${why}`, () => {
    const r = one(src);
    assert(codes(r).includes("unsafe-figure"), `${src}: expected unsafe-figure, got ${JSON.stringify(codes(r))}`);
    has(r.tex, "\\fbox{figure}", `${src}:`);
    assert(!r.tex.includes("\\includegraphics"), `${src}: must not reach includegraphics`);
  });
}

Deno.test("subfigure group: the same file check per image, good and bad mixed", () => {
  const md = "![A](Photos/IMG%201.jpg)\n![B](a{b}.png)\nFigure: Both.\n";
  const r = mdToLatex(md);
  has(r.tex, incl("Photos/IMG 1.jpg"), "good member:");
  has(r.tex, "\\fbox{figure}", "bad member:");
  assert(codes(r).includes("unsafe-figure"), "bad member warns");
  eq(r.tex.split("\\begin{subfigure}").length - 1, 2, "both members stay subfigures");
});

Deno.test("subfigure group: encoded names decode in every member", () => {
  const r = mdToLatex("![A](Photos/IMG%201.jpg)\n![B](Photos/IMG%202%20%28b%29.jpg)\n");
  has(r.tex, incl("Photos/IMG 1.jpg"), "first:");
  has(r.tex, incl("Photos/IMG 2 (b).jpg"), "second:");
  assert(!codes(r).includes("unsafe-figure"), "no warning");
});
