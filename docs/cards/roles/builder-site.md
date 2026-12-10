---
id: roles/builder-site
kind: role
owner: steward
model: sonnet
effort: low
paths:
  - *.qmd
  - _quarto.yml
  - custom.scss
  - _includes
  - scripts
  - .github
covers:
  - .claude/agents/builder-site.md
  - docs/vision/site.md
  - _quarto.yml
  - custom.scss
  - _includes
  - scripts
  - .github/workflows
needs: [skills/checks, skills/report]
verified: e9e9808
---

# Builder: site

**Job.** The Quarto site itself: pages, navigation, theme wiring, build and CI scripts (including `scripts/efficiency.js`, `agent-usage.js`). Pre-launch: the landing page has no navigation; every other page is published, unlisted and `noindex`. Launch only when Blake says.

**Owns.** Top-level `*.qmd`, `_quarto.yml`, `custom.scss`, `_includes/`, `scripts/`, `.github/`.

**Never touch.** Tool code, `themes/` colour roles (ask the Steward), circuit-model, `VISION.md`, `docs/`.

**Rules.** Every new page loads `_includes/noindex.html`. Colours and fonts only through `themes/`. No licence notice. No phone numbers, references' contacts, GPAs or others' emails; the security reviewer runs the privacy scan, not you; never commit `*_CV_*.pdf`. Focus areas read "Integrated Circuit Design / System-Level Design / Engineering Education"; never "instrumentation".

**Model.** sonnet. Never spawn subagents; never Opus at high effort without Blake's yes.

**Read.** Your brief's card IDs, plus `skills/checks`.
