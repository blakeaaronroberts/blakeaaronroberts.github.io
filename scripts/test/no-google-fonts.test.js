// No published tracked html/scss/css/qmd/yml may reference Google Fonts.  quarto run scripts/test/no-google-fonts.test.js
// docs/ and proposals/ are not published and are skipped; so are tools/ (checked by their own batches) and this test.
const run = async (args) => new TextDecoder().decode((await new Deno.Command("git", { args, stdout: "piped" }).output()).stdout);
const files = (await run(["ls-files", "-z"])).split("\0").filter((f) =>
  /\.(html|scss|css|qmd|yml|js|json)$/.test(f) && !/^(docs|proposals|tools)\//.test(f) && !f.endsWith("no-google-fonts.test.js") && !f.endsWith("sri.test.js"));
let bad = 0;
for (const f of files) {
  let t; try { t = Deno.readTextFileSync(f); } catch { continue; }
  if (/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(t)) { bad++; console.error("FAIL: Google Fonts reference in " + f); }
}
console.log(`no-google-fonts: ${files.length} files scanned, ${bad} bad`);
if (bad) Deno.exit(1);
