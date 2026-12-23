---
title: "Batch UXFIX"
doc-type: batch
repo: blakeaaronroberts.github.io
---

### UXFIX: intent

Fix the UXREV3 and CR2 findings (../reviews/site/aesthetic.md, code.md, code2.md, code3.md), bundled by role and area, plus SL2 remainder and read-only reviews (Blake, 2026-12-22: "do all of these and as much of the rest of the plan as you can").

### UXFIX: rules in force (Blake, 2026-12-22)

Agent limit 12; every agent downgraded one level (Opus low -> Sonnet high, Sonnet low -> Haiku high, medium -> low).

### UXFIX: bundles

- UXFIX-T (builder-toys): findings 1-2, toys selects to ui-select and title= to data-tip. Paths: toys/, assets/js, assets/css.
- UXFIX-TH (builder-site, UX1g): theme picker plus custom.scss findings 3 and 10 (hex, caption colour). Paths: themes/, custom.scss, tools/shared host CSS.
- UXFIX-S (builder-site): findings 6, 9, DigitalJS plate. Paths: assets/wavedrom, explorations/kmaps, _includes/digitaljs.html.
- UXFIX-E (builder-editor): findings 3 (interface-definition CSS), 7, 8 and code.md, code2.md, code3.md findings. Paths: tools/schematic-editor, interface-definition, timing, requirements. Not tools/slides.
- SL2b (builder-slides): image drag, HTML-div boxes, theme builder, body auto-shrink, slides/src/app.js hex. Path: tools/slides.
- Reviews (report-only): reviewer-security (since last run), reviewer-code (SYM1 and recent merges).

### SCHSTYLE: intent (Blake, 2026-12-22)

"Make elements have a field to change between \text{} style, variable style, and a consolas type font in the selection pane." Schematic editor; queued behind UXFIX-E (same paths). Decisions taken by the Steward: applies to an element's label/name text; three styles: text (upright roman, \text{}), variable (math italic, default), mono (site monospace token; Consolas is first in the fallback stack on neither theme, so use the token, not a literal font); exports (SVG, LaTeX, PNG) follow the style. Strings picked by the builder (STR1).

### MDTEX: intent (Blake, 2026-12-22)

"A feature that takes in a finished markdown document and converts to latex without field entries": the generalized converter (tools/doc-generator/src/markdown.js mdToLatex) offered as its own option on the site. Steward defaults: input by paste or file (.md/.qmd); YAML front matter title/author/date feed the LaTeX preamble; output a complete .tex (IEEEtran default, article option), copy and download; figures referenced by name listed with a warning (attach files to include them); citations kept as \cite keys with a warnings list; extend the converter for Quarto fenced divs/callouts, {#sec:id} headings, and front matter.

### REQSTYLE: intent (Blake, 2026-12-23)

"The engineering requirement page is great looking. Let's use that style for interface definition and doc generator." Reference: tools/requirements (card panel, section headings, tinted hint line, dark inset fields, orange primary buttons, Insert chip panel, collapsible "More (optional)"). Blake also approved Opus at high effort for all new agents for the next hour (2026-12-23), 12-agent limit.
