---
id: skills/toys/still-point
kind: skill
owner: builder-toys
covers:
  - toys/still-point.qmd
  - assets/js/still-point.js
  - assets/js/still-point-field.js
  - assets/css/still-point.css
needs: [skills/toys/protocol, skills/checks]
verified: 229276cf
---

# Still Point

**What it is.** An interactive wave field: touch or click to disturb it; Pause, Clear, Sound and Info controls; arrow keys and Space work. It also takes impulses from a same-origin parent.

**Architecture.** `still-point.qmd` markup and canvas; `still-point.js` the page; `still-point-field.js` pure field model (`createField`, `disturb`, `stepField`, `sampleField`, `clearField`); `still-point.css`.

**Rules and gotchas.**
- Accepts `still-point:impulse` with `x`, `y` normalized to 0 to 1, only from its same-origin parent; sends `still-point:change` for impulses, pause, resume and clear.
- Sound is off until the user turns it on.
- Keyboard use must stay complete: the canvas is a focusable application region with a live status line.

**Tests.** `quarto run toys/test/run.js` (`still-point.test.js`)
