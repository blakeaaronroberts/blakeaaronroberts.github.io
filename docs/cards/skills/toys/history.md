---
id: skills/toys/history
kind: skill
owner: builder-toys
covers:
  - toys/history.qmd
needs: [skills/toys/conway, skills/toys/protocol, skills/checks]
verified: 229276cf
---

# Simulation History

**What it is.** A page that lists the changes Conway recorded in this browser tab's session, with paging. An empty session says "No simulations in this session."

**Architecture.** All in `history.qmd`: it reads the `sessionStorage` key Conway writes (`historyKey` in the page script) and renders the records with `textContent`. Dark canvas roles `--history-*` map to `--fig-dark-*`, and to `--fig-*` in light mode.

**Rules and gotchas.**
- The record shape is Conway's; if `conway.qmd` changes its history record or key, change both pages together.
- Data stays in the tab (`sessionStorage`); nothing is stored or sent elsewhere.
- IBM Plex Mono is named in the page's CSS; fonts otherwise come from `themes/`.
- Roles only; no literal colours.

**Tests.** None of its own (inline script). Check by render and screenshot.
