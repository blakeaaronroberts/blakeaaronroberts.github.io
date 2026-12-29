// Tests for scripts/steward-rules-check.js, scripts/steward-rules.md and the pre-commit hook.
//   quarto run scripts/test/steward-rules.test.js
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };
const run = async (cmd, args, cwd) => { const o = await new Deno.Command(cmd, { args, cwd, stdout: "piped", stderr: "piped" }).output(); return { code: o.code, err: new TextDecoder().decode(o.stderr), out: new TextDecoder().decode(o.stdout) }; };
const SRC = new URL("../", import.meta.url);
const CHECK = decodeURIComponent(new URL("steward-rules-check.js", SRC).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const REPO = decodeURIComponent(new URL("../../", import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1");

// The real list against the real sources.
const real = await run(Deno.execPath(), ["run", "-A", CHECK], REPO);
ok(real.code === 0, "every listed rule is in its source file" + (real.code ? "\n" + real.err : ""));

// A small repository with its own list, using the real hook.
const LIST = `# Rules

## Rules

### S1 | 2026-12-23 | card.md
> Never schedule a wakeup without Blake's approval.

### S2 | undated | card.md
> Clear finished agents.

## Approved changes
`;
const CARD = "# Card\n\n**No wakeups.** Never schedule a wakeup\n  without Blake's approval. More text.\n\nClear finished agents.\n";
const YES = (id, action, words = '"yes"') => `- 2026-12-30 | ${id} | ${action} | Blake: ${words}\n`;
async function repo({ list = LIST } = {}) {
  const d = await Deno.makeTempDir();
  await Deno.mkdir(`${d}/scripts/githooks`, { recursive: true });
  for (const f of ["privacy-scan.js", "privacy-allow.json", "steward-rules-check.js", "githooks/pre-commit"]) await Deno.copyFile(new URL(f, SRC), `${d}/scripts/${f}`);
  if (Deno.build.os !== "windows") await Deno.chmod(`${d}/scripts/githooks/pre-commit`, 0o755);
  const write = (p, t) => Deno.writeTextFile(`${d}/${p}`, t);
  const gitIn = (cwd, hooks) => (...a) => run("git", ["-c", "user.name=t", "-c", "user.email=t", "-c", "commit.gpgsign=false", "-c", "core.autocrlf=false", "-c", `core.hooksPath=${hooks}`, ...a], cwd);
  const git = gitIn(d, "scripts/githooks");
  await run("git", ["init", "-q"], d);
  if (list !== null) await write("scripts/steward-rules.md", list);
  await write("card.md", CARD); await write("other.md", "x\n");
  await git("add", "-A"); await git("commit", "-q", "--no-verify", "-m", "base");
  // Write files, stage them, commit through the hook, then go back to the base commit.
  const attempt = async (files, { keep = false } = {}) => {
    for (const [p, t] of Object.entries(files)) if (t === null) await Deno.remove(`${d}/${p}`); else await write(p, t);
    await git("add", "-A");
    const head = (await git("rev-parse", "HEAD")).out;
    const r = await git("commit", "-q", "-m", "x");
    const made = (await git("rev-parse", "HEAD")).out !== head;
    if (!keep) await git("reset", "-q", "--hard", head.trim());
    return { ...r, passed: r.code === 0 && made };
  };
  return { d, write, git, gitIn, attempt, done: () => Deno.remove(d, { recursive: true }) };
}
const L = "scripts/steward-rules.md";
const r = await repo();
const reworded = CARD.replace("without Blake's approval", "without a good reason");
const newText = LIST.replace("without Blake's approval", "without a good reason");

// Normal commits.
ok((await r.attempt({ "other.md": "y\n" })).passed, "unrelated commit passes");
ok((await r.attempt({ "card.md": CARD + "\nNew paragraph.\n" })).passed, "source edit that keeps the rules passes");
ok((await r.attempt({ "card.md": CARD.replace("a wakeup\n  without", "a\nwakeup without") })).passed, "re-wrapped rule passes");
ok((await r.attempt({ "card.md": CARD.replaceAll("\n", "\r\n") })).passed, "line-ending change passes");
ok((await r.attempt({ [L]: LIST.replace("## Approved", "### S3 | undated | other.md\n> x\n\n## Approved") })).passed, "adding a rule needs no approval");

// Unapproved changes.
let a = await r.attempt({ "card.md": reworded });
ok(!a.passed && /S1/.test(a.err) && /card\.md/.test(a.err) && !/S2/.test(a.err), "rewording in the source is blocked and named");
ok(!(await r.attempt({ "card.md": CARD.replace("Clear finished agents.\n", "") })).passed, "removing from the source is blocked");
ok(!(await r.attempt({ "card.md": CARD.replace("Clear finished agents.", "<!-- Clear finished agents. -->") })).passed, "commenting a rule out is blocked");
ok(!(await r.attempt({ "card.md": null })).passed, "deleting the source is blocked");
ok(!(await r.attempt({ "card.md": null, "moved.md": CARD })).passed, "renaming the source is blocked");
ok(!(await r.attempt({ [L]: LIST.replace(/### S2[^]*?agents\.\n/, "") })).passed, "removing from the list is blocked");
ok(!(await r.attempt({ [L]: newText })).passed, "rewording in the list only is blocked");
ok(!(await r.attempt({ [L]: newText, "card.md": reworded })).passed, "rewording list and source together is blocked");
ok(!(await r.attempt({ [L]: LIST.replace("undated | card.md", "undated | other.md"), "other.md": "Clear finished agents.\n" })).passed, "moving a rule to another file is blocked");
ok(!(await r.attempt({ [L]: null })).passed, "deleting the list is blocked");
ok(!(await r.attempt({ [L]: LIST.replace("### S2 |", "### S2 -") })).passed, "breaking a rule heading is blocked");
ok(!(await r.attempt({ [L]: LIST.replace("## Approved", "### S2 | undated | card.md\n> Clear\n\n## Approved") })).passed, "a repeated rule ID is blocked");

// Approved changes.
ok((await r.attempt({ [L]: newText + YES("S1", "reworded"), "card.md": reworded })).passed, "approved rewording passes");
ok((await r.attempt({ [L]: LIST.replace(/### S2[^]*?agents\.\n/, "") + YES("S2", "removed"), "card.md": CARD.replace("Clear finished agents.\n", "") })).passed, "approved removal passes");
ok(!(await r.attempt({ [L]: newText + YES("S2", "reworded"), "card.md": reworded })).passed, "approval for another rule does not count");
ok(!(await r.attempt({ [L]: LIST.replace(/### S1[^]*?approval\.\n/, "") + YES("S1", "reworded"), "card.md": reworded })).passed, "a rewording approval does not cover removal");
ok(!(await r.attempt({ [L]: newText + YES("S1", "reworded", ""), "card.md": reworded })).passed, "approval without Blake's words does not count");
ok(!(await r.attempt({ [L]: LIST + YES("S1", "reworded"), "card.md": reworded })).passed, "approved rewording must also update the list");
ok(!(await r.attempt({ [L]: newText + YES("S1", "reworded") })).passed, "approved rewording must also update the source");

// An approval is used once and stays on record.
ok((await r.attempt({ [L]: newText + YES("S1", "reworded"), "card.md": reworded }, { keep: true })).passed, "setup: approved change committed");
ok(!(await r.attempt({ [L]: LIST + YES("S1", "reworded"), "card.md": CARD })).passed, "an old approval cannot be used again");
ok(!(await r.attempt({ [L]: newText })).passed, "removing an approval line is blocked");
ok((await r.attempt({ [L]: LIST + YES("S1", "reworded").repeat(2), "card.md": CARD })).passed, "a second approval in the same words counts");

// What is staged counts, not the working tree.
await r.write("card.md", "gone\n"); await r.write("other.md", "z\n"); await r.git("add", "other.md");
ok((await r.git("commit", "-q", "-m", "x")).code === 0, "unstaged removal does not block another commit");
ok((await r.git("commit", "-q", "-a", "-m", "x")).code !== 0, "commit -a is checked");
ok((await r.git("commit", "-q", "-m", "x", "card.md")).code !== 0, "commit <path> is checked");
await r.git("reset", "-q", "--hard");

// A rule already missing from HEAD must not block later commits, but the full check reports it.
await r.write("card.md", CARD.replace("Clear finished agents.\n", "")); await r.git("commit", "-q", "-a", "--no-verify", "-m", "bypass");
ok((await r.attempt({ "card.md": CARD.replace("Clear finished agents.\n", "") + "more\n" })).passed, "a rule lost earlier does not block later commits");
const audit = await run(Deno.execPath(), ["run", "-A", `${r.d}/scripts/steward-rules-check.js`], r.d);
ok(audit.code === 1 && /S2/.test(audit.err), "the full check finds a rule lost with --no-verify");
const since = (rev) => run(Deno.execPath(), ["run", "-A", `${r.d}/scripts/steward-rules-check.js`, "--since", rev], r.d);
ok((await since("HEAD")).code === 0 && (await since("HEAD~1")).code === 1, "--since finds what a bypassed commit removed");
await r.git("branch", "ahead"); await r.git("checkout", "-q", "ahead");
await r.write(L, LIST.replace("## Approved", "### S3 | undated | other.md\n> z\n\n## Approved")); await r.git("commit", "-q", "-a", "--no-verify", "-m", "S3"); await r.git("checkout", "-q", "-");
ok((await since("ahead")).code === 0, "--since ignores rules the other branch gained later");
ok((await since("no-such-rev")).code === 2, "--since rejects an unknown revision");
await r.done();

// Linked worktree of an older branch that has neither the list nor the check, hook taken from the main clone.
const o = await repo({ list: null });
const wt = `${o.d}-wt`;
await o.git("rm", "-q", "--cached", "scripts/steward-rules-check.js"); await o.git("commit", "-q", "--no-verify", "-m", "old");
await o.git("worktree", "add", "-q", wt);
await o.write(L, LIST);
const w = o.gitIn(wt, `${o.d}/scripts/githooks`);
await Deno.writeTextFile(`${wt}/other.md`, "y\n"); await w("add", "-A");
let c = await w("commit", "-q", "-m", "ok");
ok(c.code === 0, "older branch: normal commit passes " + c.err);
await Deno.writeTextFile(`${wt}/card.md`, reworded); await w("add", "-A");
c = await w("commit", "-q", "-m", "bad");
ok(c.code !== 0 && /S1/.test(c.err), "older branch: rewording is blocked by the main clone's list");
await w("reset", "-q", "--hard");
await Deno.remove(`${o.d}/${L}`); await Deno.writeTextFile(`${wt}/card.md`, reworded); await w("add", "-A");
ok((await w("commit", "-q", "-m", "ok")).code === 0, "no list anywhere: commit passes");
await Deno.remove(`${o.d}/scripts/steward-rules-check.js`); await Deno.writeTextFile(`${wt}/other.md`, "q\n"); await w("add", "-A");
ok((await w("commit", "-q", "-m", "ok")).code === 0, "check script missing: commit passes");
await Deno.remove(wt, { recursive: true }); await o.done();

if (fails) { console.error(`${fails} failed`); Deno.exit(1); }
console.log("steward-rules: all passed");
