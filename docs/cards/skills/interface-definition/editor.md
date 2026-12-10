---
id: skills/interface-definition/editor
kind: skill
owner: builder-editor
covers:
  - tools/interface-definition
needs: [skills/checks]
verified: b0f874d
---

# Interface Definition

**What it is.** Block and interface definition: the Block Diagram's document drawn as system, architecture and one-block views, with interface edges named `from_to_type`. A configuration of the shared editor core (`tools/shared/src/editor/`) on the `block-diagram` format.

**Architecture.** `src/views.js` naming and the three views (pure; projections of the one model, nothing stored); `config.js` `createConfig()`; `index.js` tool interface 1 (`meta.id` `interface-definition`, reads and writes `block-diagram`). Imports the Block Diagram only through its `src/index.js`. Page: `index.qmd`; autosave prefix `interface-definition/`, `embed/interface-definition/` in an embed.

**Rules and gotchas.**
- Interface types, codes, common/possible properties and presets are data in `src/types.js` (from `docs/inbox/interfaces.md`); codes smech, dmech, sw, data await Blake's confirmation.
- No format of its own: the saved file opens in the Block Diagram.
- Edge label is `from_to_type`: block names (blanks and `_` become `-`; a blank name uses the block id), then free-text type. Editing Type or renaming a block rewrites names, one Undo step.
- System view: the document block plus blocks tagged `external`, only crossing edges; structure edits are refused there. Block view needs one selected block.
- "Interface names" (full or type only) is a view option, not in the file.
- Not done: send to Block Diagram via `handoff.js`; types are free text until Blake's list.

**Tests.** `quarto run tools/interface-definition/test/run.js`
