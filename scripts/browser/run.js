// Browser tests for rails, flyouts, toolbars and navigation (STAB1). See README.md.
//   node scripts/browser/run.js [check numbers] [--site _site] [--capture] [--against approved|unapproved]
// Exits non-zero if any check fails.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chrome, serve } from "./lib.js";
import { checks } from "./checks.js";

const here = path.dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const capture = args.includes("--capture"), against = capture ? "unapproved" : opt("--against", "approved");
if (!["approved", "unapproved"].includes(against)) throw new Error("--against takes approved or unapproved");
const asked = args.filter((a) => /^\d+$/.test(a)), wanted = asked.length ? asked : Object.keys(checks);

const server = await serve(opt("--site", path.join(here, "../../_site"))), browser = await chrome();
const failing = [], skipped = [], passing = [];
for (const n of wanted) {
  if (!checks[n]) { console.log(`no check ${n}`); failing.push(n); continue; }
  const [title, run] = checks[n]; let good = 0, bad = 0;
  console.log(`== ${n} ${title}`);
  const t = { browser, base: server.base, capture, pictures: path.join(here, "baselines", against), results: path.join(here, "results"),
    ok(pass, message) { pass ? good++ : bad++; console.log(`${pass ? "PASS" : "FAIL"}  ${message}`); }, skip(message) { console.log(`SKIP  ${message}`); } };
  try { await run(t); } catch (e) { t.ok(false, `crashed: ${e.message.split("\n")[0]}`); }
  (bad ? failing : good ? passing : skipped).push(n);
}
await browser.close(); server.close();
console.log(`\nChecks: ${passing.length} passed, ${failing.length} failed, ${skipped.length} skipped`);
if (failing.length) console.log(`Failing: ${failing.join(", ")}`);
if (skipped.length) console.log(`Skipped: ${skipped.join(", ")}`);
process.exit(failing.length ? 1 : 0);
