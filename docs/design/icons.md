# Icons (IC1): tab icon, Workbench tab icons, rail icons

Decided by Blake: tab icon is the AND gate. Source SVGs are in `docs/design/icons/`; the code copies are `TAB_ICONS` (`tools/figure-editor/src/tabs.js`), `RAIL_ICONS` (`tools/schematic-editor/src/rail.js`) and `assets/favicon.svg`. Keep them in step. Not yet looked at by Blake in a render.

## Rules

- Grid: 16 x 16 viewBox, live area 2 to 14. Every stroke centre sits on a whole unit, except arcs and the dot, so 1.5 px strokes land the same on every icon; sizes are even (4, 6, 8, 12) so shapes centre on whole units.
- Stroke: 1.5, round caps and joins, no fill. A pure dot is a zero-length path with a round cap (`h.01`). No gradients or shadows.
- Colour: `currentColor` only; the component sets `color` from a theme role. Muted ink at rest, ink on hover, accent when active or open (`themes/blueprint`). One drawing serves light and dark. Contrast 3:1 or better against the role background.
- Exception, the favicon: a tab icon cannot inherit page colour, so `assets/favicon.svg` carries a `prefers-color-scheme` rule that sets its colour to the blueprint ink value for light (`$role-ink`) and for dark (`$role-ink` in `dark.scss`). These two literals are the only ones in the set (Blake's decision); update them with the theme.
- Metaphor: engineering drawing, one idea per icon.

## Tab icon

AND gate with two input leads and an output lead (`assets/favicon.svg`, `tab-gate.svg`). Wired through `website: favicon:` in `_quarto.yml`.

## Workbench tab icons

| Tab | File | What it is, what the icon shows |
|---|---|---|
| Schematic Editor | `tool-schematic.svg` | Draws circuits. A resistor body on a wire with a node dot at each end. |
| Timing Diagram | `tool-timing.svg` | Draws timing waveforms. A clock face. |
| Simulator | `tool-simulator.svg` | Runs the circuit. A play triangle. |
| Function | `tool-function.svg` | Takes a Boolean function, as a truth table or expression, analyses it and builds a circuit from it. A truth table: header row, an output column split off at the right, and marks in the cells. |
| State machine | `tool-machine.svg` | Two states joined by a transition arrow. |
| SystemVerilog | `tool-systemverilog.svg` | Code view. Angle brackets with a slash, brackets and slash all 8 units tall. |
| Block Diagram | `tool-blocks.svg` | Two blocks joined by a wire. |
| Slide | `tool-slide.svg` | Unchanged: a slide board on a stand. |

## Rail pane icons (redrawn on the same grid)

Elements (three squares and a plus), Selection (corner marks around a square), Figure (page with lines), Logic (AND gate), Export (tray and arrow), Theme (circle with a split and bars), Slide (as above), Node levels (square wave), Frames (stacked frame and bar), Backdrop (picture), Warnings (triangle), Timing controls (two sliders).
