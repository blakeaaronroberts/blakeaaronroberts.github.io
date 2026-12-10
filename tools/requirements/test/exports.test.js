import { newRequirement, newDocument } from "../../logic/requirements/src/model.js";
import { toMarkdown, toLatex, toCsv, toJson, fromJson, texEscape } from "../src/exports.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), `${m ?? ""}\n got ${JSON.stringify(a)}\nwant ${JSON.stringify(b)}`);

function sample() {
  const doc = newDocument("Pump & Motor 50%");
  const a = newRequirement("R1", "system", ["performance"]);
  a.statement = "The pump will move 5 L/min, within 2% | accuracy"; a.statementEdited = true;
  a.source.stakeholder = "Client"; a.verification.method = "Bench test";
  for (const t of Object.values(a.traits)) t.confirmed = true;
  const b = newRequirement("R2", "system", ["performance"]);
  b.statement = 'Fast, "cheap" pump_v1'; b.statementEdited = true;
  const c = newRequirement("R3", "customer");
  c.fields.stakeholder = "Prof"; c.statement = "Make it small"; c.statementEdited = true;
  doc.requirements.push(a, b, c);
  return doc;
}

Deno.test("markdown table and marks", () => {
  const md = toMarkdown(sample());
  const lines = md.split("\n");
  eq(lines[0], "# Pump & Motor 50%");
  eq(lines[2], "| ID | Kind | Requirement | Verification | Traits |");
  eq(lines[4], "| R1 | System Requirements | The pump will move 5 L/min, within 2% \\| accuracy | Bench test | met |");
  assert(lines[5].startsWith("| R2 | System Requirements |") && lines[5].includes("FAIL: Abstract"), "R2 fail mark " + lines[5]);
  assert(lines[6].endsWith("| n/a (refined, not checked) |"), "customer n/a");
  assert(md.includes("\n## R2\n") && md.includes("- Verifiable: FAIL (No verification method.)"), "detail");
  assert(md.includes("- Source: Client") && md.includes("- Traceable: met"), "source");
});

Deno.test("latex escapes and marks", () => {
  eq(texEscape("a_b & 5% $x$ #1 {y} ~^\\"), "a\\_b \\& 5\\% \\$x\\$ \\#1 \\{y\\} \\textasciitilde{}\\textasciicircum{}\\textbackslash{}");
  const tex = toLatex(sample());
  assert(tex.includes("\\begin{longtable}") && tex.includes("\\end{longtable}"), "longtable");
  assert(tex.includes("\\caption{Pump \\& Motor 50\\%}\\label{tab:requirements}\\\\"), "caption");
  assert(tex.includes("\\renewcommand{\\thetable}{\\Roman{table}}") && tex.includes("\\renewcommand{\\tablename}{TABLE}"), "TABLE I");
  assert(tex.includes("R1 & System Requirements & The pump will move 5 L/min, within 2\\% | accuracy & Bench test & met \\\\"), "row1");
  assert(tex.includes("\\textbf{FAIL:} Abstract") && tex.includes("pump\\_v1"), "row2");
  assert((tex.match(/\\endhead/g) || []).length === 1, "one endhead");
});

Deno.test("csv quoting and marks", () => {
  const lines = toCsv(sample()).split("\r\n");
  eq(lines[0], "id,kind,categories,requirement,stakeholder,parent,verification_method,verification_condition,substitute_test,status,traits,notes");
  assert(lines[1].startsWith('R1,System Requirements,Performance,"The pump will move 5 L/min, within 2% | accuracy",Client,,Bench test,,,draft,met,'), lines[1]);
  assert(lines[2].includes('"Fast, ""cheap"" pump_v1"') && lines[2].includes("FAIL: "), lines[2]);
  eq(lines[4], "");
});

Deno.test("json round trip and version", () => {
  const doc = sample();
  eq(fromJson(toJson(doc)), doc);
  let bad = false;
  try { fromJson(JSON.stringify({ version: 99, requirements: [] })); } catch { bad = true; }
  assert(bad, "rejects other version");
  bad = false;
  try { fromJson("{}"); } catch { bad = true; }
  assert(bad, "rejects non-document");
});
