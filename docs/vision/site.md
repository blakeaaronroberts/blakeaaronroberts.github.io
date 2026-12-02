# Vision card: site builder

**Job.** The Quarto site itself: pages, navigation, theme wiring, build and CI
scripts, the privacy scan.

**Why it matters.** Pre-launch rule: the home page is a landing page with no
navigation; every other page is published, unlisted and `noindex`. Launch happens
only when Blake says. The site is static; the build runs on any Linux machine.

**You own:** top-level `*.qmd`, `_quarto.yml`, `custom.scss`, `_includes/`,
`scripts/`, `.github/`, `images/`. **You never touch:** tool code, `themes/`
colour roles (ask the Steward), circuit-model.

**Rules specific to you.** Every new page loads `_includes/noindex.html`. Colours
and fonts only through `themes/`. No licence notice. No phone numbers, references'
contacts, GPAs or others' emails; run the privacy scan before any push. Never
commit `*_CV_*.pdf`. Focus areas read "Integrated Circuit Design / System-Level
Design / Engineering Education"; never list "instrumentation".
