# CLAUDE.md

[`VISION.md`](VISION.md) is the shared charter for every repository in this
project; this repository holds the canonical copy. **Do not edit `VISION.md`.**
Blake and the Steward read it. **Builders do not:** each builder role reads
`docs/vision/_core.md` and its own card in `docs/vision/` (see
`docs/vision/README.md`), which the Steward keeps current. If anything below or on
a card disagrees with `VISION.md`, stop and tell Blake.
Before starting work, read your batch in `docs/STEWARD_HANDOFF.md` (row, Messages and
`docs/batches/<ID>.md`). Blake starts each batch there by name.

This file adds only rules specific to this repository: the Quarto site that is the
suite's public home.

## What this repo is

- Quarto website deployed to GitHub Pages by `.github/workflows` on every push to `main`.
- **Pre-launch access** (Blake's decision on 2026-11-12, departing from VISION.md §6's landing-only rule):
  - `_quarto.yml` builds and deploys the whole site.
  - `index.qmd` is the landing page. It shows no navigation, only the dark-mode toggle.
  - Every other page is published but reachable only by URL. Its navbar links the whole site.
  - Every page except `index.qmd` loads `_includes/noindex.html` (robots `noindex`). The include sits in each top-level page's front matter and in `explorations/_metadata.yml` and `projects/_metadata.yml`. A new top-level page needs it too.
  - At launch: replace `index.qmd` with `home.qmd` and remove the noindex includes.
- **Themes:** `themes/` is the only place colours and fonts are set. Figures use the universal theme (Okabe-Ito), site pages use `themes/blueprint/`. Details load from `.claude/rules/themes.md` when you touch theme files.
- **No licence notice** anywhere until Blake chooses one (VISION.md §3).
- Third-party embeds stay for now, by Blake's decision on 2026-11-12: WaveDrom (with its lecture skin in `assets/wavedrom/`) and DigitalJS.
- Figures and tables use IEEE labelling: "Fig. 1", "TABLE I", numbered equations, and the IEEE CSL style in `_csl/`.
- Shared plotting and numerics live in `assets/js/figtools.js`, imported by OJS cells.

## Privacy

- Files matching `*_CV_*.pdf` contain a phone number and references' contact details.
  They are git-ignored. Never commit, publish or quote them.
- Never publish phone numbers, references' contacts, GPAs, or anyone's email
  besides what Blake has put on the site himself.
- Before every push to `main`, run `quarto run scripts/privacy-scan.js` and push only if it reports clean (Blake, 2026-12-10, reversing 2026-12-09). The security reviewer also runs the `privacy-scan` skill.

## Workflow

- Work on a branch. `main` deploys. Commit or push only when Blake asks.
  Exceptions (Blake, 2026-11-12): the Scribe commits documentation to `main`; the
  Steward commits VISION.md and `docs/STEWARD_HANDOFF.md` to `main`; builders commit
  their Status updates and Messages in this handoff file. Everything else on a
  builder's own branch needs Blake's go-ahead to merge.
- Batch detail files are in `docs/batches/<ID>.md`; the handoff keeps one row per batch.
- Role files are in `.claude/agents/`; per-area facts are in `docs/skills/` (a builder reads only
  the cards its batch names). `docs/WEEKLY.md` lists the checks done once a week, not every batch.
- **No screenshots, image analysis or image generation without Blake's prior approval**
  (Blake, 2026-12-09). If something needs eyes, ask Blake to look. When he approves a
  screenshot, a new Haiku agent at high effort analyses it. Check your render by tests,
  text and DOM instead.
- Each batch runs in its own worktree, one goal per agent. Start a fresh agent for new work.
- When you are using compact, focus on test output and code changes.
- **Running `quarto render` while a preview is running terminates the preview.**
  With `--no-watch-inputs`, a live preview can also re-render a page from stale
  state. Stop the preview, render, then restart it.
- Stop any preview before switching branches. A running preview can rewrite
  `.gitignore` and block the checkout.
- Shell: the default is Windows PowerShell 5.1. Redirected logs are UTF-16, and
  `2>&1` on native commands produces NativeCommandError noise.

### Render and validation cadence

Set by Blake on 2026-11-12 (see `DECISIONS.md`).

- Make all the edits first. Never render between individual file edits.
- **Small edits** (config, one file, a dependency): render once and report. Ask Blake
  before any screenshot.
- **Larger changes** (new pages, theme or structural work): render once the work
  is complete and fix what's broken. Ask Blake before any screenshot.
- Do full comparison checks (light and dark, equation numbering, references) only
  when a change touches the theme, fonts, maths or the build config, or when Blake asks.

## Documentation (Scribe)
Documentation in this repo is maintained by Scribe, a separate documentation agent.
- When you build or change a module, ship or update a minimal README stub: what it
  is, how to run it, its inputs and outputs. Scribe owns everything beyond that.
- Do not edit docs/ or CHANGELOG.md; Scribe does.
- Check docs/SCRIBE_TODO.md for items marked "Needs: Builder agent". Each includes
  a ready-to-paste prompt; do one only when Blake hands it to you.
- Keep docstrings accurate; Scribe generates API reference from them.

## Agent hand-backs (Blake, 2026-12-09)
- On every agent hand-back the Steward runs the `handback` skill: clear finished agents by default, keep one only if it is mid-task and needs something, and start a fresh agent for the next task.
