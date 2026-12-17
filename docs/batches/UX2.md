# UX2: whole-site look pass (Blake, 2026-12-17, urgency high, front of the line)
Source: docs/UPDATES_FROM_BLAKE.md, Triage, "Whole Site". Aesthetic between VS Code/Brave/Figma/Blender (technical) and Obsidian/Typora/Bear/MarkText (intuitive, elegant), with a crafted feel (Things 3, Linear). Cheap pass; spec first.

## Blake's decisions on the spec (2026-12-17, artifact comments; spec APPROVED)
- Spec: https://claude.ai/artifact/1ei4TGrW6Xbjr4QcJgzG5m
- Pane layout: saved in the project (not per-viewer storage).
- Dock targets: top, bottom, left and right.
- Lock icon: locks only the size and location of the floating pane it is on.
- Phone panes as full-width sheets: yes.
- Branch name, shadow token, specimen audit, wrench label: Steward decides. Taken: one shadow token for floating bar and panes; specimen audit is its own batch (UX2S); wrench label "Workspace" (Tools is taken, Panes unclear; Blake may edit in strings.md).
- Strings: where "folder" appears, say it is a .zip.

## UX2S decisions (Steward defaults, 2026-12-17)
- Specimen audit: https://claude.ai/artifact/2ua7AzNk96ZbwtB2YPhmZv
- Labels: float inside the field (SYS1b float-field.js), as Blake chose.
- Select: keep the custom ui-select listbox, built accessibly (role listbox, keyboard, aria-activedescendant); no native styled select.
- Keep table row hairline and catalogue text buttons (Reset, Go, Randomize, Close).
- The spec artifact is v1; Blake decisions live in this file and override it. Republish v2 before the wider rollout.
