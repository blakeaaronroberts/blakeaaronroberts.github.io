# UX1: Site overhaul plan (plan only)

Status: approved 2026-12-17; role ux-designer. Source: [docs/sys_wb_review.md](../sys_wb_review.md) section "Aesthetic" (Blake's text, verbatim there).

Plan a site overhaul: remove borders and depth; elegant, intuitive, professional; modern design principles, not trends or generic AI look; themeable (eventually each visitor picks a theme); mostly a reskin of existing architecture, minor architecture changes only for high return. Output: proposals/ux1-site-overhaul.md with token plan, per-surface changes and a batch breakdown, Blake approves before any build.

## Decisions (Blake, 2026-12-17)
Plan approved (proposals/ux1-site-overhaul.md). Radius 4/8/12; Inter + Plex Mono (values only); launch themes Blueprint, Okabe-Ito, graphite; figure tables and third-party embeds out of scope; UX1b before UX1g. Builds: UX1a first (batch UX1A).

- Blake 2026-12-17: UX1f also covers a small always-visible Undo/Redo/Open strip under 600 px in the Workbench (SHELL3 hides the rail there).

- UX1g + phone strip built on branch ux1g (2026-12-17): palettes, tokens.css, linter, picker, strip; shared tests green. Site wiring (include, navbar mount) pending.
