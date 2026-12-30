---
id: skills/shared/output-actions
kind: skill
owner: builder-editor
covers:
  - tools/shared/src/output-actions.js
needs: [skills/checks]
verified: 229276cf
---

# Output actions

One small, low-profile toolbar beside a generated output. Copy is one click in the format the TeX/MD switch shows (key `fe-copy-format`, the same on every tool); Export offers SVG and PNG, or what `exports` lists. Inputs are resolved from the current output stage when the person opens an action, so intermediate results remain current. Buttons use shared line icons, have accessible names, and work by keyboard. Format conversion is supplied by the owning tool; do not invent or approximate figure data.

**Tests.** `quarto run tools/shared/test/run.js`; each owning tool's test command.
