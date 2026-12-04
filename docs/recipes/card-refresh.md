---
title: "Recipe: weekly card refresh"
doc-type: recipe
updated: 2026-12-04
---

# Recipe: weekly card refresh (Scribe, sonnet/low)

Inputs: the `Gameplan change:` line in Messages (`docs/STEWARD_HANDOFF.md`),
`quarto run scripts/cards-check.js` output.

1. Run cards-check. For each flagged card (covered file changed after `verified`):
   read the diff since `verified`, update the card's facts, set `verified` to the
   current commit.
2. For each area in the Gameplan change line with no card, add one from
   `docs/cards/_template.md` (250-word cap, depth 3).
3. Retire cards for removed modules; fix dead links.
4. Run `quarto run scripts/cards-matrix.js`, then `cards-check.js` (must be clean),
   then the privacy scan. Commit docs to main.
5. Report in three lines: refreshed, added, retired.
Weekly routine row: see `docs/WEEKLY.md`.
