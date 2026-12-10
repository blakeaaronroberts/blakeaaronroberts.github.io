# DG1

Status: review, branch `dg1`, commit 8781c76. Deno suites pass (doc-generator 32, shared 311, block-diagram, interface-definition, requirements). Privacy scan clean.

Intent: Documentation Generator (UPDATES Feature 4). Build an outline, fill sections with Markdown, compile to LaTeX.

Inputs: `docs/inbox/sys_doc_template.md` (system doc), `design_doc_outlines.md` (JD I outline), `docs/inbox/interfaces.md`, `docs/inbox/engineering_requirements.md`.

Blake decisions (2026-12-10):
- Both templates in v1: system doc, and block design doc (inferred from the system doc: block diagram, description, interface validation table, artifacts, verification).
- Per-class outlines are data Blake supplies later; the engine takes an outline as data, JD I is the first preset.
- The `{brace}` guidance prompts show as a hint beside each field, are omitted from LaTeX, and unfilled sections are flagged.
- Autofill from Block Diagram, Interface and ER tools (system-level diagram, top-level architecture, interface validation tables, ER list).
- Persistence without a server: browser autosave plus the existing project zip (re-import to resume).
- Output: one `.tex` plus a figures zip. IEEE figure and table labels, IEEE references.
- Rough first draft; Blake refines with example documents.
