# CARDS6

Status: CARDS6a done, at review stop. Branch `cards6a`, nothing committed. Scribe docs only.

Changed: all 14 role cards plus 2 sub-role cards (model, effort, paths, needs `skills/report`; Report paragraph removed), `skills/checks` (Report moved, stale-after), `skills/shared/{project-zip,figure-support,tool-interface}` (owner shared, parent), `skills/shared/sv-input` (parent), `DESIGN.md`, `_template.md`, MATRIX.
New: `skills/shared`, `skills/report`.

Fields for CARDS6b: `owner: shared`; `status: draft|approved` (default approved); `stale-after: YYYY-MM-DD`; role `model`, `effort`, `paths` (leading `!` excludes; `[]` allowed); `covers` files first. Rule: every role card except steward needs `skills/report`.
Unstated efforts were set to medium (steward, logic, sim, site, slides, toys, deck).
- CARDS6b (2026-12-10): cards-check.js and cards-matrix.js understand owner shared, status, stale-after, role fields, covers-directory rule, --diff mode; tests in scripts/test/cards.test.js. Awaiting review.
