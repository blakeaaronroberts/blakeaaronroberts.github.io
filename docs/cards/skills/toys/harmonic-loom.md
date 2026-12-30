---
id: skills/toys/harmonic-loom
kind: skill
owner: builder-toys
covers:
  - toys/harmonic-loom.qmd
  - assets/js/harmonic-loom.js
  - assets/js/harmonic-engine.js
  - assets/js/harmonic-surface.js
  - assets/css/harmonic-loom.css
needs: [skills/toys/protocol, skills/checks]
verified: 229276cf
---

# Harmonic Loom (Resonance Studio)

**What it is.** The audio instrument page titled Resonance Studio: Surface, Synth, Sequencer, Noise, Pad and Sampler tabs over a Web Audio engine, with a Speaker surface or Harmonic loom display. It can play notes from Conway's Life when "Enable Life music" is on.

**Architecture.** `harmonic-loom.qmd` is the markup; `harmonic-loom.js` wires the page; `harmonic-engine.js` pure sound maths (`midiFrequency`, `scheduleEnvelope`, `noiseSamples`, `stepDuration`); `harmonic-surface.js` (`surfaceDisplacement`, `spectrumBands`); `harmonic-loom.css`.

**Rules and gotchas.**
- Life music is off until the user enables it. The busiest of eight bands picks a C-major note; ties go leftmost; an empty world is silent; at most 12 notes per second.
- Accepts Life events only from its same-origin parent. Playbench's iframe needs `allow="autoplay"`.

**Tests.** `quarto run toys/test/run.js` (`harmonic-engine.test.js`)
