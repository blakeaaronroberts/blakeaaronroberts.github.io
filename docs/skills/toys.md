# Card: Toys

- **Scope:** `toys/*.qmd`, `toys/test/`, the Toys nav entry. No changes to other
  tools or `themes/`. New pages carry `_includes/noindex.html`.
- **Pages:** Conway, Orbit Loom, Harmonic Loom, Still Point, Playbench.
  Embedding and the `toybench-v1` message protocol: `toys/README.md`.
- **Look:** page-local fixed layout, canvases sized to CSS bounds times
  `devicePixelRatio`, palette from the site's light and dark roles, refreshed on
  the `resize` event Quarto's toggle fires; controls collapsible, hairline style.
- **Tests:** `quarto run toys/test/run.js`.
