// Post-render step: replace __SITE_VERSION__ in _site/**/*.html with "<short hash> · MM-DD" from git (CI),
// or "dev" when git is unavailable. Run: quarto run scripts/version-stamp.js
import { formatStamp, stampHtml, PLACEHOLDER } from "./version-stamp-lib.js";
async function git(...args) {
  try {
    const o = await new Deno.Command("git", { args, stdout: "piped", stderr: "null" }).output();
    return o.success ? new TextDecoder().decode(o.stdout).trim() : "";
  } catch { return ""; }
}
const stamp = formatStamp(await git("rev-parse", "--short=7", "HEAD"), await git("log", "-1", "--format=%cd", "--date=format:%m-%d"));
const root = decodeURIComponent(new URL("../_site/", import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1");
let n = 0;
async function walk(dir) {
  for await (const e of Deno.readDir(dir)) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory) await walk(p);
    else if (e.name.endsWith(".html")) {
      const t = await Deno.readTextFile(p);
      if (t.includes(PLACEHOLDER)) { await Deno.writeTextFile(p, stampHtml(t, stamp)); n++; }
    }
  }
}
await walk(root);
console.log(`version stamp "${stamp}" in ${n} pages`);
