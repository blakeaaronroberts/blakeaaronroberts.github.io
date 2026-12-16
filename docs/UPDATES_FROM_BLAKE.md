# Updates

## Description

This is the new update file from Blake. It will be edited live on the repo from now on, so Blake can give updates from work and home. It is structured as so:

1. Startup Tasks
    - This section are tasks that should be done right away. They relate to workflow management, so they should be taken into account before performing any routine tasks, upcoming batches, action items int his document, etc.
2.  Bugs
    - This is a section where I describe bugs I find while using the site. They must be moved to top priority and remedied immediately.
3.  Features
    - This is section where I describe new features that I would like implemented. These should be triaged into the current gameplan/workflow in a strategic position. If there is a later batch that they fit best with, put them there.
4.  Other
    - This is a section for miscellaneous items. They don't necessarily have specific priority. They should be placed into the workflow in the most convenient possible place.

## Startup Tasks

- 

## Bugs

- (Triaged 2026-12-16 as BUG24 + BUG25, approved) The State Machine tab in the digital workbench looks like it's still the original one. 
  - Replace this with the new tool FSM Editor. 
    - Make sure it is linked to the shcematic and other tools in the same way as the original. Remember that every tool int he workbench should populate every other one. 
- Move Solver and Number Systems and Slides tabs to the end of hte list of tabs. 
- There is still a ... export button on the tab bar, but export controls are/should be in each tool and/or in the main export button on the top rail. 
  - Get rid of the ... button
- Slides in the digital workbench should be the new slide tool. 
- Interface DEfinition tool is still showing a weird block diagram thing in the workbench.
  - This should be the new tool.
  - The left rail buttons do nothing
- Block Diagram in the workbench seems to be off screen at the top
  - Bring the editor into the main pane
- Doc Generator in the workbench is nothing
  - It should be the new tool.

## Features

- 

## Other

- 

## Triage

### Triaged 2026-12-16 (Proposed; Blake's go needed)


### Queued 2026-12-14 (review 2; dispatch on Blake's go)



### Approved 2026-12-14 (BUG4-8, PLAN1; combined function tool is named Function Lab)


#### Blake's text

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
![alt text](image-2.png)

  - The embed code button does this:
   ![alt text](image-3.png)

  - Get rid of the "Open in FSM Editor" button. This should be available as a tab.
  - Truth Table, Circuit Analyzer, and K-map are all too closely related to be independent tools. 
    - Let's unify these and rename the combination. 
    - Suggest names.
    - All these tools must provide steps from canonical to minimal forms. 
        - The steps must be minimized by default. 
        - These should be steps provided by the Boolean Solver tool.
          - It currently shows the steps using grid minimization.
          - It must show Algebraic steps. 
            - Apply this to all of these tools. 
    - When an expression is too large to fit into the div, it must wrap. 
      - They currently overflow out of the window. 
  - Truth Table
    - The version in the workbench and the standalone tool are not the same.
      - All the stuff from timing diagram is appended to the bottom the tool in the workbench. 
        - Unify these tools.
      
      - The whole tool needs a revamp. Most of the controls need moved into the shell. 
        - Especially copy/export controls that aren't just the TEx/MD copy and export buttons. 
        - If this is already a SHELL batch that hasn't run, then disregard. 
          - Otherwise, make it a batch. 
  - K-map
    - The copy/export controls currently look like this  
![alt text](image-4.png)

    - These must be moved anyway, but be aware that this bug is there if you're going to reuse code. 
  - Boolean Solver
    - MAke sure you are showing the funciton variable in the steps like F=ABC+AB
      - IF no function variable is provided, use F
        - Otherwise, use the provided variable. 
    - I'd like to minimize the steps taken without skipping anything.
      - If expanding an expression will minimize steps, do that. 
      - If the same operation is performed multiple times in a row on different paris of variables, give substeps that are minimized by default. There should be an option when exporting to show substeps or not. 
      - Suggest any other ways that we could make this a more practical learning tool. 
  - Number Systems
    - The new left rail controls are not clear.  
![alt text](image-6.png)

     - If this is in an upcoming batch, leave it for then. 
          - Otherwise, schedule it. 
  - Start a planning session for this, but I will give you a short description of the main ideas below. 
  - Overall design flow
    - Project Definition
      - Students start the design process with customer requirements (CRs) and a general project concept. 
        - They synthesize those CRs into engineering requirement (ERs).
          - The ER tool should allow for more dynamic construction of these. 
            - I like the current setup that enforces a measure and unit.
              - I want it to be more freeform and less like a form they fill out. They should be able to add components of ERs to the editor using a WYSIWYG like editor. 
                - Suggest what these components are. 
            - The Checker should have sections that clearly say what is being checked by the site and what the student should check themselves. 
        - Once they have all their ERs linked to CRs and approved, they move onto the first design phase. 
    - Design Details and Validation
      - Note that all interfaces must have at least three properties.
      - System-level interfaces
        - These are the itnerfaces and that go from_outside_type or outside_to_type
        - These are syntehsized directly from the ERs.
          - Linking them to ERs like the ERs are linked to CRs would be good. 
        - Interfaces are the directed edges in our block diagram. 
          - Each edge (arrow) needs to have a linked interface definition. 
          - These interface definitions are the chosen properties and their validation. To remind you: (use the original phrasing)
            - Value
            - Why is this value what it is?
              - Typically enforced by an ER, another block, or this block components.
            - How do you know your deisgn will meet this value?
              - Validated by calculation, simulation, and/or datasheets
      - Once the system-level interfaces are defined they move onto top-level architecture
        - This is the main block diagram of the system showing all blocks and interfaces
          - Blocks all have interfaces to other blocks and/or outside. 
        - In each class there are different number of required blocks.
      - Once the top-level architecture is drafted, students begin work on idividual blocks at a schematic level to satisfy the necessary interfaces. 
      - Each block has its own validation of all interfaces and properties. 
      - Once design details and validation are complete, they build the block.
      - Verification must be rigorously performed to show the block meets its properties. 
      - Once all blocks are verified, the students perform system integration, bringing the whole system together. 
      - The last step is system verificatio which verifies the ERs, since all interfaces were verified in block verifications. 
  - I want you to make sure that all the connectivity is there and that the tools aren't overlapping.
    - Currently the interface definition tool loads a block editor. This is incorrect. 
      - The interface definition tool should look more like the ER tool.
  - Let's run a planning session on these tools to make sure we are on the same page. 
  - All text on diagrams should be centered by default.
  - The backgrounds should be dotted like the schematic.
  - The arc drawing should feel more like drawing wires in schematic editor. 
    - These don't feel like the same core currently. Unify.
  - This is looking pretty good so far, but I want to keep an eye on the student import of markdown and export of latex, let's make sure to keep this felxible and modular. 
  - This needs to feel more like the rest of the site. It is too bare bones. I want more WYSIWYG with access to the source .md underenath more manual edits. 

#### Log


Move items here when they are in progress. When completed, delete them from this file (the old text stays in git history).

- Decision (Blake, 2026-12-11): Doc Generator uses the current outline as default for all documents; stop waiting on per-class outlines. Later DG2: edit and add outlines.
- Later (Blake, 2026-12-11): split the .fe-* chrome out of schematic-editor/editor.css into tools/shared/editor-shell.css when the next big sweeping job on the schematic editor runs. Tracked in docs/batches/SHELL1.md.
- Startup 2026-12-13 (Steward, /thesteward): main 64d574f, in sync with origin. Agents running: none found. New inbox items: Startup 1 (triage cleanup) done; Bugs, Features, Other empty. Waiting on Blake: SHELL2.1-2.5 (R3), DG1 review, E1/E2, L2 authored pages.
- Startup 2026-12-13 (Steward, /thesteward): main 4e1dfc9, 4 ahead of origin. Agents running: none. New inbox items: none. Waiting on Blake: push, STR1 step 1 dispatch, finished worktree removal.
- Startup 2026-12-13 (Steward, /thesteward): main 3e76e86, in sync with origin. Agents running: none. New inbox items: none. Waiting on Blake: STR1 steps 5/8 dispatch, E1 and e2-3 branches, finished worktree removal.
- Startup 2026-12-13 (Steward, /thesteward): main 645c99c, in sync with origin. Agents running: none. New inbox items: none. Waiting on Blake: next dispatch, finished worktree removal.
- Startup 2026-12-14 (Steward, /thesteward): main 774a921, in sync with origin. Agents running: none. New inbox items: Bugs (7 proposed groups above). Approved: BUG4-8, PLAN1; name Function Lab.
- Startup 2026-12-14 (Steward, /thesteward): main ca60c1b, in sync with origin. Agents running: none. New inbox items: none. Waiting on Blake: BUG12-19 dispatch.
- Startup 2026-12-15 (Steward, /thesteward): main cdb73e9, in sync with origin. Agents running: none. New inbox items: none. Waiting on Blake: efficiency review dispatch, BUG13/BUG18/BUG19 dispatch, REV1 and SCRIBE1 go after live-site look.
- Startup 2026-12-16 (Steward, /thesteward): main 305f21c9, in sync with origin. Agents running: none. New inbox items: 4 (3 startup, 1 bug). Waiting on Blake: BUG18f/h redispatch, error check, BUG23, BUG13/BUG19 dispatch, REV1/SCRIBE1.
- Startup 2026-12-16 (Steward, /thesteward): main 53f463f0, in sync with origin. Agents running: none. New inbox items: none. Waiting on Blake: BUG18f/h, BUG13/BUG19 dispatch, REV1/SCRIBE1; stray codex worktree (aftercurrent).
- Startup 2026-12-16 (Steward, /thesteward): main 161b4a47, in sync with origin. Agents running: none. New inbox items: none (BUG24/25/26 already merged, awaiting Blake's look). Waiting on Blake: browser look at Workbench fixes, BUG13/BUG19 dispatch, REV1/SCRIBE1; stray codex worktree (aftercurrent).
- Review 2026-12-16 (Blake): Workbench tools in the right places; Block Diagram tab not functional (BUG27). FSM tab auto-populates from the circuit (BUG28). No "send to" buttons anywhere; the suite routes (BUG28). Rename "Digital" to "Circuits" in the Workbench (BUG28). All UI strings approved. codex/aftercurrent deleted (fully merged). Run all remaining BUG batches (BUG18 open-nav, BUG13 ZIP roles, stale scenarios, wbtabs null-tab test) before docs review.
