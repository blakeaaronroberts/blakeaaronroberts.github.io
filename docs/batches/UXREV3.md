# UXREV3: UX bug sweep after UX1/UX2

Status: Reports done 2026-12-18 (../reviews/site/aesthetic.md, code.md). Fix batches pending Blake.

Goal: find systematic bugs in the new UX sitewide without screenshots. Role: reviewer-aesthetic (Haiku, medium), report-only.

Decisions (Blake): reviewer sweep first; Blake adds one-line notes in docs/UPDATES_FROM_BLAKE.md for what only eyes catch; Steward bundles both into fix batches by role and area.

Scope: DOM, CSS and browser-scenario checks of every tool and the Workbench: inconsistent controls, missing hover/focus/disabled/error states, old-style elements (native selects, title= tooltips), layout at phone, tablet and desktop widths, duplicated components, tokens bypassed (hard-coded colours, radii, spacing). Compare against docs/ux spec v2 and docs/ux/UX_ER8_IF5_RAIL1_UXREV2.md.

Output: a ranked list (area, file, one-line fix, owner role) in docs/ux/UXREV3.md, at most 40 lines. No screenshots; ask Blake before any.
