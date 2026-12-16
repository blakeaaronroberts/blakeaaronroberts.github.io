# BUG26: Workbench: Slides gets the Workbench circuit/timing; Interface tool reads the Workbench's diagram key.

Status: approved 2026-12-16, dispatched. Role: builder-editor.

## Request (Blake, 2026-12-14 rule: every tool in the workbench populates every other one)
- Slides tab: attach the Workbench circuit and timing on tab show (BUG24b report: the Slides tool has no circuit feed).
- Interface tool in the Workbench reads the diagram from the host-prefixed key `figure-editor/block-diagram/source` (BUG25 report: it reads the bare key, so block pickers stay empty). Needs a `sourceStorage` option.
