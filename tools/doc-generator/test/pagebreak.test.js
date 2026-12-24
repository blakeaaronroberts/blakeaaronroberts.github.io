// PGBRK: no heading is stranded at the foot of a page. Needspace reserves room before each heading (more for \section than
// \subsection); a heading that opens a figure or table reserves the float instead; the penalties and needspace load once per
// class preamble; article and corporate do not stretch spacing (raggedbottom), IEEEtran is left alone.
import { mdToLatex } from "../src/markdown.js";
import * as M from "../src/model.js";
import { presetById } from "../src/outline.js";
import { toDocument } from "../../md-to-latex/src/convert.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const has = (s, part, m = "") => assert(s.includes(part), `${m} expected to find ${JSON.stringify(part)}`);
const count = (s, part) => s.split(part).length - 1;

const PEN = ["\\clubpenalty=10000", "\\widowpenalty=10000", "\\displaywidowpenalty=10000"];
const HEADS = [[1, "section"], [2, "subsection"], [3, "subsubsection"], [4, "paragraph"], [5, "subparagraph"]];

// Each heading line is preceded by exactly one \Needspace line, for every level.
Deno.test("mdToLatex: a Needspace precedes every heading level", () => {
  for (const [level, cmd] of HEADS) {
    const md = `${"#".repeat(level)} Title ${level}\n\nBody text.\n`;
    const tex = mdToLatex(md, { depth: 0, prefix: "p" }).tex;   // depth 0 is the converter's real use: # = section
    const lines = tex.split("\n");
    const i = lines.findIndex((l) => l.startsWith(`\\${cmd}`));
    assert(i > 0, `no \\${cmd} line for level ${level}: ${tex}`);
    assert(/^\\Needspace\{[^}]+\}$/.test(lines[i - 1]), `no Needspace before \\${cmd}: ${lines[i - 1]}`);
  }
});

Deno.test("mdToLatex: the section reserve is bigger than the subsection reserve", () => {
  const amt = (md) => /\\Needspace\{([\d.]+)\\baselineskip\}/.exec(mdToLatex(md, { depth: 0, prefix: "p" }).tex)[1];
  assert(Number(amt("# A\n\nx\n")) > Number(amt("## A\n\nx\n")), "section must reserve more than subsection");
  assert(Number(amt("## A\n\nx\n")) >= Number(amt("### A\n\nx\n")), "subsection reserves at least as much as subsubsection");
});

Deno.test("mdToLatex: a heading that opens a figure reserves the float, not a line count", () => {
  const tex = mdToLatex("## Results\n\n![Plot](plot.png)\n\nFig. text.\n", { depth: 0, prefix: "p" }).tex;
  has(tex, "\\Needspace{0.25\\textheight}\n\\subsection{Results}", "float reserve before heading");
  assert(!tex.includes("\\Needspace{2\\baselineskip}"), "no baselineskip reserve when a figure follows");
});

Deno.test("mdToLatex: a heading that opens a table reserves the float too", () => {
  const tex = mdToLatex("## Data\n\nTable: Values {#tbl:v}\n\n| a | b |\n|---|---|\n| 1 | 2 |\n", { depth: 0, prefix: "p" }).tex;
  has(tex, "\\Needspace{0.25\\textheight}\n\\subsection{Data}", "table reserve");
});

Deno.test("mdToLatex: a heading with no float after it keeps the line reserve; setext headings too", () => {
  const tex = mdToLatex("Title\n=====\n\nText.\n", { depth: 0, prefix: "p" }).tex;
  has(tex, "\\Needspace{", "setext heading reserved");
  assert(!/\\Needspace\{0\.25/.test(tex), "text follows: line reserve only");
});

Deno.test("compile: the outline's section headings get a Needspace before \\section", () => {
  const doc = M.newDoc(presetById("system-doc"));
  const tex = M.compile(doc, {}).tex;
  const lines = tex.split("\n");
  const heads = lines.map((l, i) => [l, i]).filter(([l]) => /^\\(sub)*section\{/.test(l));
  assert(heads.length > 3, "outline has headings");
  for (const [, i] of heads) assert(/^\\Needspace\{/.test(lines[i - 1]), `no Needspace before line ${i + 1}`);
});

Deno.test("compile: IEEEtran preamble loads needspace once and sets the three penalties", () => {
  const tex = M.compile(M.newDoc(presetById("system-doc")), {}).tex;
  eq(count(tex, "\\usepackage{needspace}"), 1, "needspace loaded once");
  for (const p of PEN) has(tex, p);
});

const CLASSES = ["IEEEtran", "article", "corporate"];
for (const cls of CLASSES) {
  Deno.test(`md-to-latex ${cls}: needspace once, penalties set, no duplicate usepackage`, () => {
    const tex = toDocument("---\ntitle: T\n---\n\n# A\n\nText.\n\n## B\n\nMore.\n", { cls }).tex;
    eq(count(tex, "\\usepackage{needspace}"), 1, "needspace once");
    for (const p of PEN) has(tex, p);
    const uses = tex.match(/\\usepackage(\[[^\]]*\])?\{([^}]*)\}/g) ?? [];
    const seen = new Set();
    for (const u of uses) for (const pkg of u.replace(/\\usepackage(\[[^\]]*\])?\{/, "").replace("}", "").split(",")) {
      const k = pkg.trim();
      assert(!seen.has(k), `duplicate usepackage ${k}`);
      seen.add(k);
    }
    has(tex, "\\Needspace{", "headings reserve room");
  });
}

Deno.test("md-to-latex: article and corporate are ragged at the bottom; IEEEtran is not", () => {
  for (const cls of ["article", "corporate"]) has(toDocument("# A\n\nx\n", { cls }).tex, "\\raggedbottom", cls);
  assert(!toDocument("# A\n\nx\n", { cls: "IEEEtran" }).tex.includes("\\raggedbottom"), "IEEEtran untouched");
});
