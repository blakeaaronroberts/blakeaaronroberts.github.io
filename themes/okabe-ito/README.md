# themes/okabe-ito

The suite's universal theme. Okabe-Ito is a colour-blind-safe palette. Two jobs.

| File | Job |
|---|---|
| `figures.scss` | **Figure roles, always loaded.** Every `$fig-*` variable: background, ink, muted, rule, grid, shade, accent, high, flow, unknown, floating, highlight, fonts (STIX Two Text, Fira Mono) and the `$fig-dark-*` set. Plots, diagrams, figure plates and embed plates take their look from here whatever the site look is |
| `light.scss`, `dark.scss` | **Alternate site look** (Okabe-Ito page colours). Selected with `quarto preview --profile okabe-ito` (`_quarto-okabe-ito.yml`). Site pages only; they must not set `$fig-*` |
| `fonts.html` | Loads STIX Two Text and Fira Mono from Google Fonts (SIL OFL). To self-host later, put the woff2 files here and use `@font-face` |

The palette names (`$oi-black`, `$oi-vermillion`, `$oi-orange`, `$oi-sky-blue`,
`$oi-bluish-green`, ...) are used only inside theme files.

## Interface

`custom.scss` publishes the figure roles as `--fig-*` CSS properties on
`:root`. `assets/js/figtools.js` (`palette`, `plotStyle`) and the tools
(`tools/shared/src/roles.js`) read those properties. `roles.js` returns
`undefined` outside a page, so code cannot silently pick a colour.

## Extend

A new figure role: add it to `figures.scss`, publish it in `custom.scss`, and
read it by name. A new site look: copy `light.scss` and `dark.scss`.
