# FE1

Status: ready for review (fe1). Root cause SAVES1: mount read globalThis.localStorage unguarded and threw with storage blocked; now guarded. FE-DESTROY: shared lifetime() + destroy() on Figure Editor, Schematic Editor and Timing. Was: dispatched 2026-12-10 (builder-editor, sonnet, low), branch `fe1`. Bundles FE-DESTROY (Figure Editor mount() has no destroy(), leaks 12 listeners) and SAVES1 (browser scenario `saves` fails, also on main: timed out waiting for window.figureEditor; scenario D with storage blocked).
