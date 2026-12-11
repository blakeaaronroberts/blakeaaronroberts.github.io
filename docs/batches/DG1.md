# DG1

Status: merged to main 2026-12-10 (dg1, 5159565, DG1.1 red TODO marker). Owed: quarto render, browser check, string approval.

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

## Decision (Blake, 2026-12-11): one outline
The current outline (system-doc preset) is the default for every document, system and block alike. No per-class outlines are owed; Blake no longer supplies them. Later (DG2, not proposed yet): let users edit the outline and add or save their own outlines. Blake has not yet looked at the tool; his review and render check are still owed.
