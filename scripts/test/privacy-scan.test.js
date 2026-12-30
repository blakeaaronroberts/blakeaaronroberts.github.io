// Tests for scripts/privacy-scan.js and the pre-commit hook.  quarto run scripts/test/privacy-scan.test.js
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
// F26m: 15 vendored MathJax SVG font files and their rendered copies, by exact path, phone rule only.
const MJ = "assets/vendor/mathjax@4.1.3/mathjax-stix2-font/", SVG15 = [..."calligraphic cyrillic enclosed greek latin-b latin-bi latin-i math script shapes stretchy symbols-other symbols upright".split(" ").map((n) => `${MJ}svg/dynamic/${n}.js`), `${MJ}tex-mml-svg-mathjax-stix2.js`];
ok(SVG15.length === 15 && (await scan(Object.fromEntries(SVG15.flatMap((f) => [[f, num], [`_site/${f}`, num]])))).code === 0, "the 15 MathJax SVG font files and their rendered copies pass");
const near = [`${MJ}svg/dynamic/arrows.js`, `${MJ}chtml/dynamic/greek.js`, `${MJ}tex-mml-chtml-mathjax-stix2.js`, SVG15[3].replace("4.1.3", "4.1.4"), `x/${SVG15[3]}`, `_site/${MJ}svg/dynamic/arrows.js`, "assets/vendor/other.js"];
const nr = await scan(Object.fromEntries([...near, SVG15[3]].map((f) => [f, num])));
const named = nr.err.split(/\r?\n/).filter((l) => l.endsWith(": phone number")).map((l) => l.slice(0, -14)).sort();
ok(nr.code === 1 && named.join() === [...near].sort().join(), "every file beside them still fails the phone rule");
const gp = await scan({ [SVG15[3]]: ["GP", "A 3", ".9"].join("") });
ok(gp.code === 1 && gp.err.includes("GPA"), "an exempt font file is still checked for GPAs");
// --staged and the pre-commit hook (CHK1): judge what is in the index, not the working tree.
const SRC = new URL("../", import.meta.url);
async function repo() {
  const d = await Deno.makeTempDir();
  await Deno.mkdir(`${d}/scripts/githooks`, { recursive: true });
  for (const f of ["privacy-scan.js", "privacy-allow.json", "githooks/pre-commit"]) await Deno.copyFile(new URL(f, SRC), `${d}/scripts/${f}`);
  if (Deno.build.os !== "windows") await Deno.chmod(`${d}/scripts/githooks/pre-commit`, 0o755);
  await run("git", ["init", "-q"], d);
  const write = (p, t) => Deno.writeTextFile(`${d}/${p}`, t);
  const git = (...a) => run("git", ["-c", "user.name=t", "-c", "user.email=t", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=scripts/githooks", ...a], d);
  const staged = () => run(Deno.execPath(), ["run", "-A", `${d}/scripts/privacy-scan.js`, "--staged"], d);
  return { d, write, git, staged, done: () => Deno.remove(d, { recursive: true }) };
}
const r = await repo();
await r.write("old.md", num); await r.git("add", "-A"); await r.git("commit", "-q", "--no-verify", "-m", "base");
await r.write("clean.md", "hello"); await r.git("add", "clean.md");
ok((await r.staged()).code === 0, "staged: finding outside the commit does not block");
ok((await r.git("commit", "-q", "-m", "clean")).code === 0 && (await r.git("rev-parse", "HEAD~1")).code === 0, "hook lets a clean commit through");
await r.write("bad file.md", num); await r.git("add", "bad file.md"); await r.write("bad file.md", "fixed, not staged");
const st = await r.staged();
ok(st.code === 1 && st.err.includes("bad file.md: phone number") && !st.err.includes(num), "staged: index content is scanned, match not printed");
const blocked = await r.git("commit", "-q", "-m", "bad");
ok(blocked.code !== 0 && blocked.err.includes("bad file.md: phone number") && (await r.git("rev-parse", "HEAD~2")).code !== 0, "hook blocks a bad commit");
await r.git("add", "bad file.md"); await r.write("bad file.md", num);
ok((await r.staged()).code === 0, "staged: unstaged finding does not block");
await r.git("reset", "-q", "--hard");
await r.write("clean.md", num);
ok((await r.git("commit", "-q", "-a", "-m", "bad")).code !== 0, "hook blocks commit -a");
ok((await r.git("commit", "-q", "-m", "bad", "clean.md")).code !== 0, "hook blocks commit <path>");
await r.git("reset", "-q", "--hard");
await r.write("x_CV_1.pdf", "x"); await r.git("add", "-f", "x_CV_1.pdf");
const cv = await r.staged(); ok(cv.code === 1 && cv.err.includes("CV file"), "staged: CV file fails");
await r.git("reset", "-q", "--hard"); await r.git("rm", "-q", "old.md");
ok((await r.staged()).code === 0, "staged: deleting a file with a finding passes");
const w = `${r.d}/wt`, hooks = `core.hooksPath=${r.d}/scripts/githooks`;
await r.git("worktree", "add", "-q", w);
const inWt = (...x) => run("git", ["-c", "user.name=t", "-c", "user.email=t", "-c", hooks, ...x], w);
await Deno.writeTextFile(`${w}/wt.md`, num); await inWt("add", "wt.md");
const wb = await inWt("commit", "-q", "-m", "bad");
ok(wb.code !== 0 && wb.err.includes("wt.md: phone number"), "absolute hooks path blocks in a linked worktree");
await Deno.writeTextFile(`${w}/wt.md`, "ok"); await inWt("add", "wt.md");
ok((await inWt("commit", "-q", "-m", "good")).code === 0, "absolute hooks path passes a clean worktree commit");
await Deno.remove(`${r.d}/.git`, { recursive: true });
ok((await r.staged()).code !== 0, "staged: git failure blocks");
await r.done();
if (fails) Deno.exit(1);
