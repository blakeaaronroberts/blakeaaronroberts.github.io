---
title: "Weekly routine"
doc-type: reference
updated: 2026-12-29
---

# Weekly routine

Things done every time that are cheaper once a week. Blake starts it by typing
`weekly`; the Steward runs it, the local runner does the commands. Results go
in Messages in five lines.

| Check | Why weekly, not per batch | Who |
|---|---|---|
| Full comparison: light and dark, maths and equation numbering, references, 1280 and 375 px, every tool and toy page | Per-batch screenshots cover only changed pages (CLAUDE.md cadence) | local runner |
| Branch and worktree sweep: delete branches merged into `main`, list unmerged ones with last commit date | Stale branches grew to 120 | Steward |
| Archive: move finished rows and Messages older than two weeks to `docs/handoff-archive.md`; keep the handoff under 50 KB | Every builder reads it | Steward |
| Size: warn Blake if `docs/STEWARD_HANDOFF.md` exceeds 20 KB | Every builder reads it | Steward |
| Reconcile batch row statuses against `main` | Rows went stale | Steward |
| Review `docs/dispatch-log.md` for recurring work; propose recipes (dispatch skill) | Recurring tasks get a small context and a fixed prompt | Steward |
| Review each `docs/vision/` card against VISION.md, the code layout and pinned tags | Cards must stay accurate and minimal | Steward |
| Card refresh: run `cards-check`, Steward writes a `Gameplan change:` line, Scribe runs `docs/recipes/card-refresh.md` after syncandclear | Cards must match the code and the plan | Steward, Scribe |
| Dependabot pull requests and pinned copies (`symbols`, `model`, marp) against their tags | Drift | Steward |
| Rebuild the all-docs viewer: pull all three repos, regenerate `docs.json`, republish the same artifact (`docs/viewer/README.md`) | The viewer reads `main`, so it goes stale | Scribe |
| Link check: `quarto run scripts/link-check.js` after a render (needs Lychee) | External links rot slowly | local runner |
| Browser checks: `scripts/browser/run.js` after a render | They need Chrome, so CI cannot run them | local runner |
| Reviewer run before a milestone (not weekly): security, engineer, code review, aesthetic, IP | Blake's call | Blake |

Still per batch, never skipped: tests. Screenshots only with Blake's prior
approval (`CLAUDE.md`, 2026-12-09).
