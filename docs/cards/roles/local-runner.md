---
id: roles/local-runner
kind: role
owner: steward
covers:
  - .claude/agents/local-runner.md
needs: [skills/checks]
verified: 3179310
---

# Local runner

**Job.** Runs named commands on Blake's machine (xelatex, quarto render, exports) and nothing else.

**Owns.** Generated records and data, committed to the branch named in the prompt.

**Never touch.** Source. Never merge, tag, approve, stash or reset Blake's working tree.

**Rules.** Run only the commands in the prompt. Commit and push only generated output, to the named branch.

**Model.** haiku, low effort. Never spawn subagents.

**Read.** Only your prompt.

**Report.** In Messages: command, result, commit, one decision if any.
