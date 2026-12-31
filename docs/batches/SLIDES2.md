# Plan: Slides tool matches `decks/marp_template` through the UI (SLIDES2)

## Context
Blake's goal: everything in `decks/marp_template/osu-lecture-template.md` can be done in the Slides tool without typing syntax, and one large deck can reuse circuits, diagrams and tables made in the other tools.

Today: Marp renders the Markdown, inline `<style>`, `_class` and `<div>` columns. The UI has its own 73 `layout:` ids, no class picker, no front-matter controls, no citations, and the draft keeps only the Markdown (attached sources live in memory).

Decisions (Blake, 2026-12-30): remove the Google Fonts line; built-in theme is a neutral copy (no OSU logo or colours; Blake loads the OSU theme in his own deck); offer both layout systems; figures update on request.

## Step 0: clear what is open (first)
1. Remove the `fonts.googleapis.com` `@import` from the template `.html` and `.md` (it fails `scripts/test/no-google-fonts.test.js`, so every deploy fails). Run CI steps, push.
2. Finish UXFB1a: worktree `-uxfb1a` holds uncommitted edits. New builder-editor: check 42 (Function Lab "no maths drawn"), commit, Status. Then ask Blake about saved layouts keeping the strip on the right.
3. Confirm the deploy reached the live site.

## Batches (in order, sonnet/low, each with browser checks and a merge ask)

**S2a, theme and layouts (builder-slides)**
- Neutral "lecture" theme in `tools/slides/src` (site tokens, registered like `themes.js` built-ins): band, IEEE captions, truth, split, example, summary, references.
- Fix `blockRemote` in `deck.js`: it strips every `@import`, including the template's `data:` import that resets the figure/table/listing counters. Strip remote ones only (keep `validateTheme` rules).
- Layout picker gets a second group for classes: title, divider, split (wide-left/right), truth (out1-4), equation, diagram, example, question, summary, references, same. Writes `<!-- _class: -->` (extend `setLayout` in `insert.js`).

**S2b, editing UI (builder-slides)**
- Deck settings: theme, paginate, footer, maths.
- Block styles: table title (`####`), figure caption (`#####`), code title (`######`). Figure insert uses the caption heading in class-layout decks.
- Insert: two columns, (a)/(b) pair, table editor, code with language, boxed answer, one-at-a-time bullets (check HTML export reveals them), slide comment.
- Picture width control (`imagebox.js`).

**S2c, citations (builder-slides)**
- Import `.bib`, insert citation, number in order, build reference slides. Check the doc-generator / md-to-latex citation code for reuse first. `refs.bib` travels in the deck ZIP (`bundle.js`).

**S2d, figure library (shared code; builder-slides)**
- New `tools/shared/src/library.js` (IndexedDB): `{name, kind, source, svg, hash, updated}`. Embed mode uses its own store (`embed.js`).
- Slides Figures pane lists it; inserting copies the source into the deck; "newer version" badge with Update.
- Keep attached sources and pictures across reloads (same store).

**S2e, save to library (builder-editor, then builder-logic)**
- "Save to slides" in Export (`output-actions.js`, `editor/exports.js`): schematic and timing first, then FSM, block diagram, truth table and K-map. Kinds Slides cannot redraw are stored as SVG.

**S2f, parity proof**
- Browser check: load the template deck; assert slide count, caption numbers, layouts, no blocked content.
- Rebuild a few template slides using only UI controls.
- Blake compares by eye (no screenshots without his approval).

## Verification
Per batch: `quarto run tools/slides/test/run.js` and `tools/shared/test/run.js`, `quarto render` (no preview running), Playwright checks, then all `publish.yml` steps before any push.

## Out of scope
PowerPoint export; publishing Blake's OSU theme or logo in the tool.

## Status

- S2c (2026-12-31, branch s2c): import .bib, insert citation, update references, `deck/refs.bib`; check 53 (citations, picture width). Unapproved strings: S.importBib, addCitation, updateRefs, reference, bibOpened, noBib, emptyBib, notOnRefs, refsBuilt, noCitations, unknownKeys.
- S2d (2026-12-31, branch s2d): `shared/src/library.js`, Library list in Figures pane (save, insert, update, remove), attached files and pictures kept across reloads; check 54. Unapproved strings: S.libTitle, libEmpty, libSave, libSaved, libInsert, libRemove, libNewer, libUpdate, libUpdated, libNoCircuit, libFailed, kindPicture.
- S2e (2026-12-31, branch s2e, on s2d): Save to slides in Export for schematic (circuit), timing (wavedrom), FSM and block diagram (SVG); fixed Export pane menu clipped in FSM/Block Diagram; check 73. Truth table and K-map left to builder-logic. Unapproved strings (shared/src/strings.js): saveToSlides, savedToSlides.
- S2e logic (2026-12-31, branch s2el, on s2e): Save to slides in the Export menu of the truth table and K-map (SVG, named after the outputs); check 74. No new strings.
- S2f (2026-12-31, branch s2f): parity proof. Check 72 (template opens) and 75 (slides rebuilt with controls) pass. Fixed: list levels 2/3, table alignment, citation pages, style-list picks lost. Unapproved strings: styleBullet2, styleBullet3, citeLocator. Still typed: LaTeX maths; picture alt text; figures in (a)/(b) pairs.
- S2g (2026-12-31, branch s2g): Alt text field; (a)/(b) pair takes a new file, a deck figure or picture, or a library figure; check 76. Unapproved strings: S.altText, figureA, figureB, altA, altB, fromFile, fromLibrary. Still typed: LaTeX maths.
- S2h (2026-12-31, branch s2h): five data-loss fixes, each with a test that failed first (test/s2h.test.js): Update asks over a deck-edited copy; Update references keeps own #n links; Insert renames on a name clash (name_2); a fenced references comment keeps its slide; two tabs merge stored files. Check 107. New strings S.libOverwrite, S.libRenamed.
- S2i (2026-12-31, branch s2i): a default or derived name never replaces a different figure in the library (suffix _2); re-saving the same figure reuses its entry; logic exports use light colours from a dark page. Checks 73, 74 extended. No new strings.
