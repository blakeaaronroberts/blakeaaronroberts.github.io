---
id: skills/specimen/components
kind: skill
owner: steward
covers:
  - tools/specimen/index.qmd
  - tools/shared/ui.css
  - tools/shared/shell.css
  - tools/shared/frame.css
  - tools/shared/src/frame.js
  - tools/shared/src/icons.js
  - tools/shared/src/range.js
needs: [skills/checks]
verified: 229276cf
---

# Component specimen and UI kit

**What it is.** `tools/specimen/` is a page that shows every shared control in each state, light and dark, beside a live frame. The controls come from `tools/shared/ui.css`; the page adds only its own layout.

**Architecture.** `ui.css` the components and `--ui-*` tokens; `shell.css` the tool shell and `html.ts-embed` rules; `frame.css` and `src/frame.js` publish the navbar height as `--ui-top`; `src/icons.js` 16-unit line icons in currentColor; `src/range.js` the fader fill (`--p`).

**Rules and gotchas.**
- Roles and tokens only, never a colour. Square corners, hairlines.
- A full-window page sits at `top: var(--ui-top, var(--ui-navbar))`; nothing else measures the navbar.
- Logic tools, number systems and the SystemVerilog panel use these components and tokens (E2.4); `logic.css` and `svinput.css` hold only their own layout.
- A new control gets a specimen entry.
- Requirement controls (kind card, trait meter, badge, anatomy; SP1) sit on the page and load `tools/requirements/src/requirements.css`.
- The page is `noindex` like every non-landing page.

**Tests.** `quarto run tools/shared/test/run.js` (`icons`, `range`, `frame`)
