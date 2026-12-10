# IF2

Status: dispatched 2026-12-10 (builder-editor, sonnet, low), branch `if2`.

Intent: Interface Definition tool gets the real interface types from `docs/inbox/interfaces.md`: typed picker, common and possible properties per type, from_to_type names, presets.

Blake (2026-12-10): rename the duplicate codes to distinct ones (static mech `smech`, dynamic mech `dmech`, software download `sw`, data `data`: Steward proposed, Blake to confirm); offer the three example lists (USB power, AC wall power, UART) as one-click presets, UART corrected to `comm`; flag the correction.

## Built (builder-editor, 2026-12-10)

- `tools/interface-definition/src/types.js`: all 15 types, common and possible properties, three presets (one data file). Tests: `test/types.test.js`.
- Pane for an interface: Type picker, Example list picker, Common properties, Possible properties (collapsed), Other properties (preset keys not in the type's lists).
- Property values live in `config.props` (per edge, this page session only). The block-diagram Edge has no field for them and its format may not change: they are NOT saved in the file. Needs an `props` field on Edge (Steward decision).
- Unapproved codes (Steward-proposed, Blake to confirm): `smech`, `dmech`, `sw`, `data`.
- UART preset is filed under `comm` (the document labels it `dsig`; wired comm, so `comm`).
- Send-to-block-diagram: none existed (the file is already the block-diagram format); nothing to change.

Unapproved UI strings: "Choose a type", "Example list", "Fill from an example", "Common properties", "Possible properties", "Other properties"; type labels `<Name> (<code>)`; preset names USB Power, AC Wall Power, UART Style Communications.
