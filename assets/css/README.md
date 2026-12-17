# assets/css

Stylesheets for four of the full-screen toys. Each is linked from its page
with `<link rel="stylesheet" href="../assets/css/<file>">`.

| File | Page | Notes |
|---|---|---|
| `aftercurrent.css` | `toys/aftercurrent.qmd` | Hides page scroll with `html:has(#ac)` and lays out the instrument panels |
| `harmonic-loom.css` | `toys/harmonic-loom.qmd` | Hides the title block, footer and margin; fixes the root under the navbar |
| `still-point.css` | `toys/still-point.qmd` | The same pattern; the root sits at `inset: var(--ui-top, var(--ui-navbar)) 0 0` |
| `loom-info.css` | Resonance Studio info panel | `.loom-toolbar` and the information panel |

## Rules

Styles use `--ui-top` (the navbar's measured height, set by
`assets/js/toy-embed.js` through `tools/shared/src/frame.js`) and the
`--fig-*` roles. No hex colours and no font names: those belong in `themes/`.
Toys that hide the site chrome use `:has(.<root>)` selectors, so the rule only
applies to that page.
