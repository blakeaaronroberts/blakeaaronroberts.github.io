---
name: updateplan
description: Read docs/UPDATES_FROM_BLAKE.md fresh, triage new items (Startup Tasks, Bugs, Features, Other), move them to Triage, propose batches, and log the result. Use when Blake says /updateplan or has just edited the updates file.
---

# Update plan

Steward procedure. Blake edits the file live, so never trust an earlier read.

1. **Read now.** Read `docs/UPDATES_FROM_BLAKE.md` in full, even if read earlier this session. If the repo may have changed, `git pull origin main` first (stash only local edits if blocked; never discard Blake's changes).
2. **Find new items.** An item is new if it sits in Startup Tasks, Bugs, Features or Other (non-empty, not already described in Triage). Ignore empty numbered stubs.
3. **Triage in order:** Startup Tasks (outrank everything, including queued batches), Bugs (top priority), Features (place in the gameplan next to the batch they fit; `docs/STEWARD_HANDOFF.md` and `docs/GAMEPLAN.md`), Other (most convenient slot).
4. **Move, don't copy.** Cut each triaged item's verbatim text out of its section and paste it into Triage under `### Triaged <date>: <batch ID> (Proposed)`. Leave the source section as an empty `- ` stub, so anything left in Startup Tasks, Bugs, Features or Other is untriaged by definition. Never delete Blake's text before it is in Triage.
5. **Bundle before proposing (Blake, 2026-12-18).** Merge same-role, same-area items into one batch for one agent, up to about 5 to 8 items or roughly 60K tokens. Propose it as numbered steps within one batch, each step ending "stop and report"; split a bundle only by difficulty or when it exceeds the budget, never one batch per screen. Different roles or unrelated areas stay separate batches.
6. **Propose, don't launch.** Each item becomes a proposed batch (ID, one-line scope, role from `docs/cards/MATRIX.md`). Ask Blake through `AskUserQuestion` to approve, change or hold each. Dispatch only via the `dispatch` skill after a yes.
7. **No log line.** Write nothing else into the file (Blake, 2026-12-16). The batch IDs in the Triage headings are the record.
8. **Report** in `steward-update` format (at most 6 lines). If nothing is new, say "No new items" and stop.

Do not edit `VISION.md`. Commit the updates file only if Blake asks or the Steward's own rules allow it; run the privacy scan before any push.
