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
  PAL["palettes.js<br/>(Blueprint, Okabe-Ito, Graphite)"] -->|"build-tokens.js"| TOK["tokens.css<br/>html[data-palette]"]
  TOK -->|"overrides --role-*"| PAGES
  PICK["picker.js via<br/>palette-head.html, palette-mount.html"] -->|"sets data-palette"| PAGES
  NAV["navbar-tools.scss"] --> CUS
```

| Folder | Role |
|---|---|
| [`blueprint/`](blueprint/README.md) | The site's own look: warm paper, Inter and IBM Plex Mono. Light and dark |
| [`okabe-ito/`](okabe-ito/README.md) | The universal figure roles (`figures.scss`), the Okabe-Ito fonts, and an alternate site look |

| File | Role |
|---|---|
| `palettes.js`, `build-tokens.js`, `tokens.css` | The visitor's palettes as data, the script that lints them, and the generated stylesheet. Never edit `tokens.css` by hand: CI rebuilds it and fails on a difference |
| `picker.js` | The palette menu: `setPalette`, `initPalette`, `mountPicker`; the choice is kept in `localStorage` under `ts-palette` |
| `palette-head.html`, `palette-mount.html` | Includes in `_quarto.yml`: the stored palette before first paint; the menu in the navbar |
| `navbar-tools.scss` | The only owner of the navbar's tool row (palette, bug icon, light/dark toggle) and of what the landing page hides |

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

## Roles (site themes)

Each site theme sets these per mode; `custom.scss` publishes them as `--role-*`.

| Role | Use |
|---|---|
| `$role-background`, `ink`, `muted`, `rule`, `surface`, `accent`, `accent-hover` | existing |
| `$role-raised` | panes, cards, menus: a step above the ground |
| `$role-sunken` | fields, wells: a step below |
| `$role-on-accent` | text on an accent fill |
| `$role-focus` | focus ring (default: accent) |

`--role-hover` and `--role-accent-soft` are derived in `custom.scss` with `color-mix`. Spacing `--ui-s1..s8`, type `--ui-fs-*`,
radius `--ui-r-sm/md/lg` (4/8/12), motion and `[data-density="compact"]` are in `custom.scss` (UX1a); `tools/shared/ui.css` and the tools' styles read them.
`quarto run scripts/contrast.js` fails if text is under 4.5:1 or a control edge, button fill or focus ring under 3:1.
Inter is already self-hosted by `blueprint/fonts.html`; Plex Mono is for values only.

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

## Palette picker (UX1g)

`palettes.js` holds Blueprint, Okabe-Ito and Graphite as data (same tokens, light and dark); `lintPalettes()` fails on a missing or extra token or a bad colour. `quarto run themes/build-tokens.js` lints, then writes `tokens.css` (`html[data-palette=x] body.quarto-light|dark`). `picker.js` sets `html[data-palette]` and stores `ts-palette`. `_quarto.yml` loads both includes on every page. The picker changes the palette only; light and dark stay with Quarto's toggle, and figures keep the universal theme.

`quarto run scripts/colour-lint.js` fails when a tracked file outside `themes/` holds more colour literals than `scripts/colour-allow.json` allows (a ratchet; lower it with `--write`). `scripts/contrast.js` also checks the three palettes.
Allowed on purpose: `_includes/digitaljs.html` (6), DigitalJS's own stroke hexes that CSS attribute selectors must match; they cannot be tokens.
