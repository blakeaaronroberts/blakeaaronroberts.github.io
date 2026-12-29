# Adder flagship (`tools/logic/adder-flagship`)

One full adder used two ways: four copies side by side (a four-bit ripple-carry adder), or one copy used again on every clock (a serial adder, as a state machine). Draft. The page `index.qmd` shows both side by side; it is unlisted (noindex).

## Files (`examples/`)

| File | Format | What it is |
|---|---|---|
| `full-adder.json` | `circuit/0.2` | The full adder: the Schematic Editor's sample `full-adder-levels.json` without its drawn levels |
| `ripple-carry-adder-4.json` | `circuit/0.4` | FA3 to FA0, four instances of the module `full_adder`. Inputs `A3..A0`, `B3..B0`, `Cin`; outputs `S3..S0`, `Cout`; nets `C1` to `C3` are the carries between bits |
| `serial-adder.fsm.json` | `fsm/0.1` | Two states, `Carry0` and `Carry1`; inputs `A`, `B`; output `S` |
| `serial-adder.fsm-layout.json` | `fsm-layout/0.2` | Side file for that machine: state positions, and corners that take the outer self-loop of each state around the inner loop's label |

The circuits open in the Schematic Editor and the machine opens in the FSM Editor. The FSM Editor reads the side file only from a project ZIP, where it is named `fsm-layout.json` beside `fsm.json`. Opening `serial-adder.fsm.json` alone uses the automatic layout, which draws a line through two labels. A page reads both with `readAny(machineText, sideText)` from `tools/fsm-editor/src/index.js`.

## Using the serial adder

- Give the bits of A and B least significant bit first, one pair per clock.
- It is a Mealy machine: read `S` before the clock edge, while that pair of bits is on the inputs. After the edge the state is the new carry.
- Four clocks give four sum bits. The carry out is the state that is left, not one of those bits.
- A fifth clock with A = B = 0 puts the carry out on `S` and returns the machine to `Carry0`, ready for the next addition. Without it, a carry left over is added into the next sum. The machine has no reset input; `Carry0` is its start state.
- A carry in of 1 means starting in `Carry1`.

## Limits

The ripple-carry adder has nine inputs. The circuit analyzer makes truth tables for at most eight, so it gives none for `S3` and `Cout`; the simulator runs the whole circuit.

## Build and test

- `quarto run tools/logic/adder-flagship/scripts/build.js` writes the four files. Run it after the Schematic Editor's sample changes; a test fails until you do.
- `quarto run tools/logic/adder-flagship/test/run.js` checks all 512 inputs of the ripple-carry adder and of the serial adder against integer addition, and runs the page's own script with a stand-in for the browser.
