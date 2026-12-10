---
id: skills/<area>/<name>
kind: skill
parent: skills/<area>   # omit for a top-level card

owner: builder-<role>   # or `shared`
status: approved         # draft | approved
# stale-after: YYYY-MM-DD  # only if dated numbers; mark them "(as of <date>)"
covers:
  - <path>   # files; a directory only for a whole tool folder, say why
needs: [skills/checks]
verified: <commit>
---

# <Name>

**What it is.** Two sentences.

**Architecture.** `path`: what it holds.

**Rules and gotchas.**
- ...

**Tests.** `quarto run <dir>/test/run.js`

<!-- Role cards also carry: model, effort, paths: [...] and `needs` includes skills/report. -->
