// NB2: the project name and its generated file stem. Run: quarto run tools/shared/test/run.js
import { projectSlug, resolveName, NAME_MAX, STEM_MAX } from "../src/projectname.js";
import { buildProject } from "../src/project.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const read = (p) => Deno.readTextFile(new URL(`../../../${p}`, import.meta.url));

Deno.test("projectSlug: lowercase_underscore from any name", () => {
  eq(projectSlug("Half Adder"), "half_adder");
  eq(projectSlug("  Half-Adder (2-bit)  "), "half_adder_2_bit");
  eq(projectSlug("Café Müller"), "cafe_muller");
  eq(projectSlug("A__B"), "a_b");
  eq(projectSlug("full_adder"), "full_adder");
});

Deno.test("projectSlug: always a usable stem", () => {
  eq(projectSlug(""), "untitled"); eq(projectSlug("!!!"), "untitled"); eq(projectSlug(null), "untitled"); eq(projectSlug("日本"), "untitled");
  eq(projectSlug("2-bit adder"), "p_2_bit_adder", "starts with a letter");
  const long = projectSlug("word ".repeat(40));
  assert(long.length <= STEM_MAX && !long.endsWith("_"), "capped, no trailing underscore");
  for (const n of ["CON", "a/b", "x.", "..", "C:"]) assert(/^[a-z][a-z0-9_]*$/.test(projectSlug(n)), n);
});

Deno.test("resolveName: trims, collapses, caps, and refuses blank", () => {
  eq(resolveName("  Half   Adder "), { name: "Half Adder", stem: "half_adder" });
  eq(resolveName("a\tb\nc"), { name: "a b c", stem: "a_b_c" });
  eq(resolveName("   "), null); eq(resolveName(""), null);
  assert(resolveName("x".repeat(500)).name.length === NAME_MAX);
});

Deno.test("the project ZIP stores the name as typed", async () => {
  const r = await buildProject({ name: "Half Adder (2-bit)", files: [] });
  eq(r.manifest.name, "Half Adder (2-bit)");
});

Deno.test("the shell makes the title editable and mountShell offers the project name", async () => {
  const s = await read("tools/shared/src/shell.js");
  assert(/export function editableName/.test(s), "editableName");
  assert(/role.*button|"button"/.test(s) && /tabindex|tabIndex/.test(s), "keyboard operable");
  assert(/Escape/.test(s) && /Enter/.test(s) && /F2/.test(s), "Enter, Escape, F2");
  assert(/aria-live/.test(s), "the file stem is announced");
  assert(/project: /.test(s) || /project,/.test(s), "mountShell returns project");
});

Deno.test("the Schematic Editor has no Figure pane; the id follows the name", async () => {
  const a = await read("tools/schematic-editor/src/app.js");
  assert(!/name="fe-id"/.test(a) && !/name="fe-title"/.test(a), "id and title inputs are gone");
  assert(!/<summary class="label-mono">Figure<\/summary>/.test(a), "no Figure pane");
  assert(/editableName\(/.test(a) && /next\.id = stem/.test(a), "the title edit sets the id");
  assert(/projectZip\(\{ name: d\.title/.test(a), "ZIP stores the name");
});

Deno.test("opening a project asks for the name, prefilled; a circuit open does not", async () => {
  const a = await read("tools/schematic-editor/src/app.js");
  assert(/window\.prompt\("Project name", review\.name/.test(a), "prompt prefilled with the saved name");
  assert((a.match(/window\.prompt\("Project name"/g) ?? []).length === 1, "only the project open prompts");
});
