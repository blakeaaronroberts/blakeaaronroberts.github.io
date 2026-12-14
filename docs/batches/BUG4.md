# BUG4: Workbench shell: domain selector, merged workbenches, Draw/Analyze removal, split mode, number-systems and embed buttons, FSM tab.

Status: approved 2026-12-14. Role: builder-editor.

## Request (Blake, 2026-12-14)
- The navigation bar with the tabs for each tool is too crowded with the new circuits/systems digital/analog selector stuff.
  - Figure out a better place to put this selector.
    - Does it need this many options to be visible at all times?
    - It may need to be on this tab bar, but does it need to be so big?
  - I don't think we need separate sequential and combinational workbenches. 
    - The tools already detect if they are usable with the current circuit and disable themselves.
    - Let's continue down this line. Perhaps we don't even need a digital/analog workbench. 
      - Tools like the simulator could swap which one is called (SPICE/Verilator/Yosys/Whatever) based on the current circuit elements. 
  - Get rid of the "Draw" and "Analyze" buttons.
    - Keep a fully-featured split mode selector. Ensure that when in split mode, alll left rail controls are preserved. 
      - Add more options to the "layouts" section of the split mode selector.
      - The right split window may need its own left rail.
  - Pressing the number systems button the upper rail does this:   
![alt text](../image-2.png)

  - The embed code button does this:
   ![alt text](../image-3.png)

  - Get rid of the "Open in FSM Editor" button. This should be available as a tab.

## Decisions (Blake, 2026-12-14)
- One Workbench: drop digital/analog and combinational/sequential; tools disable themselves; the simulator picks its engine from the circuit's parts.
