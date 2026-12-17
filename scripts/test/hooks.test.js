// Tests for scripts/hooks.js and scripts/steward-brief.js.  quarto run scripts/test/hooks.test.js
import { preBash, preRead, preAgent, subagentStop } from "../hooks.js";
import { openRows, lastMessages, untriaged, flagLines } from "../steward-brief.js";
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL: " + m); } else console.log("ok: " + m); };

const dirty = { scan: async () => ({ clean: false, out: "phone in a.md" }) }, clean = { scan: async () => ({ clean: true, out: "" }) };
ok((await preBash("git push origin main", dirty)).deny?.includes("phone"), "push main blocked when dirty");
ok((await preBash("git push origin main", clean)).allow, "push main allowed when clean");
ok((await preBash("git push origin hooks1", dirty)).allow, "other branch push not scanned");
ok((await preBash("quarto render", { preview: async () => true })).deny, "render blocked with preview");
ok((await preBash("quarto render", { preview: async () => false })).allow, "render allowed without preview");
ok((await preBash("git push origin main", { scan: async () => { throw 1; } })).allow, "scan error fails open");
ok((await preBash(undefined)).allow, "no command allowed");

ok(preRead({ file_path: "C:\\r\\docs\\efficiency\\log.jsonl" }).deny, "log.jsonl denied");
ok(preRead({ file_path: "/r/docs/STEWARD_HANDOFF.md" }).deny, "handoff whole denied");
ok(preRead({ file_path: "/r/docs/handoff-archive.md" }).deny, "archive whole denied");
ok(preRead({ file_path: "/r/docs/STEWARD_HANDOFF.md", limit: 20 }).allow, "handoff with limit allowed");
ok(preRead({ file_path: "/r/docs/STEWARD_HANDOFF.md", offset: 5 }).allow, "handoff with offset allowed");
ok(preRead({ file_path: "/r/index.qmd" }).allow, "other file allowed");
ok(preRead(null).allow, "bad input fails open");

ok(preAgent({ prompt: "Never spawn subagents. No screenshots." }).allow, "agent ok");
ok(preAgent({ prompt: "No screenshots." }).deny, "agent missing subagents rule denied");
ok(preAgent({ prompt: "Never spawn subagents." }).deny, "agent missing screenshots rule denied");
ok(preAgent(undefined).deny, "empty brief denied");

const root = await Deno.makeTempDir();
await Deno.mkdir(`${root}/docs`);
const line = await subagentStop({ agent_id: "abc123", agent_type: "builder-site" }, { root, exec: false });
ok(/^\d{4}-\d{2}-\d{2} \| builder-site \| n\/a \| n\/a \| n\/a \| /.test(line) && (await Deno.readTextFile(`${root}/docs/dispatch-log.md`)) === line, "dispatch line appended");
ok((await subagentStop({}, { root: `${root}/missing`, exec: false })) === null, "stop error fails open");
await Deno.remove(root, { recursive: true });

const h = "## Messages\n2026-12-01 a | x\n2026-12-02 b | x\n2026-12-03 c | x\n2026-12-04 d | x\n\n## Batches\n| Batch | Intent | Status | Approved |\n|---|---|---|---|\n| A1 | i | Merged 12-01 | y |\n| B2 | i | In review | n |\n| C3 | i | Done; closed | y |\n| D4 | i | Waiting: x | n |\n";
ok(openRows(h).length === 2 && openRows(h)[0].startsWith("B2"), "open rows only");
ok(lastMessages(h).length === 3 && lastMessages(h)[2].includes("12-04"), "last 3 messages");
ok(untriaged("## Bugs\n\n1. \n2. real\n\n## Triage\n- x\n3. no\n## Features\n1. a\n   - sub\n") === 2, "untriaged count");

ok(flagLines("## Messages\n", "## Bugs\n1. a\n").join("|") === "triage needed: yes|checkpoint block: no", "flags yes/no");
ok(flagLines("## Steward state\nx", "## Bugs\n\n## Triage\n1. x\n").join("|") === "triage needed: no|checkpoint block: yes", "flags no/yes");
ok(flagLines("", "").join("|") === "triage needed: no|checkpoint block: no", "flags empty");

if (fails) { console.error(`${fails} failed`); Deno.exit(1); }
console.log("all hooks tests passed");
