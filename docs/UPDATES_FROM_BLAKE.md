# Updates

## Description

This is the new update file from Blake. It will be edited live on the repo from now on, so Blake can give updates from work and home. It is structured as so:

1.  Startup Tasks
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

- 

## Features

-

## Other

-

## Triage

### Triaged 2026-12-17 (Proposed; awaiting Blake's go)

#### Workbench: BUG43 (Proposed): Workbench load colour, preview theme, symbol highlight padding; RAIL1 (Proposed): top rail regroup and FSM controls into main rail

- When loading the site: - This is still not orange, even though the output is once the site loads

![alt text](image.png)

- The preview schematics should match the site theme

![alt text](image-10.png)

- The highlighting is too small behind these. The symbols overlap the edge of the button highlighting. Make them have a little bit of room to breath.

![alt text](image-11.png)

- There are some inconsistencies in the top rail.
  - Group all icons by category
    - Open, New, Save, Etc. should all be by each other on the right side. Their should be an open and open project icon. I don't want textual buttons in this rail aside from the Figure title, status, frame selector, and export button.
    - The frame selector might be best on the left by the figure title.
    - Center the tools in the middle.
    - Apply this general scheme to all tools and workbenches.
  - Remove the 0x button. This is available as a tab now.

![alt text](image-12.png)

#### Engineering Requirements: ER8 (Proposed): results pane open, checker explained from the standard, collapsible sections, declutter

- The results pane should be open when the tool loads.
  - The checker should have everything as problem found until the ER is constructed to check each property.
    - We need these properties to be explained within the tool somewhere.
      - Use the standard as your source.
  - Make it so checker, flags, and to fix are minimizable section of the results pane.
    - Checker should be open by default.
- The main page is still very cluttered.
  - Adopt the new design language from UX1.
  - This should be fun and intuitive. Right now it is messy and confusing. Dispatch a UX Designer agent if you need help.

#### Interface Definition: IF5 (Proposed): second run with UX designer

- Same complaints as Engineering Requirements. This is progress, but not world-class at this point. Take another run at it. Let me know if you need a UX Designer agent or if you would like my input. Let's get our ideas aligned on this.

#### Phone Strip: Note only (hold, revisit later)

- I'm not sure what the "phone strip" is... If it's the elements picker on teh phone site, it is a good start. Not necessarily a finished product, but we can hold until we revisit.

#### FSM: RAIL1 (Proposed) plus UXREV2 (Proposed): sitewide old-style dropdown review

- seems to undo/redo fine.
- Controls are in their own top rail below the main rail, but the main rail is empty.
  - Move controls to the main top rail.
  - Conform to the design decisions made globally for the workbench and tools.

![alt text](image-13.png)

- This is not just in this tool, but there are the old style drop-downs scattered throughout the site.
  - Should we dispatch a ux review again to see what was missed in the redesign?

![alt text](image-14.png)

-

#### Block Diagram: BUG44 (Proposed): double instantiation of output

- There seems to be a double instantiation of the output here.
  - It almost looks like schematic editor was instantiated inside of itself.

![alt text](image-16.png)

#### Theme Selection: UX1i (Proposed): theme picker as an icon in the right navbar

- Awesome this is done, but terrible placement.
  - What if we made this an icon and put it in the right main nav bar by the github and light/dark icons?

![alt text](image-17.png)

### Triaged 2026-12-16 (all merged; see handoff)

#### BUG36 (Merged 2026-12-16): FSM labels and new-arc default input

- In the workbench tabs the m in Machine isn't capitalized.

- If a state already transitions on 1, the new arc should be a 0

#### BUG37 (Merged 2026-12-16): FSM Editor auto-rearranges to avoid crossings

- The FSM Editor should rearrange itself to avoid crossing arcs and states like this, while minimizing how much it changes what the user drew:\n
- ![](images/paste-2.png)

#### BUG35 (Merged 2026-12-16): Workbench tabs no longer cross-populate

#### BUG32 (Merged 2026-12-16, unproven): site light/dark slider only flips the canvas and top nav (BUG29 did not fix it)

#### Startup task, done 2026-12-16 (inbox process fixed in steward card, steward and updateplan skills, /thesteward)

#### BUG29 (Merged 2026-12-16): shell light/dark root cause incl. Timing Light Canvas; retire follower.js

- If you built this right, it should be one module that is reused for each tool, right?
- Shouldn't be terribly difficult to dispatch a low-effort haiku looking for the bug.

#### BUG30 (Merged 2026-12-16): State Machine tab left rail

#### BUG31 (Merged 2026-12-16): Simulator Run does nothing; README with instructions

#### TM7 (Merged 2026-12-16): Timing Diagram fit, look controls, steps naming

- Right now it is bigger than my view pane.

- This should happen dynamically, as the timing diagram is edited.
  - There appears to be a minimum size requirement for individual signals that is causing the diagram to overflow. We should be able to scale the entire diagram.
    - Make the minimum size so small that almost no one would ever even try, like 240xsomething
  -

- Help me decide and change sitewide.

- Look and Size don't need to be separate subsections. Roll into one.

- Put the size controls at the top.
  - Look controls
    - Every text field should have all of it's applicable fields following
      - Size
      - Color,
      - Etc

    - Numbering step edges starting at should default to 0 as the starting number

    - Number every should accept numbers smaller than 1 and greater than 0 as long as waveDROM has that funcitonality too.

    - DEfault text sizes:

    | Text              | Size |
    | ----------------- | ---- |
    | Title (top)       | 48   |
    | Title (bottom) 24 | 18   |
    | Arrow label       | 24   |
    | Tick label        | 18   |
    | Data Label        | 24   |
    | Line width        | 3    |

    : TABLE 1: Text Sizes
    - When an arrow is placed, the dotted line should start at the edge the arrow will go to.

- It feels awkward with it snapping tot he middle of the frame and tehn snapping to the edge on placement.

- Like all of our tools, we want this to feel like a pro tool with these code-able open-source tools embedded within.

- We don't need all the features of PowerPoint (this would be insane).
  - We do need all the essentials to be intuitive.

- A theme builder in the left rail could be cool.

- Create a report for me that shows the differences and cost/time of implementation of each.

#### FL2 (Merged 2026-12-16): Function Lab Truth Table + Cases in one tab

#### SV1 (Proposed, hold): refactor option in SystemVerilog tab

#### Already merged as BUG24 to BUG26 (Blake's earlier text)

- Make sure it is linked to the shcematic and other tools in the same way as the original. Remember that every tool int he workbench should populate every other one.

### Queued 2026-12-14 (review 2; dispatch on Blake's go)

### Approved 2026-12-14 (BUG4-8, PLAN1; combined function tool is named Function Lab)

#### Blake's text

- Tools like the simulator could swap which one is called (SPICE/Verilator/Yosys/Whatever) based on the current circuit elements.

- Add more options to the "layouts" section of the split mode selector.

- The right split window may need its own left rail.

![alt text](image-2.png)

- The steps must be minimized by default.
- These should be steps provided by the Boolean Solver tool.
  - It currently shows the steps using grid minimization.
  - It must show Algebraic steps.
    - Apply this to all of these tools.
- They currently overflow out of the window.
- All the stuff from timing diagram is appended to the bottom the tool in the workbench.
  - Unify these tools.
- The whole tool needs a revamp. Most of the controls need moved into the shell.
  - Especially copy/export controls that aren't just the TEx/MD copy and export buttons.
  - If this is already a SHELL batch that hasn't run, then disregard.
    - Otherwise, make it a batch.

![alt text](image-4.png)

```

```

- IF no function variable is provided, use F
  - Otherwise, use the provided variable.
- If expanding an expression will minimize steps, do that.
- If the same operation is performed multiple times in a row on different paris of variables, give substeps that are minimized by default. There should be an option when exporting to show substeps or not.
- Suggest any other ways that we could make this a more practical learning tool.

![alt text](image-6.png)

```
 - If this is in an upcoming batch, leave it for then.
      - Otherwise, schedule it.
```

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
- Later (Blake, 2026-12-11): split the .fe-\* chrome out of schematic-editor/editor.css into tools/shared/editor-shell.css when the next big sweeping job on the schematic editor runs. Tracked in docs/batches/SHELL1.md.
