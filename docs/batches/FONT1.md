# FONT1: sturdier UI font (design plan, no code)

Branch: font1. Status: plan for Blake's ruling. Strings: none new.

## 1. Current state
- UI font: IBM Plex Sans (text), IBM Plex Mono (mono). Set as `$role-font-text` / `$role-font-mono` in `themes/blueprint/light.scss` and `dark.scss` (lines 5-6), mapped to Bootstrap on lines 18-20.
- Loaded by `themes/blueprint/fonts.html` from Google Fonts (CDN), listed in `_quarto.yml` line 129. Plex Sans is requested at 400..700, so a real bold exists on the site. Likely the workbench tab bar uses a different or fallback face (chrome uses `--ui-font-mono` in places) or hinting at 13px makes 500/600 look the same. Builder must confirm which face the tab bar actually resolves to before swapping.
- Conflict found: the CDN link is a third-party network call. VISION.md section on free/open tooling and "tools run in the browser" favour self-hosting. Self-hosting fixes this at the same time.

## 2. Candidates (all SIL OFL 1.1, free, self-hostable, no network)
| Font | Weights | Crisp size | Notes |
|---|---|---|---|
| Inter (v4, variable) | 100-900 axis; use 400/500/600/700 | 14-16px; built for screen UI, tall x-height, tabular nums | Closest modern neutral geometry; real bold; latin subset woff2 about 50-110 KB |
| Source Sans 3 (variable) | 200-900 | 14-16px; slightly narrower, humanist | Compact tabs; Adobe, OFL; real bold |
| Atkinson Hyperlegible Next (variable) | 200-800 | 15-16px best; wide open letterforms | Most legible, wider tabs; OFL; real bold |

Plex Sans is wider and lighter at 13-14px than Inter; Inter at 14px/500 reads sturdier.

## 3. Recommendation: Inter, variable, self-hosted
Changes:
- Token file: `$role-font-text` in `themes/blueprint/light.scss` and `dark.scss` (put "Inter" first). Mono stays Plex Mono.
- `themes/blueprint/fonts.html`: replace Google link with `@font-face` for `fonts/Inter-latin.woff2` (variable, `font-weight: 100 900`, `font-display: swap`). Also self-host Plex Mono (same fix).
- Reaches: every page using the blueprint theme (all site pages and the workbench chrome). Figures (okabe-ito) unchanged.
- Workbench: builder may restore selected-tab weight 600 (WBFX1 dropped it); the font now has a real bold. Check tab widths at 14px (Inter is a little narrower than Plex).
- Do not preload more than one file. Keep `font-synthesis: none` so no fake bold.
- Needs a builder batch (builder-site or builder-editor); one agent, token file plus fonts.html plus font files.

## 4. IP check (reviewer-ip)
- Confirm Inter licence text (OFL 1.1, Rasmus Andersson / The Inter Project Authors) ships beside the woff2 and is recorded in `DECISIONS.md` and `scripts/third-party.json`.
- Confirm woff2 came from the official Inter release, not a CDN rewrite; check no Reserved Font Name rename needed (subsetting by fonttools is fine for Inter; it has no RFN).
- Confirm no licence notice is added to site pages (CLAUDE.md rule).
- Re-check Plex Mono OFL files if self-hosted.

## Decision for Blake
Pick Inter (recommended), Source Sans 3, or Atkinson Hyperlegible Next. Also: self-host Plex Mono in same batch (yes/no).
