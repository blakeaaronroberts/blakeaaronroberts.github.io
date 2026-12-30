---
id: skills/slides/deck-export
kind: skill
owner: builder-slides
covers:
  - tools/schematic-editor/src/slidedeck.js
  - tools/slides/src/bundle.js
  - tools/slides/src/layout.js
  - tools/slides/src/insert.js
  - tools/shared/src/slide-layout.js
  - tools/shared/src/figure-ref.js
needs: [skills/shared/project-zip, skills/checks]
verified: 229276cf
---

# Deck export

**What it is.** The Workbench's slide leaves as a Slides deck: a project ZIP `<id>-slides.zip` holding `deck/deck.md`,
`deck/sources/<name>.json` (circuit) and `<name>.wavedrom.json` (timing diagram). Slides opens it with Open deck.

**Architecture.** `slidedeck.js` (Schematic Editor, DOM-free): `slideDeck` (one Marp slide per slide or frame: a
`_layout` comment, then one `figure` block per region in region order), `deckEntries`, `deckSourceName`.
`tools/slides/src/bundle.js`: `buildDeckZip`, `openDeckZip`, `openDeckFiles`, `deckFiles`. `layout.js` region boxes;
`insert.js` caret edits. The layouts are `shared/src/slide-layout.js`; the block grammar is `shared/src/figure-ref.js`.

**Rules and gotchas.**
- Slides puts a figure in the first free region of its kind, so block order must follow region order.
- A custom (hand-moved) layout is one `show: slide` block per slide, no `_layout` comment. Not carried, and listed in `notes`: moved dividers, K-maps beyond one per region, a missing diagram.
- `bundle.js` keeps a project's other files and writes them back; unlisted files and unknown manifest fields are lost.
- Images are stored byte for byte (a JPEG added in Slides has EXIF removed by `jpeg.js`).
- Same deck, same bytes.

**Tests.** `quarto run tools/schematic-editor/test/run.js` (`slidedeck.test.js`); `quarto run tools/slides/test/run.js`
(`bundle.test.js`, `px15.test.js`); scenario `exportslides`.
