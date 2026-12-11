# DG2 plan: edit outlines, add and reuse your own

Status: plan only, no code. Author: builder-editor. Branch `dg2`. Batch: [docs/batches/DG2.md](../docs/batches/DG2.md).

## Starting point (read from `tools/doc-generator`)
- Engine already takes an outline as data (`doc-outline/1`, `outline.js`). `outlineProblems` validates; `expand` flattens (repeats, depth).
- A document already carries `outline: null | custom outline` (`model.js` `newDoc`, `parseDoc`, `outlineOf`). So a custom outline travels inside the document, in the autosave and in the project ZIP today. DG2 needs no new carrier for "this document's outline".
- Section ids key the document: `sections[id]`, repeat ids `<id>@<key>`, nested path `parent/child`. Editing an outline must not orphan text.
- Presets: system-doc (default per Blake), block-doc, jd1. UI picks via `PRESETS`; `s.use(outline)` starts a new doc.
- Autofill is a section field `autofill: <adapter>` from a fixed list `ADAPTERS`.

## 1. Model
Data shapes stay `doc-outline/1`; additions are optional fields, so old files load unchanged.

- Outline gains `version` (integer, default 1, bumped on each save of a user outline) and `origin` (`{ preset: id, presetVersion }` when derived from a preset, else absent). Format string stays `doc-outline/1` (additive); a breaking change would become `doc-outline/2` with a migrator in `outline.js`.
- Library entry (user outlines kept in the browser): `{ id, name, version, outline, updated }`. Ids: `u-<slug>` so they never collide with preset ids; collisions on import get `-2`.
- Document keeps embedding its outline (`doc.outline`), a copy at the time it was picked. Editing the library later does not change old documents (no hidden drift). A "Update from library" action is a deliberate step (DG2.5).
- Section ids are stable: generated on add (`s<seq>` counter stored in outline as `nextId`), never reused, never derived from the title. Rename changes `title` only, so body text stays attached.
- Delete a section: its body is dropped from `doc.sections` but kept in a one-step Undo and a "Removed text" note (see risks).
- Pure functions in a new `outline-edit.js`: `addSection(o, parentId, index)`, `renameSection`, `moveSection(o, id, newParentId, index)` (reorder and nest/un-nest), `removeSection`, `setHint`, `setKind`, `setAutofill`, `setRepeat`, `setFront`, `reset(o)`. Each returns a new outline, validated by `outlineProblems`; invalid result is refused with the message.
- Doc migration `reconcile(doc, oldOutline, newOutline)`: moves `sections[id]` when a node's path changes (nest/move), drops text of removed nodes into `doc.orphans` (kept, shown, restorable, not compiled).

## 2. UI
Outline panel gets an "Edit outline" mode (toggle). The normal writing view is unchanged.
- Add: "Add section" under a node (sibling) and "Add subsection" (child). New node title "New section", focus on title.
- Rename: title field inline. Hint: textarea per node, shown as the hint beside the field; empty hint allowed.
- Reorder: Up/Down buttons (keyboard first) plus drag handle. Nest: Indent/Outdent buttons (Tab/Shift+Tab). Remove: button with confirm if the section has text ("Its text is kept under Removed text").
- Per-node options in a small disclosure: kind (text, references, toc), heading only, autofill adapter (list from `ADAPTERS`, with "needs Block Diagram" note from `NEEDS`), repeat (name + id), starter text. Advanced stays collapsed.
- Front matter fields: add, rename, remove, reorder (same controls).
- Reset to default: restores the system-doc preset outline for this document after confirm; text for sections whose id still exists is kept, the rest goes to Removed text. Per-node "Reset this section" restores title/hint from the preset when `origin` matches.
- Outline name field; "Save to my outlines" button; "My outlines" picker beside the preset picker. Strings in `strings.js`. Undo/Redo covers outline edits (they are doc edits, one step each; typing in a title is one step per field like body typing).
- Accessibility: all controls buttons with labels, focus kept after move, arrow-key reorder, no drag-only paths.

## 3. Save, load, share
- Autosave: document (with its outline) as today. Library: new storage key `doc-generator/outlines` (versioned envelope `{ version, outlines: [] }`), written through the shared store; no sweeping of other keys.
- Project ZIP: already holds `doc-generator.json` with the embedded outline. Add `outline.json` (role `source`) holding the same outline for easy reuse; on import the embedded one wins, `outline.json` is informational. Library entries are not in the project ZIP by default (they belong to the browser), except the one the document uses.
- Export one outline: "Download outline" gives `<name>.outline.json` (`doc-outline/1`, with `version`, `origin`). Import: pick file; `parseOutline` validates, shows problems in plain words, then offers "Save to my outlines" or "Use for a new document". No code is ever evaluated; JSON only; size cap 1 MB; strings only rendered as text (never innerHTML).
- Share = send that file. No server, no link sharing.
- Also "Export all my outlines" (one JSON array file) for moving browsers.

## 4. Effects on autofill and LaTeX
- Autofill: unchanged adapters. A node keeps `autofill` only if the adapter name is in `ADAPTERS`; unknown names are invalid in `outlineProblems` (new check) and an imported outline with one is refused. Adapters that need a block (`block-diagram`, `block-interfaces`) require the node to sit under a `repeat`; editor warns otherwise. Moving a node out of its repeat clears nothing silently: warning shown, autofill kept but status reads "needs a block".
- Depth: `compile` maps depth to `\section`...`\subparagraph` (5 levels, `SECTION_CMD`). Editor refuses nesting deeper than 5.
- Titles and hints are user text: titles go through `texEscape`/`inline` already in compile; add tests that `& % _ # \ { }` and unicode in titles, hints and front labels never break LaTeX. Hints stay out of LaTeX (Blake 2026-12-10).
- `toc` and `references` kinds: at most one references node (check in `outlineProblems`); toc optional.
- Unfilled-section flags (red TODO) follow the edited outline unchanged. Figure/table label ids derive from section content, not section ids, so reorder does not renumber except by position (IEEE numbering is by order, correct).
- Orphan text never compiles.

## 5. Steps
Each ends at a review stop. Tests run `quarto run tools/doc-generator/test/run.js`. Sizes: S under 150 lines, M under 400, L more.

- **DG2.1 Outline edit functions (M).** `outline-edit.js` pure ops, `nextId`, stricter `outlineProblems` (adapter names, one references node, depth 5, id uniqueness across paths). Tests: each op on the three presets; round trip through `parseOutline`; invalid edits refused with message; property test that any op sequence leaves `outlineProblems` empty or refuses. Scenario: add, nest, move, remove, then expand gives expected order and depths.
- **DG2.2 Document reconcile + orphans (M).** `reconcile`, `doc.orphans`, `parseDoc` accepts and sanitises it, state methods `editOutline(fn)` (one Undo step), `resetOutline()`. Tests: rename keeps text; move/nest keeps text; remove orphans text; Undo restores; reset to preset; repeat instance bodies follow; autosave round trip; old docs without `orphans` load. Scenario: type text in 3 sections, restructure, compile output text equal modulo order.
- **DG2.3 Edit-outline UI (L).** Edit mode, add/rename/reorder/nest/remove, hint field, per-node options disclosure, front-field editing, reset, removed-text panel. Tests: view-level (DOM, no screenshots): buttons produce expected outline; focus kept; keyboard-only path; confirm on remove with text. Scenario: user builds a 4-section outline from scratch and compiles.
- **DG2.4 My outlines library (M).** Storage envelope, save, rename, delete, duplicate, picker, new document from library entry, version bump. Tests: envelope version mismatch ignored safely; id collision; quota failure via `onFail`; two tabs (last write wins, documented). Scenario: save, reload page, create doc from it.
- **DG2.5 Import, export and ZIP (M).** One-outline file export/import, all-outlines file, `outline.json` in project ZIP, "update document from library entry" with diff summary (added/removed/renamed ids). Tests: hostile files (bad JSON, huge, wrong format, script strings, prototype pollution keys `__proto__`), round trip equals, ZIP import restores custom outline, project from DG1 still opens. Scenario: export on one session, import in a fresh one, compile identical tex.
- **DG2.6 Hints, autofill warnings, LaTeX tests (S).** Autofill-needs-block warning, adapter picker notes, LaTeX escaping suite for titles/hints/front, depth limit. Docs stub in README and `docs/cards/skills/doc-generator.md` to Steward/Scribe (not edited here).

Order 1,2,3,4,5,6 (4 can start after 2). Total about 6 steps, roughly 1,500 to 2,000 lines with tests.

## 6. Risks
- Lost text on restructure: mitigated by orphans plus Undo; main risk, test heavily.
- Id drift breaks autofill/repeat keys (`@key` suffix, path ids): ids stable, never title-derived.
- Autosave size: embedded outline per doc is small (under 20 kB); library bounded by quota, `onFail` surfaces it.
- Imported files are untrusted: validate, plain text rendering, size cap.
- UI complexity: advanced options hidden; Blake has not yet reviewed DG1 in the browser, so DG2.3 should wait for his DG1 look.
- Preset updates by Steward later: derived outlines do not follow (by design); `origin.presetVersion` lets a later step offer a merge.
- Drag/drop is hard to test headless: buttons and keys are the tested path, drag is optional.

## 7. Decisions for Blake
1. Where do my outlines live? Recommend browser library plus export/import file (no server), matching DG1. Alternative: file only (simpler, no library).
2. Does a document keep its own outline copy (never changes under it) or follow the library entry? Recommend own copy plus a manual "Update from library".
3. Edit the default outline in place, or only copies? Recommend edits make a copy; the shipped default can always be restored with "Reset to default".
4. Keep block-doc and jd1 presets in the picker, or only the default plus my outlines? Recommend keep as read-only starting points under "More" (cheap, no deletion).
5. Can users set autofill and repeat on sections? Recommend yes but under "Advanced", with warnings; otherwise outlines are text-only.
6. Removing a section with text: Removed text panel (recommended) or confirm-and-delete only.
7. Start DG2.1 now, or wait until you have reviewed DG1 in the browser? Recommend start DG2.1 and 2.2 (pure logic, no UI risk); hold DG2.3 until your DG1 review.
