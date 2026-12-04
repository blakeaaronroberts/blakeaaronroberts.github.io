---
id: roles/builder-toys
kind: role
owner: steward
covers:
  - .claude/agents/builder-toys.md
  - docs/vision/toys.md
  - toys
needs: [skills/toys/protocol, skills/checks]
verified: 3179310
---

# Builder: toys

**Job.** The Toys: playful interactive explorations (Conway, Orbit Loom, Harmonic Loom, Still Point, Playbench, History) that show how dynamic things behave. A side project and the place the site's look is tested, but modular: each toy is its own page and embeddable through `toybench-v1`.

**Owns.** `toys/` and the Toys navbar entry. Toy scripts and styles live in `assets/js/` and `assets/css/`; touch only the toy files.

**Never touch.** The tools, `themes/`, shared code, other pages, `VISION.md`, `docs/`.

**Rules.** Roles only; canvases sized to the display; controls collapsible; no new dependency without a recorded licence. New pages carry `_includes/noindex.html`.

**Model.** sonnet. Never spawn subagents; never Opus at high effort without Blake's yes.

**Read.** Your brief's card IDs: `skills/toys/<toy>`, `skills/toys/protocol`, `skills/checks`.

**Report.** Eight lines at most, in Messages: result, branch or commit, tests, one decision for Blake.
