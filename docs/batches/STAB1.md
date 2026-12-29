# STAB1: browser tests for rails, flyouts, toolbars and navigation

Blake, 2026-12-29: the new navigation rails, flyouts and toolbars are broken after the UI redesign. Stabilise means every tool loads, navigates and exports.

Decisions:
- Playwright tests, written from Blake's bug reports in `docs/UPDATES_FROM_BLAKE.md`.
- Screenshot comparison against approved pictures.
- axe-core checks (Blake: yes).
- Build on the existing browser checks. The builder runs them before any merge; the publish workflow does not run them.
- To save usage, read only pass or fail; open an image only when a test fails.

Steps:
1. Write the list of checks to `docs/batches/STAB1-checks.md` (tool, check, source bug). Commit and STOP: Blake reviews it once.
2. Only after he approves: ask before downloading Playwright, its browser or axe-core; then write the tests.
3. Capture baseline pictures for Blake to approve.
