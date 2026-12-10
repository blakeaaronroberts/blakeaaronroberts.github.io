# IF3

Status: dispatched 2026-12-10 (builder-editor, sonnet, low), branch `if3`.

Intent: interface properties entered in the Interface Definition tool (IF2) persist: add a `props` field to the Block Diagram edge (format bump, saved projects keep opening). Blake (2026-12-10): yes, persist.

Result 2026-12-10: edge gains `props` (block-diagram/0.2; 0.1 files migrate on load); Interface Definition reads/writes it; property edits are now one Undo step each. New strings: none. Tests: block-diagram 38, interface-definition 26, fsm-editor 37, shared 308 pass. Not run: schematic-editor (its import only checks the `block-diagram/` prefix). Steward: any doc stating edge fields or format 0.1 outside my cards.
