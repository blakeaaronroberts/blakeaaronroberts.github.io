---
id: skills/shared/project-zip
kind: skill
parent: skills/shared
owner: shared
covers:
  - tools/shared/src/project.js
  - tools/shared/src/zip-read.js
  - tools/shared/src/zip-write.js
  - docs/PROJECT_FORMAT.md
needs: [skills/checks]
verified: 2420a0e
---

# Project ZIP

**What it is.** A project is one ZIP: `project.json` (format `project/0.1`, files with role, size, SHA-256) then the
listed files. Full description: `docs/PROJECT_FORMAT.md`.

**Architecture.** `project.js`: `buildProject`, `openProject`, `checkProject`, `ROLES`, `STORAGE_KEYS`, `NEVER_EXPORTED`.
`zip-read.js`: `readZip`, `ZIP_LIMITS`, `nameKey`, `unsafeNameReason`. `zip-write.js`: `zipStore` (stored entries only).
All DOM-free, no storage access, no import from a tool.

**Rules and gotchas.**
- Compare names with `nameKey` (NFC, lower case), never raw.
- `derived` files are never read back. An unknown role is skipped and named, not silent.
- Never write a clock, machine name or local path. `author` and `date` only if typed.
- Read only the keys in `STORAGE_KEYS`; never sweep storage; never export `NEVER_EXPORTED`.
- Text from a file (names, reasons) is shown with `textContent`, never as HTML.
- `openProject` never throws for a bad file; read `problems`.
- Same input, same bytes: keep file order fixed.

**Tests.** `quarto run tools/shared/test/run.js` (`project.test.js`, `project-names.test.js`; fixture
`test/fixtures/archiver-project.zip`).
