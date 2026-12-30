---
id: skills/toys/protocol
kind: skill
owner: builder-toys
covers:
  - toys/README.md
  - toys/_metadata.yml
  - assets/js/toy-embed.js
  - assets/js/toy-protocol.js
  - assets/css/loom-info.css
  - toys/test/toy-protocol.test.js
needs: [skills/checks]
verified: 229276cf
---

# Toys: shared rules and the toybench protocol

**What it is.** The rules every toy page follows, and the `toybench-v1` message protocol by which a host page drives toys in same-origin iframes. Toys are a side project and the place the site's look is tested.

**Architecture.** `toy-embed.js` starts the page frame (`--ui-top`) and, with `?embed=1`, hides navigation and follows the parent's colour scheme. `toy-protocol.js` `TOY_PROTOCOL`, `lifeBands`, `lifeNote`. `loom-info.css` the Info dialog. `_metadata.yml` adds `noindex` and `frame.css`.

**Rules and gotchas.**
- Roles only; `--fig-*` for canvases. Canvases sized to CSS bounds times `devicePixelRatio`, redrawn on the `resize` event Quarto's toggle fires.
- Controls collapsible, hairline style. No new dependency without a recorded licence.
- Messages: accept only from the same-origin parent or child frame, validate every field. `life:generation` carries generation, population, capacity and eight `bands`; Still Point takes `still-point:impulse` (x, y in 0 to 1) and sends `still-point:change`.
- No storage or server carries messages.

**Tests.** `quarto run toys/test/run.js`
