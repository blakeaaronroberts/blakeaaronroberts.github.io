---
id: skills/shared/tool-interface
kind: skill
parent: skills/shared
owner: shared
covers:
  - tools/shared/src/tool.js
  - tools/shared/src/tools.js
  - tools/shared/src/embed.js
  - tools/shared/README.md
  - tools/shared/test/contract.test.js
  - tools/shared/test/boundary.test.js
  - _includes/embed.html
needs: [skills/checks]
verified: 229276cf
---

# Tool interface 1 and embed

**What it is.** The contract every tool's `src/index.js` offers, and the quick embed. A tool exports `meta` (id, formats read and written, options, `cannotShow` codes), `mount`, `load` returning `{ shown }` or `{ shown: false, code, message, detail }`, and `change` events with an `origin`, never echoing a load (`changes()`).

**Architecture.** `tool.js` helpers (`emitter`, `requireFormat`, `cannotShow`, `shown`). `tools.js` the suite's tool list, checked against the navbar Tools menu in `_quarto.yml` by `shell.test.js`. `embed.js` `startEmbed(id)` and `leaving(node)`; `_includes/embed.html` sets `html.ts-embed` before first paint; rules in `shell.css`. An embed posts `{ type: "tool-size", tool, height }` to its parent.

**Rules and gotchas.**
- A module imports only its own folder, `tools/shared/`, or another module's `src/index.js` (`boundary.test.js`).
- `?embed` hides chrome; it is not access control. Mark any control that opens another page with `leaving` or `data-leaves`.
- A new tool page loads `shell.css`, calls `startEmbed`, and is added to `tools.js` and the Tools menu. Procedure: `docs/HOW_TO_add_a_tool.md`.
- Pages read the address bar and pass `params`.

**Tests.** `quarto run tools/shared/test/run.js`
