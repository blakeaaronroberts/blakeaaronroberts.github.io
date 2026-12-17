# themes

The only place colours and fonts are set (VISION.md section 7). Every other
file asks for a **role** (`$role-*`, `$fig-*`, or the CSS properties
`--fig-*`/`--role-*`), never a colour or a font name.

## Position

```mermaid
flowchart TD
  FIG["okabe-ito/figures.scss<br/>$fig-* roles (universal)"] --> CUS
  SITE["site theme:<br/>blueprint/light|dark.scss (default)<br/>okabe-ito/light|dark.scss (alternate)<br/>$role-* roles"] --> CUS
  CUS["custom.scss (repo root)<br/>shared rules; publishes<br/>--fig-* and --role-* on :root"] --> PAGES["site pages, tools, toys"]
  CUS --> JS["assets/js/figtools.js<br/>palette, plotStyle"]
  FONTS["blueprint/fonts.html<br/>okabe-ito/fonts.html"] --> PAGES
```

| Folder | Role |
|---|---|
| [`blueprint/`](blueprint/README.md) | The site's own look: warm paper, Inter and IBM Plex Mono. Light and dark |
| [`okabe-ito/`](okabe-ito/README.md) | The universal figure roles (`figures.scss`), the Okabe-Ito fonts, and an alternate site look |

## How a theme is selected

`_quarto.yml` lists the SCSS layers in order for each mode:

```yaml
theme:
  light: [default, themes/okabe-ito/figures.scss, themes/blueprint/light.scss, custom.scss]
  dark:  [default, themes/okabe-ito/figures.scss, themes/blueprint/dark.scss, custom.scss]
include-in-header:
  - themes/blueprint/fonts.html     # site pages (Inter, Plex Mono)
  - themes/okabe-ito/fonts.html     # figures (STIX Two Text, Fira Mono)
```

`quarto preview --profile okabe-ito` merges `_quarto-okabe-ito.yml`, which
swaps the middle layer for `themes/okabe-ito/light|dark.scss` and uses only
the Okabe-Ito fonts file.

## Rules

- Figures, diagrams, plots and embed plates always use the universal theme (`figures.scss`).
- Site themes set `$role-*` and must not set any `$fig-*` variable.
- Quarto reads `$body-bg` on its own, so each theme sets it as a literal and derives `$role-background` from it.
- Graphviz cells carry no colours or fonts; CSS styles them.
- Thumbnails are screenshots of figure plates; regenerate them when the theme changes.

## Extend

Add `themes/<name>/light.scss` and `dark.scss` that set `$role-*` only, a
fonts file if needed, and select them in `_quarto.yml` or a profile file.
Tests: `tools/schematic-editor/test/theme.test.js` and
`wavedrom-skin.test.js` check that the editor and the WaveDrom skin take
colours and fonts from roles.
