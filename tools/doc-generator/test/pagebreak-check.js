// Stranded-heading check for a compiled PDF. A heading is stranded when it is the last text on its page or has fewer than
// MIN_BODY body lines below it on that page. Headings are read, in order, from the Markdown source; the page text comes from
// `pdftotext -layout` (one call, pages split on form feeds).
//
//   node tools/doc-generator/test/pagebreak-check.js <file.pdf> <source.md>
//   -> prints one line per stranded heading and "stranded: N of M headings found"
//   exports: headingsFromMarkdown, pagesFromText, findStranded, checkPdf (the unit tests use the pure ones)
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

export const MIN_BODY = 3;

const clean = (s) => s.replace(/\{[^}]*\}\s*$/, "").replace(/[`*_]/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim();
const NUM = /^(?:[A-Z]|[IVXLC]+|\d+(?:\.\d+)*)[.)]?\s+/;   // section numbers: 1.12, I., A., 1)
const norm = (s) => { let t = clean(s); while (NUM.test(t)) t = t.replace(NUM, ""); return t.toLowerCase(); };

/** Headings in document order: [{ level, text }]. Fenced code is skipped. */
export function headingsFromMarkdown(md) {
  const out = [];
  let fence = false;
  for (const line of md.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; continue; }
    if (fence) continue;
    const m = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (m) out.push({ level: m[1].length, text: clean(m[2]) });
  }
  return out;
}

/** Page texts from pdftotext output (pages are separated by form feeds). */
export function pagesFromText(txt) {
  const pages = txt.split("\f");
  if (pages.length && pages[pages.length - 1].trim() === "") pages.pop();
  // A run of 4+ spaces in -layout output separates two columns (IEEEtran), so each column's text is its own line.
  return pages.map((p) => p.split(/\r?\n/).flatMap((l) => l.split(/\s{4,}/)).map((l) => l.trim()));
}

const isPageNumber = (l) => /^\s*-?\s*\d+\s*-?\s*$/.test(l);

/**
 * Find each heading on its page (headings occur in order; a heading may wrap over two PDF lines) and count the body lines
 * below it on the same page. Returns { found: [{ page, level, text, below }], stranded: [...], missing: [texts not found] }.
 */
export function findStranded(pages, headings, { minBody = MIN_BODY } = {}) {
  const found = [], missing = [];
  const hn = headings.map((h) => norm(h.text));
  const lines = pages.map((pg) => pg.map((l) => ({ raw: l, n: norm(l) })));
  let k = 0;
  for (let p = 0; p < lines.length; p++) {
    const pg = lines[p];
    for (let i = 0; i < pg.length && k < headings.length; i++) {
      if (!pg[i].n) continue;
      const join = pg[i + 1] ? `${pg[i].n} ${pg[i + 1].n}` : "";
      for (let j = k; j < Math.min(headings.length, k + 10); j++) {
        if (!hn[j]) continue;
        const end = pg[i].n === hn[j] ? i : join === hn[j] ? i + 1 : -1;
        if (end < 0) continue;
        let below = 0;
        for (let q = end + 1; q < pg.length; q++) {
          if (!pg[q].n || isPageNumber(pg[q].raw)) continue;
          if (hn.includes(pg[q].n)) continue;   // a heading is not body; a run of headings above the body is not stranded
          below++;
        }
        found.push({ page: p + 1, level: headings[j].level, text: headings[j].text, below });
        for (let m = k; m < j; m++) missing.push(headings[m].text);
        k = j + 1;
        i = end;
        break;
      }
    }
  }
  for (let m = k; m < headings.length; m++) missing.push(headings[m].text);
  return { found, stranded: found.filter((f) => f.below < minBody), missing };
}

/** pdftotext -layout over the whole file, then the check. */
export function checkPdf(pdfPath, mdPath, opts) {
  const txt = execFileSync("pdftotext", ["-layout", pdfPath, "-"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const headings = headingsFromMarkdown(readFileSync(mdPath, "utf8"));
  return { ...findStranded(pagesFromText(txt), headings, opts), headings: headings.length };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const [pdf, md] = process.argv.slice(2);
  if (!pdf || !md) { console.error("usage: pagebreak-check.js <file.pdf> <source.md>"); process.exit(2); }
  const r = checkPdf(pdf, md);
  for (const s of r.stranded) console.log(`page ${s.page}: stranded ${"#".repeat(s.level)} ${s.text} (${s.below} body lines below)`);
  if (r.missing.length) console.log(`not found in PDF: ${r.missing.length}: ${r.missing.join(" | ")}`);
  console.log(`stranded: ${r.stranded.length} of ${r.found.length} headings found (${r.headings} in source)`);
}
