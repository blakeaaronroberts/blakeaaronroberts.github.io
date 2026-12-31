// EX1: reads a drawn logic output into blocks (headings, paragraphs, lists, tables) and writes them as LaTeX, Markdown
// or SVG, so that every table and equation in it leaves, not only the first. Maths comes from its TeX source.

import { S } from "./strings.js";

const BLOCK = new Set(["ADDRESS", "ARTICLE", "DIV", "DL", "FIGURE", "FOOTER", "HEADER", "LI", "OL", "P", "SECTION", "TABLE", "UL", "H1", "H2", "H3", "H4", "H5", "H6", "DETAILS", "SUMMARY"]);
const SKIPPED_CLASS = /(^|\s)(fe-output-actions|an-bar|an-export|ns-through)(\s|$)/;
const SKIPPED_TAG = new Set(["SVG", "SCRIPT", "STYLE", "INPUT", "TEXTAREA"]);

const tagOf = (n) => String(n.tagName).toUpperCase();
const attr = (n, name) => n.getAttribute?.(name) ?? null;
const kidsOf = (n) => [...(n.childNodes ?? [])];

function skipped(n) {
  const tag = tagOf(n);
  return SKIPPED_TAG.has(tag) || n.hidden === true || n.hasAttribute?.("hidden") || n.hasAttribute?.("data-math-note")
    || SKIPPED_CLASS.test(attr(n, "class") ?? "") || (tag === "BUTTON" && !/(^|\s)tt-cell(\s|$)/.test(attr(n, "class") ?? ""));
}

// ---- reading ----

/** Text that may still hold \( \) or \[ \] (not yet typeset) as segments. */
function segmentsOfText(s) {
  return String(s).split(/(\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\])/).filter(Boolean).map((part) =>
    /^\\[([]/.test(part) ? { math: part.slice(2, -2), display: part[1] === "[" } : { text: part });
}

/** The inline content of a node: [{ text } | { math, display }]. */
function inline(n, maths, out = []) {
  if (n.nodeType === 3) { out.push(...segmentsOfText(n.textContent)); return out; }
  if (n.nodeType !== 1 || skipped(n)) return out;
  const tag = tagOf(n);
  if (tag === "MJX-CONTAINER") {
    const item = maths.get(n);
    out.push(item ? { math: item.tex, display: item.display } : { text: attr(n, "aria-label") ?? n.textContent });
  } else if (tag === "SELECT") out.push({ text: String(n.value ?? "") });
  else if (tag === "BR") out.push({ text: " " });
  else {
    let element = false;
    for (const kid of kidsOf(n)) {
      // Neighbouring elements are spaced by the page's layout, not by text.
      if (element && kid.nodeType === 1 && !skipped(kid)) out.push({ text: " " });
      element = kid.nodeType === 1 && !skipped(kid);
      inline(kid, maths, out);
    }
  }
  return out;
}

const empty = (segments) => segments.every((s) => s.math === undefined && !s.text.trim());

function tableOf(node, maths) {
  const rows = [], head = [];
  const visit = (n, inHead) => {
    for (const kid of kidsOf(n)) {
      if (kid.nodeType !== 1 || skipped(kid)) continue;
      if (tagOf(kid) === "TR") {
        const cells = kidsOf(kid).filter((c) => c.nodeType === 1 && /^T[HD]$/.test(tagOf(c)) && !skipped(c))
          .map((c) => ({ content: inline(c, maths), cols: Number(attr(c, "colspan") ?? 1) || 1, rows: Number(attr(c, "rowspan") ?? 1) || 1 }));
        (inHead ? head : rows).push(cells);
      } else visit(kid, inHead || tagOf(kid) === "THEAD");
    }
  };
  visit(node, false);
  const all = [...head, ...rows], grid = all.map(() => []);
  all.forEach((cells, r) => {
    let c = 0;
    for (const cell of cells) {
      while (grid[r][c] !== undefined) c++;
      for (let dr = 0; dr < cell.rows && r + dr < all.length; dr++) {
        for (let dc = 0; dc < cell.cols; dc++) grid[r + dr][c + dc] = dr === 0 && dc === 0 ? cell : { covered: true, below: dr > 0, left: dc > 0, of: cell };
      }
      c += cell.cols;
    }
  });
  const width = Math.max(1, ...grid.map((r) => r.length));
  return { type: "table", width, head: head.length, grid: grid.map((r) => Array.from({ length: width }, (_, c) => r[c] ?? { content: [], cols: 1, rows: 1 })) };
}

function collect(node, maths, blocks) {
  let run = [], element = false;
  const flush = () => { if (!empty(run)) blocks.push({ type: "para", content: run }); run = []; element = false; };
  for (const kid of kidsOf(node)) {
    if (kid.nodeType === 1 && skipped(kid)) continue;
    const tag = kid.nodeType === 1 ? tagOf(kid) : "";
    if (!BLOCK.has(tag)) {
      if (element && kid.nodeType === 1) run.push({ text: " " });
      element = kid.nodeType === 1;
      inline(kid, maths, run);
      continue;
    }
    flush();
    if (tag === "DETAILS" && !(kid.open || kid.hasAttribute?.("open"))) continue;   // a closed fold is not on screen
    if (tag === "TABLE") blocks.push(tableOf(kid, maths));
    else if (/^H\d$/.test(tag)) blocks.push({ type: "heading", content: inline(kid, maths) });
    else if (tag === "UL" || tag === "OL") {
      const items = kidsOf(kid).filter((li) => li.nodeType === 1 && !skipped(li)).map((li) => { const own = []; collect(li, maths, own); return own; });
      if (items.length) blocks.push({ type: "list", ordered: tag === "OL", items });
    } else collect(kid, maths, blocks);
  }
  flush();
}

/** The blocks of an output element. `maths` maps each typeset container to { tex, display }. */
export function blocksOf(output, maths = new Map()) {
  const blocks = [];
  const tag = tagOf(output);
  if (tag === "TABLE") blocks.push(tableOf(output, maths));
  else collect(output, maths, blocks);
  return blocks;
}

// ---- plain text numerals to TeX ----

const SUB = "₀₁₂₃₄₅₆₇₈₉", SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const OPERATOR = /^[=+\-−×÷≈<>≤≥·]$/;
const OPERAND = /^[-−+(]*(?:[0-9A-F./\u0305()]*\d[0-9A-F./\u0305()]*|[A-F]|base)[₀-₉⁰¹²³⁴-⁹]*(?:\^\(?[-−]?\w+\)?)?\)*$/;
const NEEDS_MATHS = /[₀-₉⁰¹²³⁴-⁹^\u0305×÷−≈≤≥·]/;
const SYMBOL = { "−": "-", "×": "\\times", "÷": "\\div", "≈": "\\approx", "≤": "\\le", "≥": "\\ge", "·": "\\cdot" };

function mathOfRun(run) {
  return run
    .replace(/[0-9A-F./\u0305]*[A-F][0-9A-F./\u0305]*/g, (s) => `\\mathrm{${s}}`)
    .replace(/(?:[0-9A-F]\u0305)+/g, (s) => `\\overline{${s.replace(/\u0305/g, "")}}`)
    .replace(/base/g, "\\mathrm{base}")
    .replace(/[₀-₉]+/g, (s) => `_{${[...s].map((c) => SUB.indexOf(c)).join("")}}`)
    .replace(/[⁰¹²³⁴-⁹]+/g, (s) => `^{${[...s].map((c) => SUP.indexOf(c)).join("")}}`)
    .replace(/\^\(?([-−]?\w+)\)?/g, "^{$1}")
    .replace(/[−×÷≈≤≥·]/g, (c) => SYMBOL[c]);
}

/** Text with each numeric expression in $...$; the words round it go through `escape`. */
export function texOfText(text, escape = (s) => s) {
  const tokens = String(text).split(/(\s+)/);
  const out = [];
  let run = [];
  const flush = () => {
    const space = [];
    while (run.length && /^\s+$/.test(run.at(-1))) space.unshift(run.pop());
    const joined = run.join("");
    const maths = NEEDS_MATHS.test(joined) || run.some((t) => t === "=" || t === "+");
    out.push(joined && maths ? `$${mathOfRun(joined)}$` : escape(joined), escape(space.join("")));
    run = [];
  };
  for (const token of tokens) {
    if (/^\s*$/.test(token)) { if (run.length) run.push(token); else out.push(token); continue; }
    const [, core, tail] = /^(.*?)([,:;.]*)$/.exec(token);
    if (OPERATOR.test(core) || OPERAND.test(core)) {
      run.push(core);
      if (tail) { flush(); out.push(escape(tail)); }
    } else { flush(); out.push(escape(token)); }
  }
  flush();
  return out.join("");
}

// ---- writing ----

const LATEX_CHAR = { "\\": "\\textbackslash{}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}", "✓": "$\\checkmark$", "✕": "$\\times$", "×": "$\\times$", "→": "$\\to$", "—": "---", "’": "'", "Σ": "$\\Sigma$", "Π": "$\\Pi$" };
/** Text safe to put in LaTeX. */
export const escapeLatex = (text) => String(text).replace(/[\\{}#$%&_~^✓✕×→—’ΣΠ]/g, (c) => LATEX_CHAR[c] ?? `\\${c}`);
const escapeMd = (text) => String(text).replace(/[\\*_$<]/g, "\\$&").replace(/\|/g, "\\|");

/** One line of inline content. Neighbouring formulas joined by an operator become one formula. */
function line(content, escape) {
  let out = "", words = "";
  const flush = () => { out += texOfText(words, escape); words = ""; };
  for (const s of joinFormulas(content)) {
    if (s.math === undefined) words += s.text.replace(/\s+/g, " ");
    else { flush(); out += `$${s.math.trim()}$`; }
  }
  flush();
  return out.replace(/ {2,}/g, " ").trim();
}

function joinFormulas(content) {
  const out = [];
  let between = "";
  for (const s of content) {
    if (s.math === undefined) { between += s.text; continue; }
    const sign = /^\s*([+=])\s*$/.exec(between)?.[1];
    if (sign && out.at(-1)?.math !== undefined) out.push({ math: `${out.pop().math.trim()} ${sign} ${s.math.trim()}` });
    else { if (between) out.push({ text: between }); out.push(s); }
    between = "";
  }
  if (between) out.push({ text: between });
  return out;
}
const displayed = (content) => {
  const real = content.filter((s) => s.math !== undefined || s.text.trim());
  return real.length === 1 && real[0].display ? real[0].math.trim() : null;
};

function latexTableOf(t) {
  const rows = t.grid.map((row, r) => row.flatMap((cell) => {
    if (cell.covered) {
      if (cell.left) return [];
      return [cell.of.cols > 1 ? `\\multicolumn{${cell.of.cols}}{c}{}` : ""];
    }
    const text = line(cell.content, escapeLatex);
    return [cell.cols > 1 ? `\\multicolumn{${cell.cols}}{c}{${text}}` : text];
  }).join(" & ") + " \\\\" + (r === t.head - 1 ? "\n\\hline" : ""));
  return [`\\begin{tabular}{${"l".repeat(t.width)}}`, "\\hline", ...rows, "\\hline", "\\end{tabular}"].join("\n");
}

/** Markdown has one header row, so stacked headings are joined down each column. */
function markdownTableOf(t) {
  const cell = (c) => (c.covered ? "" : line(c.content, escapeMd));
  const headRows = Math.max(1, t.head);
  const head = Array.from({ length: t.width }, (_, c) => {
    const parts = t.grid.slice(0, headRows).map((r) => line((r[c].covered ? r[c].of : r[c]).content, escapeMd)).filter(Boolean);
    return [...new Set(parts)].join(": ");
  });
  const row = (cells) => `| ${cells.join(" | ")} |`;
  return [row(head), row(Array(t.width).fill("---")), ...t.grid.slice(headRows).map((r) => row(r.map(cell)))].join("\n");
}

function latexOf(blocks) {
  return blocks.map((b) => {
    if (b.type === "table") return latexTableOf(b);
    if (b.type === "heading") return `\\textbf{${line(b.content, escapeLatex)}}`;
    if (b.type === "list") {
      const env = b.ordered ? "enumerate" : "itemize";
      return [`\\begin{${env}}`, ...b.items.map((item) => `\\item ${latexOf(item)}`), `\\end{${env}}`].join("\n");
    }
    const math = displayed(b.content);
    return math ? `\\[${math}\\]` : line(b.content, escapeLatex);
  }).join("\n\n");
}

function markdownOf(blocks) {
  return blocks.map((b) => {
    if (b.type === "table") return markdownTableOf(b);
    if (b.type === "heading") return `### ${line(b.content, escapeMd)}`;
    if (b.type === "list") {
      return b.items.map((item, i) => {
        const mark = b.ordered ? `${i + 1}. ` : "- ";
        return mark + markdownOf(item).split("\n").join(`\n${" ".repeat(mark.length)}`);
      }).join("\n");
    }
    const math = displayed(b.content);
    return math ? `$$${math}$$` : line(b.content, escapeMd);
  }).join("\n\n");
}

/** Blocks (headings, text, tables, maths) as LaTeX. */
export const blocksLatex = (blocks) => `${latexOf(blocks)}\n`;
/** The same blocks as Markdown. */
export const blocksMarkdown = (blocks) => `${markdownOf(blocks)}\n`;

// ---- SVG ----

const TEX_SIGN = { sum: "Σ", prod: "Π", cdot: "·", times: "×", div: "÷", approx: "≈", le: "≤", ge: "≥", to: "→", oplus: "⊕", quad: " ", left: "", right: "", ",": " ", ";": " ", " ": " " };

/** TeX as runs of readable text, each on the line (""), raised ("super") or lowered ("sub"). */
function texRuns(tex) {
  let i = 0;
  const runs = [];
  const group = (shift, bar) => {
    if (tex[i] !== "{") { one(shift, bar); return; }
    i++;
    while (i < tex.length && tex[i] !== "}") one(shift, bar);
    i++;
  };
  const push = (s, shift, bar) => {
    const text = bar ? [...s].map((c) => `${c}\u0305`).join("") : s;
    if (runs.at(-1)?.shift === shift) runs.at(-1).text += text; else runs.push({ text, shift });
  };
  const one = (shift, bar) => {
    const c = tex[i++];
    if (c === "^" || c === "_") group(c === "^" ? "super" : "sub", bar);
    else if (c === "{") { i--; group(shift, bar); }
    else if (c === "\\") {
      const name = /^[A-Za-z]+|^[\s\S]/.exec(tex.slice(i))?.[0] ?? "";
      i += name.length;
      if (name === "overline" || name === "bar") group(shift, true);
      else if (["mathrm", "text", "mathit", "mathbf", "operatorname"].includes(name)) group(shift, bar);
      else push(TEX_SIGN[name] ?? name, shift, bar);
    } else push(c, shift, bar);
  };
  while (i < tex.length) one("", false);
  return runs;
}

const xml = (text) => String(text).replace(/[&<>\"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const runsOf = (content) => content.flatMap((s) => (s.math === undefined ? [{ text: s.text.replace(/\s+/g, " "), shift: "" }] : texRuns(s.math)));
const lengthOf = (runs) => runs.reduce((n, r) => n + [...r.text.replace(/\u0305/g, "")].length, 0);
const spans = (runs) => runs.map((r, i) => {
  const text = i === 0 ? r.text.trimStart() : r.text;
  return r.shift ? `<tspan baseline-shift="${r.shift}" font-size="70%">${xml(text)}</tspan>` : xml(text);
}).join("").trim();

/** The blocks stacked in one SVG. */
export function blocksSvg(blocks, { label = S.common.output, color = "currentColor", font = "serif", size = 16 } = {}) {
  const nodes = [], row = size * 1.8, pad = size * 0.8, char = size * 0.6;
  let y = 0, wide = 1;
  const draw = (list, indent) => {
    for (const b of list) {
      if (b.type === "list") {
        b.items.forEach((item, i) => {
          nodes.push(`<text x="${indent}" y="${Math.ceil(y + size)}">${b.ordered ? `${i + 1}.` : "•"}</text>`);
          const before = y;
          draw(item, indent + size * 1.8);
          if (y === before) y += row;
        });
      } else if (b.type === "table") {
        const runs = b.grid.map((r) => r.map((c) => (c.covered ? null : runsOf(c.content))));
        const widths = Array.from({ length: b.width }, (_, c) => Math.max(size, ...b.grid.map((r, i) => (!r[c].covered && r[c].cols === 1 ? lengthOf(runs[i][c]) * char : 0))) + pad * 2);
        b.grid.forEach((r, i) => r.forEach((cell, c) => {
          if (cell.covered || cell.cols === 1) return;
          const have = widths.slice(c, c + cell.cols).reduce((a, w) => a + w, 0), need = lengthOf(runs[i][c]) * char + pad * 2;
          if (need > have) widths[c + cell.cols - 1] += need - have;
        }));
        const total = widths.reduce((a, w) => a + w, 0), rule = (at) => nodes.push(`<path d="M${indent} ${Math.ceil(at)}h${Math.ceil(total)}" stroke="${xml(color)}" stroke-width="1" fill="none"/>`);
        rule(y);
        b.grid.forEach((r, i) => {
          let x = indent;
          r.forEach((cell, c) => {
            if (!cell.covered) {
              const span = widths.slice(c, c + cell.cols).reduce((a, w) => a + w, 0);
              nodes.push(`<text x="${x + span / 2}" y="${Math.ceil(y + size * 1.2)}" text-anchor="middle" font-weight="${i < b.head ? 550 : 400}">${spans(runs[i][c])}</text>`);
            }
            x += widths[c];
          });
          y += row;
          if (i === b.head - 1) rule(y);
        });
        rule(y);
        y += pad;
        wide = Math.max(wide, indent + total);
      } else {
        const runs = runsOf(b.content);
        nodes.push(`<text x="${indent}" y="${Math.ceil(y + size)}"${b.type === "heading" ? ' font-weight="600"' : ""} xml:space="preserve">${spans(runs)}</text>`);
        y += row;
        wide = Math.max(wide, indent + lengthOf(runs) * char);
      }
    }
  };
  draw(blocks, 0);
  const width = Math.ceil(wide + 1), height = Math.ceil(Math.max(y, 1) + 1);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${xml(label)}"><g fill="${xml(color)}" font-family="${xml(font)}" font-size="${size}">${nodes.join("")}</g></svg>`;
}
