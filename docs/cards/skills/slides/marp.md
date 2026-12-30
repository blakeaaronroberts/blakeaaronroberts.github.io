---
id: skills/slides/marp
kind: skill
owner: builder-slides
covers:
  - tools/slides/index.qmd
  - tools/slides/src/app.js
  - tools/slides/src/deck.js
  - tools/slides/src/jpeg.js
  - tools/slides/src/marp-theme.css
  - tools/slides/scripts/build-marp.js
  - tools/slides/README.md
needs: [skills/checks]
verified: 229276cf
---

# Slides (Marp)

**What it is.** A Markdown editor with a live Marp preview (Slide or List view), text and image entry, single-figure SVG and PNG, HTML download and print to PDF. Unlisted `noindex` draft in the Tools menu.

**Architecture.** `src/app.js` the page (preview iframe runs no scripts); `deck.js` Marp set-up, `$` maths, `circuit` block, HTML export (DOM only in `installNav`); `canvas.js` editing on the slide; `blocks.js`, `insert.js`, `essentials.js`, `imagebox.js`, `boxes.js` pure Markdown edits; `themebuilder.js` the theme form; `toolbar.js`, `icons.js`; `jpeg.js` strips EXIF, GPS, XMP, IPTC; `marp-theme.css` the one theme, figure roles only. Vendored marp-core 4.4.0 is in `src/third_party/marp/`, written only by `scripts/build-marp.js`.

**Rules and gotchas.**
- A static site cannot run marp-cli: PDF is the browser's print dialog, HTML downloads. No PowerPoint.
- Marp is committed, hash-checked (`MANIFEST.json`), listed under `vendored` in `scripts/third-party.json`; MIT.
- Images only from inside the deck; a web address is not loaded. Maths is the site's MathJax 4, not Marp's.
- Deck text is Blake's words or `[TO FILL: ...]`; captions are factual; never invent costs or counts.
- Supported themes: ours (the default) plus Marp's `default`, `gaia` and `uncover`, chosen by the `theme:` directive (`src/themes.js`, `deck.js`), and user themes that pass `validateTheme`. Not supported: emoji shortcodes, auto-scaling, presenter notes.

**Tests.** `quarto run tools/slides/test/run.js`
