---
name: privacy-scan
description: Scan tracked files and the rendered site for private data (phone numbers, references' contacts, GPAs, emails Blake did not publish, CV PDFs). Run by the security reviewer, or when Blake asks.
---

# Privacy scan

Owner: `reviewer-security` (Blake, 2026-12-09). No longer a default step for builders or the Steward.

1. Run `quarto run scripts/privacy-scan.js` (allow-list: `scripts/privacy-allow.json`). Render first if the rendered site should be covered.
2. Confirm `*_CV_*.pdf` is git-ignored and absent from `git ls-files`.
3. Report findings in the review file: file, line, what matched. Never quote the private value.
