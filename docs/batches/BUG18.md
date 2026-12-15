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
