# NAVVER

Status: in review (branch navver).

Intent: show a site version label so Blake can tell when a push has landed.

Blake decisions (2026-12-23):
- Label = short commit hash + date, "3f2a9c1 · 12-23", stamped at build by the deploy workflow.
- Also a small label on the landing page; no navigation added there.
- Plain text, styled by themes tokens only.

Built: `scripts/version-stamp.js` (post-render) replaces `__SITE_VERSION__` in `_site` HTML from git, "dev" if git missing. Navbar item left of GitHub icon in `_quarto.yml`; landing `<p>` in `index.qmd`; `.site-version` in `custom.scss`. Tests: `scripts/test/version-stamp.test.js` (and `--site` after render), wired into publish.yml.
