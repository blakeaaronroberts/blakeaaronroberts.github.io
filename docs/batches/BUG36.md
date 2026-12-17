# BUG36 + BUG37 (FSM Editor)
Blake's text (verbatim, from docs/UPDATES_FROM_BLAKE.md Triage):
- BUG36: In the workbench tabs the m in Machine isn't capitalized. If a state already transitions on 1, the new arc should be a 0.
- BUG37: The FSM Editor should rearrange itself to avoid crossing arcs and states, while minimizing how much it changes what the user drew (image: images/paste-2.png, not to be analysed without Blake's approval).
Role: builder-editor, card skills/fsm-editor/editor. Branch bug36 from origin/main.
