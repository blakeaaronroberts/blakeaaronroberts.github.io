---
title: "Card tree pilot: notes"
doc-type: reference
updated: 2026-12-04
---

# Pilot notes (CARDS0)

## Words per card (whole file, frontmatter included; cap 250)

| Card | Words |
|---|---|
| roles/builder-editor | 234 |
| roles/builder-editor/schematic | 136 |
| roles/builder-editor/workbench | 151 |
| skills/checks | 193 |
| skills/shared/project-zip | 174 |
| skills/workbench/export-window | 233 |
| skills/schematic/architecture | 211 |
| skills/slides/deck-export | 200 |

All under the cap. Two are near it (role card, export window), so one more fact each means a split. For comparison the
sources were `docs/skills/checks.md` 531, `docs/vision/editor.md` 186 plus the agent file, `docs/skills/workbench-ui.md` 151.

## Hard to place

- **Slide deck export** spans two roles' paths: `slidedeck.js` is the editor's, `bundle.js` and `layout.js` are the
  slides builder's. One skill with `owner: builder-slides` covers both; the editor reads it but may not edit Slides files.
- **Project ZIP** is shared code with no owner role. Owner set to `steward`; both builders may read it, neither edits it.
- **Export window** facts live in `docs/batches/PX1.4.md` as a status log, not as rules. I kept only what stays true
  (tree equals ZIP, focus, author default). Batch history is not card material.
- **Schematic architecture** has about 45 modules; the card names groups, not every file. A full list would break the cap.
- **Checks** has a dated browser baseline (fnbuild, flaky scenarios). Dated facts go stale; they need a `verified` rule or
  a home outside the card.
- `docs/vision/editor.md` rules (look, Undo steps) are role rules, so they went to the role card; the skills hold only
  mechanics.

## What the template lacks

- **Area cards.** `parent: skills/<area>` points at a card that does not exist, so `skills/shared/...` cards omit
  `parent`. Either add area cards (`skills/shared.md`) or make `parent` optional for a top-level area folder in the check.
- **Role frontmatter.** Roles need fields skills do not: `model`, `effort`, `never-touch`. They are in prose now; a checker
  cannot read them. The agent file (`.claude/agents/builder-editor.md`) duplicates model and read list.
- **`owner` for shared code** has no value that fits. Proposed: `shared` or `steward`.
- **`covers` granularity.** A directory is allowed (`tools/schematic-editor/src`) but then `verified` goes stale on every
  commit. Prefer files; need a rule for "directory" covers.
- **Draft or approved state** for cards that mention unapproved strings.
- **A stale-fact marker** for dated numbers (test counts, baselines).
- **Never-touch is not machine-checkable** against a diff. A `paths:` list in role frontmatter would let a hook check it.
- **Matrix columns** need roles that have no card yet (builder-slides); the generator should tolerate them or say so.
- **Report format** is repeated in every role card. Make it one skill (`skills/report`) that roles list in `needs`.
- `verified` is the main-branch commit at writing time (e1e18b5), not a per-file check; the checker must compare each
  covered file's last commit against it.
