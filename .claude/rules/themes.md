---
paths:
  - "themes/**"
  - "custom.scss"
  - "assets/js/figtools.js"
  - "_quarto.yml"
---

- **Themes** (VISION.md §7; site-page look by Blake's decision on 2026-11-12):
  - `themes/` is the only place colours and fonts are set.
  - **Figures always use the universal theme.** `themes/okabe-ito/figures.scss` sets every `$fig-*` role: Okabe-Ito colours, STIX Two Text, Fira Mono. It applies to plots, diagrams, figure plates and embed plates. Site themes must not set `$fig-*`.
  - **Site pages** use `themes/blueprint/` (warm paper, IBM Plex), selected in `_quarto.yml`. Both fonts files are loaded.
  - Alternate site look: `themes/okabe-ito/light.scss` and `dark.scss`. Preview it with `quarto preview --profile okabe-ito`.
  - Maths is MathJax 4 with its STIX2 font, pinned in `_quarto.yml`.
  - Everything else asks for a **role**, never a colour:
    - `custom.scss` uses `$role-*` and `$fig-*`, and publishes the figure roles as `--fig-*` CSS properties.
    - `figtools.js` `palette.accent` / `.high` / `.shade` and the others read those properties.
    - Graphviz `{dot}` cells carry no colours or fonts. CSS styles them, with `class="label"` for muted labels and `class="junction"` for dots.
  - Quarto reads `$body-bg` on its own, so each theme sets it as a literal and derives `$role-background` from it.
  - Thumbnails are screenshots of figure plates. Regenerate them when the theme changes.
