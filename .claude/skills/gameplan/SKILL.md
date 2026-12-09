---
name: gameplan
description: Short gameplan for Blake. Lists running and upcoming batches (ID, one-line purpose) and the bigger picture. Use when Blake asks for the plan, what's next, or the roadmap.
---

# Gameplan format

Source: `docs/STEWARD_HANDOFF.md` rows and `docs/UPDATES_FROM_BLAKE.md`. Follow `steward-update` rules (terse, no questions in text).

Output exactly:

```
Big picture: <one sentence: where the suite is heading>
Running: ID (purpose), ID (purpose)
Next (in order):
- ID: purpose (≤10 words)
...
Later / floating: ID, ID (grouped by theme)
Needs you: <only if a decision is pending, via AskUserQuestion; otherwise omit>
```

Rules: max 8 "Next" lines; group the rest by theme; no status history, no test counts, no file paths. Order by Blake's priorities: bugs, then integration, then simulator depth, then the rest.
