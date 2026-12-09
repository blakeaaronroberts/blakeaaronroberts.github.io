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
| Schematic Editor | `tool-schematic.svg` | Draws circuits. An op-amp triangle with two input leads, an output lead and a plus mark. Not a resistor (Blake unsure), and not the favicon gate. |
| Timing Diagram | `tool-timing.svg` | Draws timing waveforms. A clock face. |
| Simulator | `tool-simulator.svg` | Runs the circuit. A play triangle. |
| Function | `tool-function.svg` | Takes a Boolean function (truth table or expression), analyses it and builds a circuit. A lab notebook: cover, three spiral rings on the left edge, ruled lines. |
| State machine | `tool-machine.svg` | Three states in a ring with curved transition arrows between them. |
| SystemVerilog | `tool-systemverilog.svg` | Code view. Angle brackets with a slash, brackets and slash all 8 units tall. |
| Block Diagram | `tool-blocks.svg` | Two blocks joined by a wire. |
| Slide | `tool-slide.svg` | Unchanged: a slide board on a stand. |

## Rail pane icons (redrawn on the same grid)

Elements (three squares and a plus), Selection (corner marks around a square), Figure (page with lines), Logic (OR gate, so it differs from the AND-gate favicon), Export (tray and arrow), Theme (circle with its right half filled, the one filled shape in the set, so it reads at 16 px), Slide, Node levels (one clear pulse; it was a squiggle), Frames (film strip: sprocket dots along both edges and a frame window), Backdrop (picture), Warnings (triangle), Timing controls (two sliders).

The Slide tab icon and the Slide rail icon are the same drawing on purpose: both mean the Slide module, and the rail pane appears only inside it.
