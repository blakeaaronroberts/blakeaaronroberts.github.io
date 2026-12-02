---
title: "Recipe: model release and site re-pin"
doc-type: recipe
approved: Blake, 2026-12-02
---

# Model release and site re-pin

**Who:** Steward (release), `builder-sim` or `builder-editor` (re-pin). **Context:**
`docs/vision/_core.md`, the role's card, `docs/HOW_TO_update_a_pinned_copy.md`,
`MODEL_PIN.json`, the batch row. Nothing else.

**Release (Steward, after Blake approves the circuit-model branch):**
1. In the clean worktree: `git fetch`; confirm the branch fast-forwards `origin/main`.
2. `git push origin <branch>:main`; create an annotated tag `model-vX.Y.Z` on the branch head; push it.
3. Fast-forward Blake's own checkout, remove the worktree, delete the merged branch.
4. Log the tag in the handoff row and Messages.

**Re-pin (builder, one session):**
1. Run `tools/shared/scripts/copy-model.js` for the new tag; read what changed in `sim/`, `sv/`, `test/model`.
2. Fix every consumer of changed shapes (for example `outputPins`, word pins `name_0`, mixed-width refusals).
3. Re-run the simulator examples; update only what the new rules refuse, with a note.
4. Checks card; privacy scan; `sri.js --check`; one render; one screenshot.

**Brief template (builder):** "Re-pin the site's model copy to `model-vX.Y.Z` (release notes: <from DECISIONS/Messages>). Fix consumers and examples; list anything refused. Worktree `<path>` branch `<id>`. Stop at review; eight lines."
Model sonnet, effort medium.
