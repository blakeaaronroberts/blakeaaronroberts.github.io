// Writes explorations/kmaps/kmap.svg: role colours, STIX Two glyphs as paths (MathJax), one dash pattern per loop.
// Run: npm install mathjax@4.1.3 @mathjax/mathjax-stix2-font@4.1.3 in an empty folder outside the repo, then
//      node scripts/kmap-svg.cjs <that folder>     (the function drawn is F = sum m(0,1,2,5,8,9,10))
const fs = require("fs"), path = require("path");
const dir = path.resolve(process.argv[2], "node_modules");
const role = (name) => `var(--fig-${name}, currentColor)`;

require(path.join(dir, "mathjax")).init({
  loader: { require, load: ["input/tex", "output/svg"], paths: { "mathjax-stix2": path.join(dir, "@mathjax/mathjax-stix2-font") } },
  output: { font: "mathjax-stix2" },
  svg: { fontCache: "none" },
}).then(async (MathJax) => {
  const tex = async (src, x, y, size, anchor = "middle") => {
    const node = await MathJax.tex2svgPromise(src, { display: false });
    const svg = MathJax.startup.adaptor.serializeXML(node);
    const [minx, , w] = svg.match(/viewBox="([^"]+)"/)[1].split(" ").map(Number);
    const inner = svg.slice(svg.indexOf(">", svg.indexOf("<svg")) + 1, svg.lastIndexOf("</svg>"))
      .replace(/ data-(?!loop)[\w-]+="[^"]*"/g, "")
      .replace(/ (d|viewBox)="([^"]*)"/g, (_, a, v) => ` ${a}="${v.replace(/ /g, ",")}"`); // commas: runs of numbers never read as a phone number
    const k = size / 1000, shift = { start: 0, middle: w / 2, end: w }[anchor];
    return `<g transform="translate(${+(x - (shift + minx) * k).toFixed(2)},${y}) scale(${k})">${inner}</g>`;
  };
  const B = "\\overline{B}", C = "\\overline{C}", D = "\\overline{D}", A = "\\overline{A}";
  const loops = [
    { term: `${B}\\,${C}`, colour: "high", dash: "none", rects: [[84, 64, 112, 52, 14], [84, 244, 112, 52, 14]] },
    { term: `${B}\\,${D}`, colour: "accent", dash: "9 5", rects: [[89, 69, 42, 42, 10], [269, 69, 42, 42, 10], [89, 249, 42, 42, 10], [269, 249, 42, 42, 10]] },
    { term: `${A}\\,${C}\\,D`, colour: "flow", dash: "2 3", rects: [[154, 74, 32, 92, 12]] },
  ];
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 340" width="540" style="max-width:100%;height:auto;color:${role("ink")}">`,
    "<title>Four-variable K-map for F = Σm(0,1,2,5,8,9,10) with prime-implicant groupings</title>",
    `<rect width="540" height="340" rx="12" style="fill:var(--fig-background, none)"/>`];
  out.push(await tex("CD", 200, 26, 16), await tex("AB", 34, 185, 16));
  const gray = ["00", "01", "11", "10"], ones = [0, 1, 2, 5, 8, 9, 10];
  out.push(`<g opacity="0.64">`);
  for (let i = 0; i < 4; i++) out.push(await tex(gray[i], 110 + 60 * i, 50, 14), await tex(gray[i], 72, 95 + 60 * i, 14, "end"));
  out.push("</g>", `<g fill="none" stroke="currentColor" stroke-opacity="0.2" stroke-width="1.5"><rect x="80" y="60" width="240" height="240"/>`);
  for (const x of [140, 200, 260]) out.push(`<line x1="${x}" y1="60" x2="${x}" y2="300"/>`);
  for (const y of [120, 180, 240]) out.push(`<line x1="80" y1="${y}" x2="320" y2="${y}"/>`);
  out.push("</g>");
  for (const l of loops) for (const [x, y, w, h, r] of l.rects)
    out.push(`<rect data-loop="${l.colour}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke-width="3" stroke-dasharray="${l.dash}" style="stroke:${role(l.colour)}"/>`);
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
    const g = (n) => parseInt(gray[n], 2), v = ones.includes(g(row) * 4 + g(col)) ? 1 : 0;
    out.push(`<g opacity="${v ? 1 : 0.4}">${await tex(String(v), 110 + 60 * col, 97 + 60 * row, 20)}</g>`);
  }
  for (const [i, l] of loops.entries()) {
    const y = 96 + 34 * i;
    out.push(`<line x1="350" y1="${y}" x2="380" y2="${y}" stroke-width="4" stroke-dasharray="${l.dash}" style="stroke:${role(l.colour)}"/>`, await tex(l.term, 390, y + 5, 16, "start"));
  }
  out.push(await tex("F = \\sum m(0,1,2,5,8,9,10)", 350, 232, 13, "start"));
  out.push(await tex(`F = ${loops.map((l) => l.term).join(" + ")}`, 350, 262, 15, "start"), "</svg>");
  fs.writeFileSync(path.join(__dirname, "../explorations/kmaps/kmap.svg"), out.join("\n") + "\n");
  MathJax.done();
}).catch((e) => { console.error(e); process.exit(1); });
