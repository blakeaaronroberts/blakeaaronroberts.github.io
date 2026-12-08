# Gameplan

Updated 2026-12-08. The Steward rewrites this at every syncandclear. Detail: [STEWARD_HANDOFF.md](STEWARD_HANDOFF.md).

**Big picture:** one connected suite of logic and circuit tools whose every output can go straight into lectures.

## Where we are

- **Live:** timing diagram changes (TM1; TM2: title/tick controls under Look, tick labels over grid lines); Copy/Export buttons with a Markdown/TeX switch (EX1).
- **Running:** TM3, half and quarter cycle changes, WaveDrom compatible.

## Next

1. EX1: you try the buttons and approve their wording.
2. E2.5: shared design language for the editors.
3. NB2: project name in the title; drop the Figure pane.
4. EX1C: Copy/Export in the simulator.
5. EX1D: Copy/Export in Slides.

## Later

- **Export formats:** Markdown/TeX for typed inputs (EX1E); every output in every format, including real diagram code.
- **Design:** E2.6 to E2.9.
- **Slides:** M2.3 to M2.7.
- **Analysis:** FSM generator for sequential circuits.

## Known issues

- Ten browser scenarios fail (a builder reported the same on `main` without EX1).
- Buttons not checked in dark mode or at phone width.
- Collapsed sections are left out of exports.
