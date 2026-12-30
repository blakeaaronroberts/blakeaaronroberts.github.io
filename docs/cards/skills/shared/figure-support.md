---
id: skills/shared/figure-support
kind: skill
parent: skills/shared
owner: shared
covers:
  - tools/shared/src/roles.js
  - tools/shared/src/mathjax.js
  - tools/shared/src/svg-png.js
  - tools/shared/src/portlabels.js
  - tools/shared/src/history.js
  - tools/shared/src/manifest.js
  - assets/js/figtools.js
needs: [skills/checks]
verified: 229276cf
---

# Shared figure support

**What it is.** Small DOM-light helpers every drawing tool uses: figure colour roles, the pinned MathJax bundles, SVG to PNG, port labels and undo history. `assets/js/figtools.js` is the plotting and numerics library for OJS cells.

**Architecture.** `roles.js` reads the `--fig-*` properties custom.scss publishes (no page, no colour: pass colours or draw in currentColor). `mathjax.js` writes the MathJax 4 bundles once; `_quarto.yml`, `scripts/third-party.json`, `_includes/mathjax-config.html` must agree (`shell.test.js` fails otherwise). `svg-png.js` `pngSize`, `pngOf` (300 dpi). `portlabels.js` the label order. `history.js` whole-value undo, bounded, one entry per gesture. `manifest.js` `verifyManifest`.

**Rules and gotchas.**
- Colours only by role; figures use the universal Okabe-Ito theme.
- Every word drawn in a figure goes through LaTeX or MathJax.
- `figtools.js` `palette.*` read `--fig-*`; plots come from real data in unfoldable code.
- Code keeps real port names; labels are display.

**Tests.** `quarto run tools/shared/test/run.js`
