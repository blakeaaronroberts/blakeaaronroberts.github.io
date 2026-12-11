// Tests for steward-brief (untriaged, compactRows), archive-triage, overlap-check, bookkeeping-commit.  quarto run scripts/test/eff1.test.js
import { untriaged, compactRows } from "../steward-brief.js";
import { archive } from "../archive-triage.js";
import { overlap } from "../overlap-check.js";
import { modified, MESSAGE } from "../bookkeeping-commit.js";
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };

const u = "## Startup Tasks\n\n1. a\n2. \n\n## Features\n\n1. f1\n2. f2\n3. f3 done\n4. f4\n\n## Triage\n\n- Decision (Blake): Features 1 to 2 built.\n- Startup 2026-12-10 note\n";
ok(untriaged(u) === 2, "untriaged: skips decided, done, empty (got " + untriaged(u) + ")");
ok(untriaged("## Bugs\n\n1. x\n") === 1, "untriaged counts open");

const h = "| Batch | Intent | Status | Approved |\n|---|---|---|---|\n" +
  ["A1 | Open", "B1 | Working", "C1 | Working"].map((r) => { const [i, s] = r.split(" | "); return `| ${i} | x | ${s} | y |`; }).join("\n") +
  "\n\n## Messages\n\n2026-12-11 b | B1 done\n2026-12-10 b | C1 old\n";
const c = compactRows(h);
ok(c[0].startsWith("B1") && c.length === 2 && /2 older open batches: A1, C1/.test(c[1]), "compactRows collapses (" + JSON.stringify(c) + ")");

const t = "## Triage\n\n- a\n- Decision x\n- b\n- c\n\n## Other\n";
const r = archive(t, 1);
ok(r.moved.join() === "- a,- b" && r.main.includes("- c") && r.main.includes("Decision"), "archive moves older, keeps Decision");
ok(archive(r.main, 1).moved.length === 0, "archive idempotent");

ok(overlap(["a", "b"], ["b", "c"]).join() === "b" && overlap(["a"], ["b"]).length === 0, "overlap");
ok(modified(" M docs/dispatch-log.md\n M other\n?? docs/efficiency/log.jsonl\n").length === 2, "bookkeeping filters files");
ok(MESSAGE.includes("Co-Authored-By"), "bookkeeping message has trailer");
Deno.exit(fails ? 1 : 0);
