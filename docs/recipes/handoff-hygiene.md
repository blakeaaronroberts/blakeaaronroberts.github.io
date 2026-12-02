---
title: "Recipe: handoff and branch hygiene (weekly)"
doc-type: recipe
approved: Blake, 2026-12-02
---

# Handoff and branch hygiene

**Who:** Steward, when Blake types `weekly`. **Context:** `docs/WEEKLY.md`, the handoff,
`docs/dispatch-log.md`.

1. Sync every repository (site, circuit-model, manimations, reviews): `fetch --prune`, fast-forward `main`.
2. Delete local branches merged into `origin/main` and worktrees that are clean; archive any dirty tree to an `archive/dirty-<repo>-<date>` branch first; tag, then delete, stale unmerged branches Blake approves.
3. Delete merged remote branches on the site repository only with Blake's yes.
4. Archive finished rows and Messages older than two weeks; keep the handoff under 50 KB; reconcile row statuses against `main`.
5. Check pinned copies (`symbols`, `model`, marp) against their tags; list Dependabot pull requests.
6. Review `docs/dispatch-log.md` and each `docs/vision/` card; propose recipes or card changes.
7. Report in five lines.
