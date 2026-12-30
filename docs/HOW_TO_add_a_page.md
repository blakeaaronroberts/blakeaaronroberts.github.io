---
title: "How to add a page"
module: site
doc-type: how-to
updated: 2026-12-29
---

# How to add a page

For an exploration, a project page or a documentation page. Blake's own text is
never written by an agent: use his text word for word, or leave a placeholder.
Public pages stay drafts until Blake approves them.

## An exploration

1. Copy `explorations/kmaps/` to `explorations/<name>/` and delete what you do
   not need. That page is a template; it shows maths, IEEE-numbered figures,
   WaveDrom and DigitalJS embeds, and a bibliography.
2. Edit the front matter: `title`, `description`, `date`, `categories`, `image`.
   Keep `bibliography: references.bib` if you cite.
3. The folder's `_metadata.yml` supplies `noindex`, numbered sections, the table
   of contents and reading time. Do not repeat them.
4. Every figure needs real alt text (`fig-alt`). A figure that shows logic state
   must not rely on colour alone.
5. `explorations/*/*.qmd` is already in `project.render`, so no config change is
   needed. `explorations.qmd` lists the folder.

## A project page

1. Copy a folder under `projects/`. Its `_metadata.yml` shows the code folded
   under every figure ("Show the code"). Plots are computed in the page from
   published numbers with `assets/js/figtools.js`
   (`import {palette, plotStyle, ...} from "../../assets/js/figtools.js"`). Do
   not draw something that only looks like the original.
2. Front matter: `title`, `subtitle`, `description`, `priority` (the listing's
   sort key), `image`, `categories`, `abstract`.
3. Credit co-authors by name; never publish contact details.
4. If a recomputed figure differs from the source report, tell Blake. Do not
   quietly correct it.

## A top-level page

`about.qmd`, `explorations.qmd`, `projects.qmd` and `home.qmd` each carry
`include-in-header: _includes/noindex.html` in their own front matter. A new
top-level `.qmd` needs the same line, and a navbar entry in `_quarto.yml` if it
should be linked. Nothing checks this, so look at the page source after render
for `<meta name="robots" content="noindex">`.

## A toy

See [toys/README.md](../toys/README.md). A toy is `toys/<name>.qmd` plus its code in `assets/js/` and styles in `assets/css/`; `toys/*.qmd` is already in `project.render` and the folder's `_metadata.yml` supplies `noindex`.

## A user guide

A guide is `guides/<name>.qmd`; `guides/*.qmd` is already in `project.render`
and the folder's `_metadata.yml` supplies `noindex` and the `?embed=1` mode.
Add it to the list in `guides/index.qmd`, and its slug to
`tools/shared/src/guide-slug.js` if a tool's rail should open it (builder
work). See [guides/README.md](../guides/README.md).

## A documentation page

1. Start from `docs/templates/` (tutorial, how-to, reference, explanation).
2. Put the draft in `docs/_drafts/`. Quarto never renders folders that begin
   with an underscore, so nothing reaches `_site/`.
3. Add it to the review queue (see `docs/SCRIBE_HANDOFF.md`, standing process
   7). When Blake approves, move it into `docs/`. `docs/**/*.qmd` is already in
   `project.render`.
4. Plain Markdown files in `docs/` (such as this one) are read on GitHub and are
   not rendered into the site.

## Before you hand it over

```
quarto render <your page>
quarto run scripts/privacy-scan.js
```

Look at the rendered page in light and dark mode. Stop any `quarto preview`
first: a render ends it.

## At launch

Replace `index.qmd` with `home.qmd` and remove every `noindex` include. That is
a builder task (VISION.md section 6).
