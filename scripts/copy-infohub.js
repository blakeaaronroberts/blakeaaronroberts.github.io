// Post-render step (_quarto.yml): serve infohub/ byte-for-byte. Quarto rewrites url() in the demo's CSS
// (it produced "..\..infohub/assets/..." and broke the KaTeX fonts), and the DEMO2 handoff says to serve the
// package unchanged. This copies every file over _site/infohub and fails if any byte differs.
// By hand, after a render: quarto run scripts/copy-infohub.js
const out = (Deno.env.get("QUARTO_PROJECT_OUTPUT_DIR") ?? "_site").split(String.fromCharCode(92)).join("/").replace(/\/$/, "");
const src = new URL("../infohub/", import.meta.url);
const srcPath = decodeURIComponent(src.pathname).replace(/^\/([A-Za-z]:)/, "$1").replace(/\/$/, "");

async function* walk(dir, rel = "") {
  for await (const e of Deno.readDir(dir)) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory) yield* walk(`${dir}/${e.name}`, r);
    else yield r;
  }
}

let n = 0;
for await (const rel of walk(srcPath)) {
  const to = `${out}/infohub/${rel}`;
  await Deno.mkdir(to.slice(0, to.lastIndexOf("/")), { recursive: true });
  await Deno.copyFile(`${srcPath}/${rel}`, to);
  const a = await Deno.readFile(`${srcPath}/${rel}`);
  const b = await Deno.readFile(to);
  if (a.length !== b.length || a.some((v, i) => v !== b[i])) throw new Error(`infohub: ${rel} differs after copy`);
  n++;
}
console.log(`infohub: ${n} files copied unchanged`);
