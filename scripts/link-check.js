// Link check: runs Lychee over the rendered _site. Render first.
//   quarto run scripts/link-check.js             local and external links
//   quarto run scripts/link-check.js --offline   local links only
// Settings: scripts/lychee.toml. Other flags go to Lychee. Set LYCHEE to the program's path if it is not on PATH.
// Exits with Lychee's code (0 clean, 2 broken links), or 1 if _site or Lychee is missing. Downloads nothing.

export const lycheeArgs = (base, extra) => ["--config", `${base}/scripts/lychee.toml`, "--root-dir", `${base}/_site`, ...extra, `${base}/_site`];

if (import.meta.main) {
  const base = decodeURIComponent(new URL("../", import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1").replace(/\/$/, "");
  const stop = (m) => { console.error(`link check: ${m}`); Deno.exit(1); };
  try { await Deno.stat(`${base}/_site`); } catch { stop("no _site; run quarto render first"); }
  let out;
  try { out = await new Deno.Command(Deno.env.get("LYCHEE") || "lychee", { args: lycheeArgs(base, Deno.args), stdout: "inherit", stderr: "inherit" }).output(); }
  catch (e) { if (!(e instanceof Deno.errors.NotFound)) throw e; stop("Lychee not found; install it from github.com/lycheeverse/lychee/releases or set LYCHEE to its path"); }
  Deno.exit(out.code);
}
