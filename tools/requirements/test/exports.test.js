// Markdown, LaTeX and JSON exports.
import { newDocument, newCustomer, newER, UNGROUPED } from "../src/model.js";
import { toMarkdown, toLatex, toJson, fromJson, texEscape } from "../src/exports.js";
import * as ex from "../src/exports.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

function sample() {
  const d = newDocument("Pump & Motor 50%");
  d.customers.push(newCustomer("C1", "It must be small | light."), newCustomer("C2", "Quiet."));
  d.requirements.push(
    newER("R1", { customerId: "C1", statement: "The system shall weigh under 2 kg", opener: "shall", verification: "Weigh it" }),
    newER("R2", { customerId: "C1", statement: "The system must be fast", opener: "must", verification: "bench_1" }),
    newER("R3", { customerId: null, statement: "The system shall run for 8 hours", opener: "shall" }));
  return d;
}

Deno.test("markdown groups by customer, ungrouped last, escapes cells", () => {
  const md = toMarkdown(sample());
  const lines = md.split("\n");
  eq(lines[0], "# Pump & Motor 50%");
  assert(md.indexOf("## C1: It must be small | light.") < md.indexOf("## C2: Quiet.") && md.indexOf("## C2: Quiet.") < md.indexOf(`## ${UNGROUPED}`), "order");
  assert(md.includes("| R1 | The system shall weigh under 2 kg | Weigh it | no problem found |"), "row 1");
  assert(md.includes("| R2 | The system must be fast | bench_1 | Fix: Unambiguous"), "row 2 flagged: " + md);
  assert(md.includes("No engineering requirements yet."), "empty customer");
  assert(md.includes("| ID | Requirement | Verification | Check | Customer requirements | Approval |"), "head");
  const t = newDocument("t"); t.requirements.push(newER("R1", { statement: "The system shall a|b" }));
  assert(toMarkdown(t).includes("a\\|b"), "pipe escaped");
});

Deno.test("BUG18c: all linked CRs and approval in md and tex", () => {
  const d = sample();
  d.requirements[0] = newER("R1", { customerIds: ["C1", "C2"], statement: "The system shall weigh under 2 kg", approval: { by: "Ana", date: "2026-12-01" } });
  const md = toMarkdown(d), tex = toLatex(d);
  assert(md.includes("| C1, C2 | Approved by Ana on 2026-12-01. |"), md);
  assert(md.includes("| C1 | Not approved. |"), "R2 not approved");
  assert(tex.includes("& C1, C2 & Approved by Ana on 2026-12-01. \\\\"), "tex approved");
  assert(tex.includes("& Not approved. \\\\"), "tex not approved");
});

Deno.test("no ungrouped heading when nothing is ungrouped", () => {
  const d = sample(); d.requirements.pop();
  assert(!toMarkdown(d).includes(UNGROUPED) && !toLatex(d).includes(UNGROUPED));
});

Deno.test("latex: longtable, spanning customer rows, escapes", () => {
  eq(texEscape("a_b & 5% $x$ #1 {y} ~^\\"), "a\\_b \\& 5\\% \\$x\\$ \\#1 \\{y\\} \\textasciitilde{}\\textasciicircum{}\\textbackslash{}");
  const tex = toLatex(sample());
  assert(tex.includes("\\begin{longtable}") && tex.includes("\\end{longtable}"), "longtable");
  assert(tex.includes("\\caption{Pump \\& Motor 50\\%}\\label{tab:requirements}\\\\"), "caption");
  assert(tex.includes("\\renewcommand{\\thetable}{\\Roman{table}}"), "TABLE I");
  assert(tex.includes("\\multicolumn{6}{@{}l}{\\textbf{C1: It must be small | light.}} \\\\"), "span row");
  assert(tex.includes(`\\multicolumn{6}{@{}l}{\\textbf{${UNGROUPED}}} \\\\`), "ungrouped row");
  assert(tex.includes("R1 & The system shall weigh under 2 kg & Weigh it & no problem found & C1 & Not approved. \\\\"), "row1");
  assert(tex.includes("bench\\_1") && tex.includes("\\textbf{Fix: "), "row2 escaped, flagged");
  assert((tex.match(/\\endhead/g) || []).length === 1, "one endhead");
  assert(tex.indexOf("C1:") < tex.indexOf("C2:") && tex.indexOf("C2:") < tex.indexOf(UNGROUPED), "order");
});

Deno.test("json v2 round trip; v1 migrates; CSV is gone", () => {
  const d = sample();
  eq(fromJson(toJson(d)), d);
  eq(JSON.parse(toJson(d)).version, 2);
  const v1 = { version: 1, title: "x", requirements: [] };
  eq(fromJson(JSON.stringify(v1)).version, 2);
  let bad = false;
  try { fromJson(JSON.stringify({ version: 99, requirements: [] })); } catch { bad = true; }
  assert(bad, "rejects other version");
  assert(!("toCsv" in ex), "no CSV");
});
