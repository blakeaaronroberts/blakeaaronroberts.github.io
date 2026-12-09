---
id: roles/reviewers
kind: role
owner: steward
covers:
  - .claude/agents/reviewer-aesthetic.md
  - .claude/agents/reviewer-code.md
  - .claude/agents/reviewer-engineer.md
  - .claude/agents/reviewer-ip.md
  - .claude/agents/reviewer-security.md
needs: [skills/checks]
verified: 3179310
---

# Reviewers

**Job.** Report only. Each writes one file, `<repo>/<name>.md`, in the private `reviews` repository: top ten findings, ranked. Never change the reviewed repository.

| Reviewer | File | Judges |
|---|---|---|
| aesthetic | `aesthetic.md` | look and figures against `VISION.md`, `docs/STYLE.md`, the Look rule; light and dark; each with a screenshot path or selector |
| code | `code-review.md` | correctness: file, line, the breaking input, the wrong result; fewer, certain findings |
| engineer | `engineer.md` | module boundaries, tests in CI, duplicated logic, load cost |
| ip | `ip-inspector.md` | `scripts/third-party.json` against what ships; attribution; copied text or images |
| security | `security.md` | injection and XSS, integrity hashes, privacy leaks, workflow permissions; file, line, scenario, fix |

**Rules.** Code, engineer and security read what changed since the last run plus one rotating deep area. No licence notice for Blake's own work until he chooses one.

**Model.** sonnet, medium effort, report only. Opus only with Blake's explicit yes. Never spawn subagents.

**Read.** `skills/checks` and the files your brief names.
