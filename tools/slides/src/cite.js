// Citations (S2c). No DOM. parseBib, ieee and build are the code of decks/marp_template/ieee-references.html (our own), so the
// tool and that page number and format alike. `[@key]` becomes `[[n]][key]`, numbered in order of first use, and the
// references slides and their link lines are rebuilt each time.

import { classify, linesOf, slideAt } from "./insert.js";
import { slidesOf } from "./blocks.js";

/* ---- BibTeX reader ------------------------------------------------------ */
const MONTHS = { jan: "Jan.", feb: "Feb.", mar: "Mar.", apr: "Apr.", may: "May", jun: "June", jul: "July", aug: "Aug.", sep: "Sept.", oct: "Oct.", nov: "Nov.", dec: "Dec." };

function parseBib(text) {
  const entries = new Map(), errors = [], strings = Object.assign({}, MONTHS);
  let i = 0;
  const ws = () => { while (i < text.length && /[\s,]/.test(text[i])) i++; };
  const word = (stop) => { const s = i; while (i < text.length && !stop.test(text[i])) i++; return text.slice(s, i).trim(); };
  function value() {
    let out = "";
    for (;;) {
      while (/\s/.test(text[i] || "")) i++;
      const c = text[i];
      if (c === "{") {
        const s = ++i; let d = 1;
        for (; i < text.length; i++) { if (text[i] === "\\") { i++; continue; } if (text[i] === "{") d++; else if (text[i] === "}" && --d === 0) break; }
        if (d) throw new Error("a { is never closed");
        out += text.slice(s, i++);
      } else if (c === '"') {
        const s = ++i; let d = 0;
        for (; i < text.length; i++) { if (text[i] === "\\") { i++; continue; } if (text[i] === "{") d++; else if (text[i] === "}") d--; else if (text[i] === '"' && d === 0) break; }
        if (i >= text.length) throw new Error('a " is never closed');
        out += text.slice(s, i++);
      } else {
        const w = word(/[\s,#}]/);
        if (!w) throw new Error("a field has no value");
        const k = w.toLowerCase();
        out += k in strings ? strings[k] : w;
      }
      while (/\s/.test(text[i] || "")) i++;
      if (text[i] !== "#") return out;
      i++;
    }
  }
  while ((i = text.indexOf("@", i)) !== -1) {
    const start = ++i, type = word(/[\s{(]/).toLowerCase();
    while (/\s/.test(text[i] || "")) i++;
    if (!/^[a-z]+$/.test(type) || !/[{(]/.test(text[i] || "")) { i = start; continue; }
    const close = text[i] === "{" ? "}" : ")";
    if (type === "comment") { i = start + 7; let d = 0; do { if (text[i] === "{") d++; if (text[i] === "}") d--; i++; } while (d > 0 && i < text.length); continue; }
    i++;
    let key = "";
    try {
      if (type === "preamble") { value(); continue; }
      if (type === "string") { ws(); const n = word(/[\s=]/).toLowerCase(); word(/=/); i++; strings[n] = value(); continue; }
      key = word(/[,}\s]/);
      const f = {};
      for (;;) {
        ws();
        if (i >= text.length) throw new Error("the entry is never closed");
        if (text[i] === close) { i++; break; }
        const name = word(/[=}\s@]/).toLowerCase();
        while (/\s/.test(text[i] || "")) i++;
        if (text[i] !== "=" || !name) throw new Error("something is wrong near “" + (name || text[i]) + "”");
        i++;
        f[name] = value().replace(/\s+/g, " ").trim();
      }
      if (entries.has(key)) errors.push("“" + key + "” appears more than once in the .bib file. The first one is used.");
      else entries.set(key, { key, type, f });
    } catch (e) {
      errors.push("Could not read the entry “" + (key || type) + "”: " + e.message + ".");
      const next = text.slice(start).search(/\n\s*@/);
      if (next < 0) break;
      i = start + next;
    }
  }
  return { entries, errors };
}

/* ---- LaTeX text to plain text ------------------------------------------- */
const ACCENT = { "'": "\u0301", "`": "\u0300", "^": "\u0302", '"': "\u0308", "~": "\u0303", "=": "\u0304", ".": "\u0307", c: "\u0327", v: "\u030C", u: "\u0306", H: "\u030B", r: "\u030A", k: "\u0328", d: "\u0323", b: "\u0331" };
const SYMBOL = { ss: "ß", o: "ø", O: "Ø", ae: "æ", AE: "Æ", oe: "œ", OE: "Œ", l: "ł", L: "Ł", aa: "å", AA: "Å", i: "ı", j: "ȷ", textregistered: "®", texttrademark: "™", copyright: "©", textmu: "µ", textdegree: "°", ldots: "…", dots: "…", textendash: "–", textemdash: "—", textasciitilde: "~", textbackslash: "\\", LaTeX: "LaTeX", TeX: "TeX" };
const plain = (s) => (s || "").split(/((?<!\\)\$[^$]+\$)/).map((p, n) => n % 2 ? p : plainPart(p)).join("").trim();
function plainPart(s) {
  return s
    .replace(/\\url\s*\{([^}]*)\}/g, "$1")
    .replace(/\\(?:([`'^"~=.])\s*|([cvuHrkdb])(?=\s*\{|\s+[A-Za-z\\])\s*)(?:\{\\?([A-Za-z])\}|\\?([A-Za-z]))/g, (m, a, b, x, y) => ((x || y) + ACCENT[a || b]).normalize("NFC"))
    .replace(/\\(?:emph|textit|textbf|textrm|textsc|texttt|textsuperscript|textsubscript|mbox|text)\s*(?=\{)/g, "")
    .replace(/\\([A-Za-z]+)(?:\{\}|\s+|(?![A-Za-z]))/g, (m, n) => n in SYMBOL ? SYMBOL[n] : m)
    .replace(/\\([&%$#_{}])/g, (m, c) => c === "{" ? "\uE000" : c === "}" ? "\uE001" : c)
    .replace(/---/g, "—").replace(/--/g, "–").replace(/``|''/g, (q) => q === "``" ? "“" : "”")
    .replace(/(?<!\\)~/g, "\u00A0").replace(/\\ /g, " ").replace(/[{}]/g, "")
    .replace(/\uE000/g, "{").replace(/\uE001/g, "}");
}
/* Escapes characters that Markdown would act on. Math between $ signs is kept. */
const md = (s) => s.split(/((?<!\\)\$[^$]+\$)/).map((p, n) => n % 2 ? p : p.replace(/[\\`*_[\]<>$]/g, "\\$&")).join("");

/* ---- IEEE formatting ---------------------------------------------------- */
function splitTop(s, re) {   /* split outside braces */
  const out = []; let d = 0, last = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\") { i++; continue; }
    if (s[i] === "{") d++; else if (s[i] === "}") d--;
    else if (!d) { re.lastIndex = i; const m = re.exec(s); if (m && m.index === i) { out.push(s.slice(last, i)); i += m[0].length - 1; last = i + 1; } }
  }
  out.push(s.slice(last));
  return out.map((x) => x.trim());
}
function oneName(raw) {
  if (/^\{[^]*\}$/.test(raw) && splitTop(raw, /\s/y).length === 1) return plain(raw);   /* {Texas Instruments} */
  const p = splitTop(raw, /,/y);
  let first = "", last = "", jr = "";
  if (p.length === 1) {
    const w = splitTop(p[0], /[\s~]+/y);
    let k = w.findIndex((x, n) => n > 0 && n < w.length && /^[a-z]/.test(plain(x)));   /* von, de, van */
    if (k < 0) k = w.length - 1;
    first = w.slice(0, k).join(" "); last = w.slice(k).join(" ");
  } else if (p.length === 2) [last, first] = p; else [last, jr, first] = p;
  const init = plain(first).split(/[\s\u00A0.]+/).filter(Boolean)
    .map((x) => x.split("-").filter(Boolean).map((y) => (/^[A-Z]{2,3}$/.test(y) ? y.split("").join(". ") : [...y][0].toUpperCase()) + ".").join("-")).join(" ");
  return [init, plain(last), plain(jr)].filter(Boolean).join(" ");
}
function names(raw) {
  if (!raw) return "";
  let list = splitTop(raw, /\s+and\s+/yi), others = false;
  if (list[list.length - 1].toLowerCase() === "others") { others = true; list.pop(); }
  list = list.filter(Boolean).map(oneName);
  if (list.length > 6) return list[0] + " *et al.*";
  if (others) return list.join(", ") + (list.length > 1 ? ", " : " ") + "*et al.*";
  if (list.length < 3) return list.join(" and ");
  return list.slice(0, -1).join(", ") + ", and " + list[list.length - 1];
}
const ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10 };
function edition(s) {
  s = plain(s).replace(/\s*(edition|ed\.?)$/i, "");
  if (!s) return "";
  const n = ORD[s.toLowerCase()] || (/^\d+(st|nd|rd|th)?$/i.test(s) ? parseInt(s, 10) : 0);
  if (!n) return s + " ed.";
  if (n === 1) return "";
  const t = n % 100;
  return n + (t > 10 && t < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th") + " ed.";
}
function monthName(s) { const k = plain(s).toLowerCase().slice(0, 3); return MONTHS[k] || (/^\d+$/.test(s) ? Object.values(MONTHS)[s - 1] || "" : plain(s)); }
function fullDate(s) {   /* 2025-10-16 -> Oct. 16, 2025 */
  const m = /^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?$/.exec(plain(s));
  if (!m) return plain(s);
  return m[2] ? monthName(m[2]) + " " + (m[3] ? +m[3] + ", " : "") + m[1] : m[1];
}
function dateOf(f) {
  if (f.year) {
    let mo = plain(f.month), day = plain(f.day);
    const m = /^(\d{1,2})\s+([A-Za-z.]+)$|^([A-Za-z.]+)\s+(\d{1,2})$/.exec(mo);
    if (m) { mo = m[2] || m[3]; day = m[1] || m[4]; }
    mo = monthName(mo);
    return mo ? mo + (day ? " " + day + "," : "") + " " + plain(f.year) : plain(f.year);
  }
  return fullDate(f.date);
}
const pages = (s) => { s = plain(s).replace(/\s*[-–]+\s*/g, "–"); return s && (/[–,]/.test(s) ? "pp. " : "p. ") + s; };
const quoted = (t, end) => { t = md(t.replace(/"([^"]*)"/g, "‘$1’").replace(/“/g, "‘").replace(/”/g, "’")).replace(/\.$/, ""); return "“" + t + (/[?!]$/.test(t) ? "" : end) + "”"; };
const italic = (t) => t && "*" + md(t).trim() + "*";
const join = (...a) => a.filter(Boolean).join(", ");
const stop = (s) => s && (/[.?!](\*|”)?$/.test(s) ? s : s + ".");

/* Returns the reference as Markdown, without its number. */
function ieee(e) {
  const f = e.f, t = plain(f.title), who = names(f.author);
  const org = md(plain(f.organization || f.institution || f.school || f.publisher));
  const place = md(plain(f.address || f.location)), date = dateOf(f), ed = edition(f.edition);
  const by = who.replace(/[_[\]<>`]/g, "\\$&");
  const eds = f.editor ? names(f.editor) + (/\sand\s/i.test(f.editor) ? ", Eds." : ", Ed.") : "";
  const vol = f.volume && "vol. " + md(plain(f.volume)), num = md(plain(f.number));
  const imprint = join((place && f.publisher ? place + ": " : "") + (md(plain(f.publisher)) || place), date);
  const site = plain(f.howpublished || f.organization || f.publisher).replace(/https?:\S+/, "").trim();
  let url = plain(f.url) || (/https?:\S+/.exec(plain(f.howpublished) + " " + plain(f.note)) || [""])[0];
  const doi = plain(f.doi).replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i, "");
  let r;
  switch (e.type) {
    case "article":
      r = join(by, quoted(t, ",") + " " + join(italic(plain(f.journal || f.journaltitle)), vol, num && "no. " + num, f.pages ? pages(f.pages) : f.eid && "Art. no. " + md(plain(f.eid)), date));
      break;
    case "inproceedings": case "conference":
      r = join(by, quoted(t, ",") + " in " + join(italic(plain(f.booktitle)), vol, place, date, pages(f.pages)));
      break;
    case "incollection": case "inbook":
      if (f.booktitle || e.type === "incollection")
        r = join(by, quoted(t, ",") + " in " + stop(join(italic(plain(f.booktitle)), vol, ed, eds)) + " " + join(imprint, f.chapter && "ch. " + md(plain(f.chapter)), pages(f.pages)));
      else r = stop(join(by, italic(t), vol, ed)) + " " + join(imprint, f.chapter && "ch. " + md(plain(f.chapter)), pages(f.pages));
      break;
    case "book": case "proceedings": case "collection":
      r = stop(join(by || eds, italic(t), vol, ed)) + " " + imprint;
      break;
    case "techreport": case "report":
      r = join(by, quoted(t, ",") + " " + join(org, place, md(plain(f.type)) || (num && /^[\d.\-]+$/.test(num) ? "Tech. Rep." : ""), date));
      if (num) r = join(by, quoted(t, ",") + " " + join(org, place, /^[\d.\-]+$/.test(num) ? (md(plain(f.type)) || "Tech. Rep.") + " " + num : num, date));
      break;
    case "phdthesis": case "mastersthesis": case "thesis": {
      const kind = md(plain(f.type)) || (e.type === "mastersthesis" ? "M.S. thesis" : "Ph.D. dissertation");
      r = join(by, quoted(t, ",") + " " + join({ phdthesis: "Ph.D. dissertation", mastersthesis: "M.S. thesis" }[kind] || kind, md(plain(f.department)), org, place, date));
      break;
    }
    case "standard":
      r = join(italic(t), num, date);
      break;
    case "manual":
      r = f.type
        ? join(by || org, quoted(t, ",") + " " + join(ed, by ? org : "", place, md(plain(f.type)), num, date))   /* datasheets */
        : join(by || org, italic(t), ed, by ? org : "", place, num, date);
      break;
    default: {
      const web = ["online", "electronic", "www"].includes(e.type) || url;
      if (web) r = [stop(by), quoted(t, "."), stop(join(md(site), date))].filter(Boolean).join(" ");
      else r = join(by, quoted(t, ",") + " " + join(md(site), num, date));
    }
  }
  r = r.replace(/, ?$/, "").replace(/,”\s*$/, ".”").trim();
  if (doi) return stop(r).replace(/\.$/, "") + ", doi: [" + md(doi) + "](https://doi.org/" + encodeURI(doi).replace(/[()]/g, escape) + ").";
  if (url) {
    const seen = fullDate(f.urldate || f.accessed || f.lastchecked || (/accessed:?\s*([^.\\]*\.?[^.\\]*)/i.exec(plain(f.note)) || [])[1]);
    return stop(r) + (seen ? " Accessed: " + md(seen.replace(/[.,;\s]+$/, "")) + "." : "") + " [Online]. Available: <" + url.replace(/[<>\s]/g, encodeURIComponent) + ">";
  }
  return stop(r);
}
function problems(e) {
  const f = e.f, miss = [];
  if (!f.title) miss.push("title");
  if (!f.author && !f.editor && !f.organization && !f.institution && !["standard", "manual"].includes(e.type)) miss.push("author");
  if (!f.year && !f.date && !f.urldate && !f.accessed) miss.push("year");
  if (e.type === "article" && !f.journal && !f.journaltitle) miss.push("journal");
  if (["inproceedings", "conference", "incollection"].includes(e.type) && !f.booktitle) miss.push("booktitle");
  if (e.type === "book" && !f.publisher) miss.push("publisher");
  return miss;
}

/* ---- Marp deck ---------------------------------------------------------- */
/* Same length as the input, with code, comments and styles blanked out. */
const blank = (m) => m.replace(/[^\n]/g, "\0");
const FENCE = /^( {0,3}|\s*[-*+] +)(`{3,}|~{3,})[^\n]*\n[^]*?(?:^\s*\2[`~]*[ \t]*$|(?![^]))/gm;
function mask(src) {
  return src
    .replace(FENCE, blank)
    .replace(/<!--[^]*?-->|<style\b[^]*?<\/style>|<script\b[^]*?<\/script>/gi, blank)
    .replace(/(`+)(?!`)[^\0]*?[^`\0]\1(?!`)/g, blank);
}
/* Start offset of every slide. */
function slideStarts(src) {
  const lines = mask(src).split("\n"), starts = []; let pos = 0, n = 0, prev = "";
  if (/^---\s*$/.test(lines[0])) {   /* front matter */
    pos = lines[0].length + 1; n = 1;
    while (n < lines.length && !/^---\s*$/.test(lines[n])) pos += lines[n++].length + 1;
    pos += (lines[n] || "").length + 1; n++;
  }
  starts.push(pos);
  for (; n < lines.length; n++) {
    const l = lines[n], rule = /^ {0,3}(?:(?:-[ \t]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})$/.test(l);
    const under = /^ {0,3}-+[ \t]*$/.test(l) && /^ {0,3}[^\s#>|<\-*+\0]/.test(prev) && !/^\s*\d+[.)] /.test(prev);   /* text over --- is a heading */
    const html = /^\s*<\/?[a-z]/i.test(prev);   /* --- directly after a tag belongs to the tag */
    pos += l.length + 1;
    if (rule && !under && !html) starts.push(pos);
    prev = l;
  }
  return starts;
}
const DEF = /^ {0,3}\[([^\]\n]+)\]:[ \t]*(\S+)[^\n]*$/;
const CITE = /\[@([^\]\n]+)\]|\[\[(\d+)(,[^\]\n]*)?\]\]\[([^\]\n]+)\]/g;

function build(deck, bibText) {
  const { entries, errors } = parseBib(bibText), notes = [...errors], missing = new Set();
  const nl = /\r\n/.test(deck) ? "\r\n" : "\n";
  let src = deck.replace(/\r\n/g, "\n");
  const lower = new Map([...entries.keys()].map((k) => [k.toLowerCase(), k]));
  const find = (k) => entries.has(k) ? k : lower.get(k.toLowerCase());

  /* 1. Take the old reference slides and old link lines out. */
  const m0 = mask(src), starts = slideStarts(src).concat(src.length + 1);
  const isRef = (s) => /<!--[^]*?_class:[^\n]*\breferences\b[^]*?-->/.test(s.replace(FENCE, blank).replace(/(`+)(?!`)[^\n]*?[^`\n]\1(?!`)/g, blank));
  /* A generated link points a reference slide from a cited key; any other #n link is the user's own. */
  const cited = new Set([...m0.matchAll(CITE)].filter((c) => c[4] !== undefined).map((c) => c[4].toLowerCase()));
  const generated = (d) => /^#\d+$/.test(d[2]) && (lower.has(d[1].toLowerCase()) || cited.has(d[1].toLowerCase()));
  let head = src.slice(0, starts[0]), at = -1, title = "# REFERENCES", kept = [], slides = [], count = 0, gone = [];
  for (let n = 0; n < starts.length - 1; n++) {
    const end = starts[n + 1];
    let body = src.slice(starts[n], end), sep = "";
    if (n < starts.length - 2) { const cut = body.replace(/\n$/, "").lastIndexOf("\n") + 1; sep = body.slice(cut); body = body.slice(0, cut); }
    const masked = m0.slice(starts[n], starts[n] + body.length).split("\n");
    const lines = body.split("\n").filter((l, k) => { const d = DEF.exec(masked[k]); return !(d && generated(d)); });
    body = lines.join("\n");
    if (isRef(body)) {
      count++;
      if (at < 0) at = slides.length;
      const h = lines.find((l) => /^#{1,2} /.test(l)); if (h && count === 1) title = h;
      gone.push(body);
      kept.push(...lines.filter((l) => DEF.test(l)));
    } else slides.push(body);
  }
  /* image data and other link lines at the end of the file stay at the end */
  let tail = "";
  if (slides.length) {
    const L = slides[slides.length - 1].replace(/\s+$/, "").split("\n"); let k = L.length;
    while (k > 0 && (DEF.test(L[k - 1]) || !L[k - 1].trim())) k--;
    kept.unshift(...L.slice(k).filter((l) => l.trim())); slides[slides.length - 1] = L.slice(0, k).join("\n") + "\n";
  }

  /* 2. Number the citations in the order they first appear. */
  const order = [];
  slides = slides.map((s) => {
    const m = mask(s); let out = "", last = 0;
    for (const c of m.matchAll(CITE)) {
      const raw = s.slice(c.index, c.index + c[0].length), hit = [...raw.matchAll(CITE)][0];
      if (!hit) continue;
      const items = hit[1] !== undefined ? ("@" + hit[1]).split(/;\s*(?=@)/).map((x) => { const q = /^@([^,]+?)\s*(?:,\s*([^]*))?$/.exec(x.trim()); return q ? [q[1], q[2]] : [x, ""]; })
        : [[hit[4], (hit[3] || "").replace(/^,\s*/, "")]];
      const text = items.map(([k, loc]) => {
        const key = find(k.trim());
        if (!key) { missing.add(k.trim()); return "[@" + k.trim() + (loc ? ", " + loc : "") + "]"; }
        if (!order.includes(key)) order.push(key);
        return "[[" + (order.indexOf(key) + 1) + (loc ? ", " + loc.trim().replace(/(\d)--?(?=\d)/g, "$1–") : "") + "]][" + key + "]";
      }).join(", ");
      out += s.slice(last, c.index) + text; last = c.index + c[0].length;
    }
    return out + s.slice(last);
  });
  const uncited = [...entries.keys()].filter((k) => !order.includes(k));
  if (!order.length) return { ok: false, deck, order, missing: [...missing], uncited, notes, slides: 0 };

  /* 3. Fill reference slides. A slide holds about 13 lines of 74 characters. */
  const groups = [[]]; let used = 0;
  order.forEach((k, n) => {
    const text = ieee(entries.get(k)), len = text.replace(/\]\([^)]*\)|[*\\<>]/g, "").length;
    const h = Math.ceil(len / 74) * 35 + 14;
    if (used + h > 520 && used) { groups.push([]); used = 0; }
    used += h; groups[groups.length - 1].push([k, n + 1 + ". " + text]);
    const miss = problems(entries.get(k)); if (miss.length) notes.push("“" + k + "” has no " + miss.join(" or ") + " in the .bib file.");
  });
  if (at < 0) at = slides.length;
  const refs = groups.map((g) => "\n<!-- _class: references -->\n\n" + title + "\n\n" + g.map((x) => x[1]).join("\n") + "\n");
  const links = groups.flatMap((g, n) => g.map((x) => "[" + x[0] + "]: #" + (at + n + 1)));
  slides.splice(at, 0, ...refs);
  tail = "\n" + links.join("\n") + "\n" + (kept.length ? "\n" + kept.join("\n") + "\n" : "");
  const body = slides.map((s, n) => (n ? "\n" : "") + s.replace(/^\n+|\s+$/g, "") + "\n").join("\n---\n");
  if (/^headingDivider:/m.test(head)) notes.push("This deck uses headingDivider, so the links from citations to the reference slides may open the wrong slide. The numbers are still right.");
  return { ok: true, deck: (head + (head ? "\n" : "") + body + tail).replace(/\n/g, nl), order, missing: [...missing], uncited, notes, slides: groups.length, first: at + 1, replaced: count };
}


/* ---- The tool ----------------------------------------------------------- */
/** The entries of a .bib file for a list: { entries: [{ key, title }], errors }. */
export function bibList(bib) {
  const { entries, errors } = parseBib(String(bib));
  return { entries: [...entries.values()].map((e) => ({ key: e.key, title: plain(e.f.title) })), errors };
}

/** Number the citations and rebuild the references slides. `ok` false leaves the deck as it was. */
export function updateReferences(md, bib) {
  if (!String(bib).trim()) return { ok: false, deck: md, missing: [], notes: [], slides: 0 };
  return build(md, bib);
}

/**
 * The edit that cites `key` on slide `index`: at `at` when that is in the slide's text, else at the end of the slide.
 * Null on a references slide.
 */
export function citeAt(md, at, index, key, locator = "") {
  const start = slidesOf(md)[index]?.start ?? md.length;
  const s = slideAt(md, start), lines = s.lines, { kind } = classify(lines);
  const own = lines.slice(s.first, s.last + 1);
  if (own.some((l) => /_class:.*\breferences\b/.test(l.text))) return null;
  const blocked = /<!--|-->|^\s*</;
  const here = own.findIndex((l) => at >= l.at && at <= l.at + l.text.length);
  const loc = String(locator).replace(/[[\];\r\n]+/g, " ").trim();
  const cite = `[@${key}${loc ? `, ${loc}` : ""}]`;
  const line = own[here];
  if (line?.text.trim() && kind[s.first + here] === "" && !blocked.test(line.text) && !DEF.test(line.text) && !/^ {0,3}#|^\s*\|/.test(line.text) && at > line.at) {
    const before = /\s/.test(md[at - 1]) ? "" : " ", after = /[\s.,;:!?)]|^$/.test(md[at] ?? "") ? "" : " ";
    return { from: at, to: at, insert: before + cite + after };
  }
  let i = s.last;
  while (i >= s.first && (!lines[i]?.text.trim() || DEF.test(lines[i].text))) i--;
  if (i < s.first) { const p = lines[s.first]?.at ?? md.length; return { from: p, to: p, insert: `${cite}\n` }; }
  const last = lines[i], end = last.at + last.text.length, eol = md.includes("\r\n") ? "\r\n" : "\n";
  const prose = kind[i] === "" && !blocked.test(last.text) && !/^ {0,3}#|^\s*\|/.test(last.text);
  return { from: end, to: end, insert: prose ? ` ${cite}` : `${eol}${eol}${cite}` };
}
