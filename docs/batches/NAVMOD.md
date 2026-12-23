---
title: "Batch NAVMOD"
doc-type: batch
repo: blakeaaronroberts.github.io
---

### NAVMOD: intent

One owner for the navbar tools row layout, so landing and inner pages align by construction.

### NAVMOD: decisions (Blake)

- Site-wide, CSS only: no runtime DOM moving, no new JS slot module.
- `themes/navbar-tools.scss` owns the row: flex, centred, nowrap on lg+, wrap with `min-width:0` below 992px; order by CSS `order` (palette 1, bug 2, toggle 3).
- Duplicate layout rules removed from `custom.scss`, `tools/shared/frame.css`; `beta-reporter.js` host gains class `beta-host` (its inline style had no row layout).
- Landing: `body-classes: nav-landing` in `index.qmd` replaces the inline style. Landing shows only the toggle and the version label; palette, bug, GitHub, brand, search and toggler hidden at all widths.
- Stale comments fixed (`palette-mount.html`, `_quarto.yml`). `rail1c.test.js` and `palette-order.test.js` updated.

### NAVMOD: status 2026-12-23

In progress on `navmod`. Tests: `scripts/test/navbar-tools-owner.test.js` plus colour-lint, sri, no-google-fonts, version-stamp, palette-order, beta-reporter, privacy-scan pass. One render done; `<body class="nav-landing">` on index only. Final browser layout unverified: Blake to look.
