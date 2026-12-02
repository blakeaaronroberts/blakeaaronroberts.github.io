---
title: "Recipe: merge a reviewed branch"
doc-type: recipe
approved: Blake, 2026-12-02
---

# Merge a reviewed branch

**Who:** Steward, after Blake says "merge" for a named branch. **Context:** the
batch row and `docs/skills/checks.md`.

1. `git fetch`; pull `main` fast-forward only.
2. `git merge --no-edit <branch>`; resolve nothing by guessing: if it conflicts, stop and report.
3. `quarto run scripts/privacy-scan.js`; run the suites the branch touched plus `tools/shared`.
4. Fix nothing in the merge; failures go back to the builder or to Blake.
5. `git push origin main`; remove the worktree and delete the local branch (a folder locked by a running server is reported, not forced).
6. Set the handoff row (Done or Merged, strings unapproved); push. Do not poll Pages; report the push.
7. Report in one line: merged commit, suites passed, anything not checked (for example 375 px).

New on-screen strings stay unapproved; new pages stay unlisted `noindex`.
