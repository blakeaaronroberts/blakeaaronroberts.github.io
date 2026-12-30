---
id: skills/toys/playbench
kind: skill
owner: builder-toys
covers:
  - toys/playbench.qmd
  - assets/js/playbench.js
needs: [skills/toys/protocol, skills/toys/conway, skills/checks]
verified: 229276cf
---

# Playbench

**What it is.** The example host for connected toys: Conway in one panel, Resonance Studio or Orbit Loom (switchable) in the other, each an iframe with `?embed=1`. Life drives the synth.

**Architecture.** `playbench.qmd` markup and layout; `playbench.js` listens for `message` events from the Life frame and forwards them to the selected toy.

**Rules and gotchas.**
- The host checks origin, source frame, protocol and every field (integers, `bands.length === 8`, population not above capacity) before forwarding.
- "Drive Orbit's multiplier" is a checkbox and off by default.
- Toy pages stay usable on their own; the host adds nothing they need.

**Tests.** `quarto run toys/test/run.js` (`toy-protocol.test.js`)
