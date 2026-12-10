# ER4

Status: dispatched 2026-12-10 (builder-site, sonnet, low), branch `er4`. Exports (Markdown, LaTeX longtable, CSV, JSON round trip) in tools/requirements/src/exports.js, plus the page index.qmd, navbar link, noindex include, README stub.

## Strings (unapproved)
- Page title: "Engineering Requirements"; intro: "Write engineering requirements, check them against four traits, and export the table."
- Nav label: "Requirements".
- Export trait marks: "met", "FAIL: <Trait, ...>", "n/a (refined, not checked)" (customer requirements).
- LaTeX note comment: "Needs \usepackage{longtable,array}. Caption prints as TABLE I."
- CSV/Markdown headers: ID, Kind, Requirement, Verification, Traits.
