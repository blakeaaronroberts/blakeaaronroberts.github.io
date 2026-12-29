// Tests for scripts/link-check.js.  quarto run scripts/test/link-check.test.js   (Lychee itself is not needed)
import { lycheeArgs } from "../link-check.js";
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };
const a = lycheeArgs("C:/repo", ["--offline"]);
ok(a[a.indexOf("--config") + 1] === "C:/repo/scripts/lychee.toml", "uses the tracked config");
ok(a[a.indexOf("--root-dir") + 1] === "C:/repo/_site", "root-relative links resolve in _site");
ok(a.includes("--offline") && a.at(-1) === "C:/repo/_site", "extra flags pass through, _site is the input");
ok(!lycheeArgs("C:/repo", []).includes("--offline"), "external links checked by default");

const d = await Deno.makeTempDir();
await Deno.mkdir(`${d}/scripts`);
await Deno.copyFile(new URL("../link-check.js", import.meta.url), `${d}/scripts/link-check.js`);
const run = async (LYCHEE) => { const o = await new Deno.Command(Deno.execPath(), { args: ["run", "-A", `${d}/scripts/link-check.js`], env: { LYCHEE }, stdout: "piped", stderr: "piped" }).output(); return { code: o.code, err: new TextDecoder().decode(o.stderr) }; };
const noSite = await run("no-such-lychee"); ok(noSite.code === 1 && noSite.err.includes("_site"), "no _site: says to render");
await Deno.mkdir(`${d}/_site`);
const noExe = await run("no-such-lychee"); ok(noExe.code === 1 && noExe.err.includes("not found"), "no Lychee: says so");
// git stands in for Lychee: it rejects the unknown option with a non-zero code.
const bad = await run("git"); ok(bad.code !== 0 && bad.code !== 1, "Lychee's exit code is passed on");
await Deno.remove(d, { recursive: true });
if (fails) Deno.exit(1);
