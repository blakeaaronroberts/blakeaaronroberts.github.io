# Icons (IC1): tab icon and Workbench tool icons

Proposal for Blake to choose from. Text and SVG source only; nothing rendered, nothing wired. Source files are in `docs/design/icons/`.

## Rules

- Grid: 16 x 16 viewBox, live area 2 to 14, 1.5 px padding at the edge of strokes. Shapes snap to the half unit. Same grid as `tools/shared/src/icons.js` and `RAIL_ICONS`, so the new set drops in beside the existing one.
- Stroke: 1.5, round caps and joins, no fill (a dot may use `fill="currentColor"`). No gradients, no shadows, no second weight. Dashes only for mirror axes.
- Colour: `currentColor` only. No hex, rgb, hsl or named colours in any icon file. The surrounding component sets `color` from a theme role.
- Ink roles: at rest, muted ink (`$role-muted`); hover and focus, ink (`$role-ink`); the active tab or open pane, accent (`$role-accent`). Disabled: muted at reduced opacity, never a new colour. Light and dark come from the theme's own role values (`themes/blueprint/light.scss`, `dark.scss`), so an icon has one file for both modes.
- Contrast: 3:1 against the role background in both modes, which the existing role pairs meet.
- Size: drawn at 16; shown at 16, 20 or 24 by scaling, stroke scales with it. Ids are `tool-<name>` and `tab-<letter>-<name>`.
- Metaphor: engineering drawing, one idea per icon, built from wires, waveforms and blocks, not objects.

## Workbench tools (one line each)

| Tool | File | Concept |
|---|---|---|
| Schematic Editor | `tool-schematic.svg` | A wire with a resistor zigzag between two leads and a small tick for a net label. |
| Timing Diagram | `tool-timing.svg` | A square wave stepping high and low above a baseline axis. |
| Simulator | `tool-simulator.svg` | A screen frame holding a play triangle. |
| Function | `tool-function.svg` | A truth-table grid: header row and column rule, one output cell marked. |
| SystemVerilog | `tool-systemverilog.svg` | Angle brackets around a slash: code. |
| Slide | `tool-slide.svg` | A slide board on a stand (same drawing as the existing `slide` rail icon). |

## Tab icon (F30), three concepts

Files `tab-a-trace.svg`, `tab-b-gate.svg`, `tab-c-node.svg`.

- A, Trace: one bold square-wave trace, no frame. Reads as "digital" at 16 px and echoes the Timing Diagram.
- B, Gate: an AND gate with input and output leads, drawn as in the Schematic Editor. Most literal for a circuit site.
- C, Node: a square frame with a wire running through a junction dot, a blueprint drawing's sheet and a net. Most distinctive, least obviously "logic".

## Open questions for the Steward

1. A browser tab icon cannot inherit page colours: `currentColor` in an SVG favicon renders as the browser default (dark), so it vanishes on a dark tab strip. Options: (a) one file with a `prefers-color-scheme` rule setting stroke from a role value, which needs literal values inside the file and breaks the no-literal rule; (b) two files (light, dark) generated at build from the theme roles; (c) accept a single file. Needs a ruling before wiring.
2. Should the rail pane icons (`RAIL_ICONS`) be redrawn to this spec in the same pass, or only the six tools?
3. The task said "sidebar icons"; the repo has a tab bar of six tools and a rail of panes. This proposal covers the six tools.
