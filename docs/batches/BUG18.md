# BUG18: Interface Definition becomes the real linked form tool (PLAN1 steps 3-6); Requirements updated; no duplicate copies.

Status: queued 2026-12-14, not dispatched. Role: builder-editor.

Note: Overlaps proposals/plan1-design-flow.md; plan them together.

## Request (Blake, 2026-12-14)
- Interface Definition 
  - This looks like it's still just BLock Diagram. LEt's swap this out for the real tool that is linked to the other Systems tools. 
- Requirements
  - STilll looks the same too. Make sure there are not multiple copies of these.

## BUG18a (builder-editor, 2026-12-15): Requirements part, PLAN1 steps 2-3
- Done: `parts.js`, many CR links, approval (warn only), freeform parts editor in `view.js`, checker in two headed sections, old files unchanged in meaning. Strings listed in `tools/requirements/strings.md`, unapproved.
- Duplicates: none found. Workbench imports `requirements/src/index.js` through `figure-editor/src/modules.js`, the same module the page mounts. `tools/logic/requirements` is a model core, not a UI copy. Blake's "still looks the same" was the old form builder; it is replaced.
- Tests: Deno unavailable here; ran requirements, shared design and doc-generator suites under a Node shim, all pass. Run `quarto run tools/requirements/test/run.js` before merge.
- Skipped: Interface Definition (other agent), exports do not yet list all CR links or approval, no render, no screenshot.
## BUG18b: Interface Definition form tool (PLAN1 steps 4-5), builder-editor, 2026-12-15
Done on branch worktree-agent-a973d83865940a9fc.
- Model: `tools/shared/src/design/interface.js` (new): `setInterface`, `setProperty`, `removeProperty`, `boundary`, `fromArrows` (arrow `props` to interfaces via `populate`), `arrowsDiffer`, `interfaceFlags` (trace flags the form shows; verification flags not shown). Not yet exported from `design/index.js` (another agent edits design/): import from `design/interface.js`.
- Tool: `src/state.js` (session, Undo, autosave), `src/view.js` (formSpec page, one card per interface), `src/index.js` (own JSON, `reads`/`writes` empty). Old block-editor `config.js` and its tests removed; `views.js` kept for Doc Generator until step 6.
- Why and how are editable per property; under three properties is flagged on the card and in Results. Interfaces link to ERs by id (datalist when the ER autosave is readable, else free text).
- Severable: embed (`?embed`) reads no other tool and keeps `embed/` storage. Connected, it only reads `requirements/requirements` and `block-diagram/source`.
- Migration: one legacy diagram autosave (own `interface-definition/source`, `block-diagram/source`) moves over silently; two that differ ask which to use; own autosave wins.
- Tests: `quarto run tools/interface-definition/test/run.js` (new model, state, view tests). Run here under Node with a Deno shim (no Deno on this box): interface-definition 36/36, doc-generator 79/79, block-diagram 66/66, shared boundary 9/9.
- Open for Steward: (1) `figure-editor/src/domains.js` `MODULE_STORAGE.interface` still `block-diagram/`: change to `interface-definition/` (workbench tab keeps working, the legacy move reads that key too). (2) `doc-generator/src/sources.js` reads `interface-definition/source` (no longer written) and `autofill.js` fills from arrow props: needs the new `interface-definition/interfaces` key (PLAN1 step 7). (3) `docs/cards/skills/interface-definition` card is stale. (4) Browser scenarios `ifshell`, `coreExportPage(... "interface-definition/" ...)` in `figure-editor/test/browser/scenarios.js` test the old editor: retire or rewrite. (5) Export window omitted; add if wanted. (6) New strings unapproved (strings.md). (7) Block Diagram does not yet store `interfaceId` (step 6), so no arrow link yet.

## Queued 2026-12-16 (Blake approved; not dispatched)
- Interface cards: "Open requirement" link per ER id (use tools/shared/src/design/nav.js).
- Doc Generator: hash handler so Systems tools can open it.
- Retire browser scenario `ifviews` (targets the old canvas editor).
