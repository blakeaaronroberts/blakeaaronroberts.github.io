// Tests for scripts/privacy-scan.js phone exemption.  quarto run scripts/test/privacy-scan.test.js
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };
const run = async (cmd, args, cwd) => { const o = await new Deno.Command(cmd, { args, cwd, stdout: "piped", stderr: "piped" }).output(); return { code: o.code, err: new TextDecoder().decode(o.stderr) }; };
const FIX = "tools/schematic-editor/test/fixtures/mathjax.json";
// Number-shaped text built at run time, so no phone-like literal sits in this file.
const num = ["555", "010", "1234"].join("-").replace("010", "210");
async function scan(files) {
  const d = await Deno.makeTempDir();
  await Deno.mkdir(`${d}/scripts`);
  for (const f of ["privacy-scan.js", "privacy-allow.json"]) await Deno.copyFile(new URL(`../${f}`, import.meta.url), `${d}/scripts/${f}`);
  for (const [p, t] of Object.entries(files)) { await Deno.mkdir(`${d}/${p.slice(0, p.lastIndexOf("/"))}`, { recursive: true }); await Deno.writeTextFile(`${d}/${p}`, t); }
  await run("git", ["init", "-q"], d); await run("git", ["add", "-A"], d);
  const r = await run(Deno.execPath(), ["run", "-A", `${d}/scripts/privacy-scan.js`], d);
  await Deno.remove(d, { recursive: true });
  return r;
}
const body = JSON.stringify({ svg: `viewBox="0 -${num.replace(/-/g, " ")}"`, n: num });
ok((await scan({ [FIX]: body })).code === 0, "exempt fixture passes");
ok((await scan({ "a/other.json": body })).code === 1, "same text in other file fails");
ok((await scan({ "tools/schematic-editor/test/fixtures/other.json": body })).code === 1, "other fixture fails");
const both = await scan({ [FIX]: body, "x.md": num });
ok(both.code === 1 && both.err.includes("x.md: phone number") && !both.err.includes("mathjax"), "real number elsewhere fails, fixture not named");
const em = await scan({ [FIX]: ["a", "b-example.com"].join("@") });
ok(em.code === 1 && em.err.includes("email"), "fixture still checked for emails");
if (fails) Deno.exit(1);
