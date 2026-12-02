# Memo: Marp slides in the suite

Steward, 2026-11-30. A short study, not a plan of record. Nothing is built or approved.

## Answer

- **Slides entirely on the site: yes** for writing, preview, presenting, HTML download and PDF through the browser's print dialog.
- **PowerPoint: not with Marp's own exporter.** `marp-cli` needs an installed browser, and editable PPTX also needs LibreOffice. A static site cannot run it.
- **Integration with our tools is the real value**, and it is our code: a Markdown block that draws a circuit, K-map, truth table or timing diagram.
- **Recommendation:** after the review pass, run a one-session spike on an unlisted draft page. Decide on the rest from what it shows.

## What Marp is

| Part | Role | Where it runs |
| --- | --- | --- |
| Marpit | Markdown to slide HTML and CSS | Browser or Node |
| marp-core | Marpit plus maths, built-in themes, auto-scaling | Browser or Node |
| marp-cli | Converts to PDF, PPTX, images | Node with a local browser |

All three are MIT, which fits VISION.md section 3. Themes are plain CSS. Extensions are markdown-it plugins.

## How it would integrate

1. **Page:** `tools/slides`: a Markdown editor beside a preview in an iframe (marp-core warns that Shadow DOM can break web fonts in Chromium). Files stay in the browser or are downloaded.
2. **Figure blocks:** fenced blocks such as `circuit`, `kmap`, `truthtable` and `timing`, drawn to SVG by the existing modules through `tool.js` interface 1. They name a figure in an attached project file, so one source serves figures and slides.
3. **Workbench:** an "Export slides (Markdown)" item that writes a deck from the current slide layouts, frames included, one slide per frame.
4. **Theme:** one Marp CSS theme generated from `themes/` roles. Figures keep the universal figure theme.
5. **Maths:** use the site's pinned MathJax 4 with STIX2 through our own plugin unless Marp's bundled MathJax matches. Its version was not confirmed.

## Export choices

| Output | How | Limit |
| --- | --- | --- |
| HTML | In the browser | Needs fonts and scripts embedded to work offline |
| PDF | Browser print | Check page size and fonts per browser |
| PPTX, pictures | Our code with a PPTX library | Not editable; library not yet chosen or licence-checked |
| PPTX, editable | `marp-cli` on Blake's machine | Experimental; Marp warns appearance may not be kept |

Quarto, already in use, makes reveal.js and PowerPoint slides on a local machine. If editable PowerPoint matters most, compare it before choosing Marp. Marp's advantage here is running in the browser.

## Stages

| Stage | Contents | Rough size |
| --- | --- | --- |
| M0 spike | Draft page: Markdown, preview, maths, one circuit block, print to PDF | 1 session |
| M1 | All figure blocks, project file attach, site theme | 1 to 2 sessions |
| M2 | Presenter view, HTML download, Workbench export | 1 to 2 sessions |
| M3 | PPTX, only if still wanted | 1 session |

## Risks and open points

- **Version:** releases page shows marp-core 4.4.0; version 5 is a release candidate. Its light bundle is reported at about 0.5 MiB and the full one at about 11.4 MiB. Pin one version and self-host it (F26).
- **Bundling:** this machine has no Node. The spike must show a clean way to vendor the module.
- **Safety:** leave raw HTML at Marp's default allow-list, since decks may be shared.
- **Not tested:** nothing here was run. Facts come from the project pages.

## Decisions for Blake

1. Run M0?
2. Is editable PowerPoint required, or are HTML and PDF enough?
3. New module under VISION.md's slide renderer, or a Workbench section? (A VISION.md change only if it becomes a module.)

## Sources

- <https://github.com/marp-team/marp-core> and its `docs/configuration.md`
- <https://github.com/marp-team/marpit>
- <https://github.com/marp-team/marp-cli>
