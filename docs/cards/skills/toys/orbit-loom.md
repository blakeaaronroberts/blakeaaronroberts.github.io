---
id: skills/toys/orbit-loom
kind: skill
owner: builder-toys
covers:
  - toys/orbit-loom.qmd
  - assets/css/loom-info.css
needs: [skills/toys/protocol, skills/checks]
verified: 229276cf
---

# Orbit Loom

**What it is.** A loom toy whose page shows an equation of the form `i × m mod N` (for example `i × 2.40 mod 144`) as an SVG (`#loomSvg`, fixed viewBox), with controls and an Info dialog. Embedded in Playbench, its base multiplier can follow Conway's population.

**Architecture.** Page, style and script are in `orbit-loom.qmd`; the Info dialog style is `assets/css/loom-info.css`. `--loom-*` properties map to `--fig-dark-*` and, in light mode, to `--fig-*`.

**Rules and gotchas.**
- Accepts `life:generation` only from its same-origin parent, only with `protocol: "toybench-v1"`. Orbit Loom itself maps population linearly to the multiplier on receiving the message: `0.25 + 31.75 * population / capacity`, so 0.25 at zero to 32 at full capacity.
- Controls are collapsible; the SVG scales through its viewBox.
- Roles only.
- Inline script, so no unit tests; verify by render and screenshot.

**Tests.** `quarto run toys/test/run.js` (protocol only)
