# Simulator guide

Status: draft. Written from `tools/simulator/README.md` and `src/pane.js` (2026-12-18). Where this guide and the code disagree, the code wins.

The Simulator runs a circuit against a stimulus you set. It shows a terminal-style log, a stimulus grid, a waveform view and transport controls.

## Open it

- **In the Workbench:** the Simulator section (dock) of the Workbench page.
- **Alone:** the Simulator page at `tools/simulator/`. It is not in the site's Tools menu.

## Pick a circuit

- Choose one from **Circuit...** (the example list), or press **Open circuit** and pick a circuit `.json` file.
- An example brings its own stimulus. The page opens on the first example.
- If no circuit is loaded, the page says so. Pick one from the list or open a file.

## Set the stimulus

- The stimulus grid has one row per step and one column per input.
- Edit cells directly, or use a generator: **Clock**, **Hold**, or **Count** (with **Fill ... with ... period**).
- Each edit simulates the circuit again.
- **Start state and forces** sets the stored state of flip-flops and latches before step 0, and forces a net to a level over a range of steps. Only circuits with stored state show this.
- **Poke** adds a step that holds the inputs at the playhead with one input flipped.
- **Open scenario** and **Save scenario** load and save the stimulus.

## Run and step

| Control | What it does |
|---|---|
| **Run** | Plays the trace into the log. |
| **Pause** | Stops playback. |
| **Step** | Moves one instant forward. |
| **Back** | Moves one instant back. Nothing is re-run. |
| **Reset** | Returns to before the run (all signals `X`). |
| **Go to t** / **Go** | Moves the playhead to a time. |
| **Speed** | 1, 2, 5, 10 or 50 instants per second. |
| **Unit delays** | Runs with unit delays on. |

- **Breakpoints:** break on a signal, on any change, or on a set level. The list shows **None set.** when empty.
- **Filter** narrows the log. **Show element outputs** adds element outputs to it.
- **Undo** and **Redo** (Ctrl+Z, Ctrl+Y) undo scenario edits. Changing the circuit clears the history.

## Waveforms

- The waveform view has **Zoom in**, **Zoom out**, **Fit**, and pan and move controls.
- **Signals** chooses which signals show. Word signals (for example `sum[3:0]`) show as one line in the log.

## Copy and save output

The log and the stimulus grid can be copied or exported as text, LaTeX, Markdown, SVG or PNG. **Copy log**, **Copy report** (with or without the circuit), and **Save log** are the usual actions.

## Messages you may see

- "Nothing to run: no circuit is loaded." Pick a circuit first.
- "The circuit has no input ports." Add inputs in the Schematic Editor.
- "End of the run." The playhead reached the last instant.
- Some element types have no simulation model yet. The log names them.

## Limits

- The simulation engine is pinned and is not edited here. Elements without a model are listed as not simulated.
- The trace can be sent to the Timing Diagram after each good run, when the host supports it.
