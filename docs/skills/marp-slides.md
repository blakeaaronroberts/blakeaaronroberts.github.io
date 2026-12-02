# Card: MARP slides

- **State:** `marp-m0` (`21f736b`) is an unlisted draft `tools/slides/` with a
  vendored marp-core 4.4.0 (build by `tools/slides/scripts/build-marp.js`).
  Study and options: `proposals/marp-slides.md`.
- **Goal (Blake, 2026-12-02):** MARP live; a standalone Slides module with its
  own page under Tools; a Markdown editor that fills the slide; text and image
  entry; keep the SVG and PNG outputs for single figures.
- **Limits:** a static site cannot run marp-cli, so PDF goes through the browser's
  print dialog and HTML downloads; PowerPoint is not available from Marp here.
- **Theme:** one Marp CSS theme from `themes/` roles. Figures keep the universal
  figure theme. Maths through the pinned MathJax 4 (STIX2).
- **Content rule:** deck text is Blake's words or placeholders; captions are
  factual. Never invent costs, counts or results; mark gaps `[TO FILL: ...]`.
- **Licence:** marp is MIT; record it in `scripts/third-party.json`.
