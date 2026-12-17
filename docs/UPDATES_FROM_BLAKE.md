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


#### Startup Tasks - UX2 (whole-site look, urgency high) and INFOHUB (fold-in, urgency medium)

I'd like you to do some up front planning:

### Whole Site \[urgency=high\]

I think the vision I'm seeing is that aesthetically these tools should be somewhere between VS Code/Brave Browser **technical** and Markdown editor **intuitive** and **elegant** with a _crafted_ feel.

#### Design Inspiration

- **Technical**
  - VS Code
  - Brave Browser
  - Figma
  - Blender
- **Intuitive elegance**
  - Obsidian
  - Typora
  - Bear
  - MarkText
- _Crafted_
  - Things 3
  - Linear

I know we've done a couple of UX revisions lately, but I think this could be relatively cheap. Let's get this to the front of the line.

### InfoHub (Working Title) \[urgency=medium\]

I have Codex authoring a new tool independent of the site, but I think it could be folded in quite nicely. Go take a look at /infohub and get acquainted with the project.

What I'm thinking is InfoHub remains a standalone tool, but is deployed within the site as a sort of backend manager and authoring platform for me. It shall

- Show every .md and .qmd file in the entire site in it's file explorer.
- Allow me to edit, author, and publish from the tool.
- Be hidden from users.
  - We could have an instantiation that is using the users session as its explorer just for people to see it, but we would need to be absolutely certain that no malicious injection is possible.
- Integrate any other possible features from it's current plan that I am not thinking of.
  - Suggest possible integrations if you see them.

Don't do a full code review, but see if you can tell from the documentation if there will be any compatibility issues up-front that we need to take into consideration as the projects develop independently.

#### Bugs - BUG45

### We seem to have broken something:

![alt text](image-21.png)

- Circuits/Systems selector needs to come back
  - Modules need to be divided into their separate workbenches again.
- Put the theme icon inbetween the github and light/dark slider icons
- The left rail and pane are missing, but this gives me some inspiration.
  - It actually looks very clean loading like this.
  - Can we make the left rail slide down after a button is pressed?
    - Maybe a little wrench?
  - The rail should be attached and emerge from the top rail.
    - The panes that the rail brings up should be floating
      - They should have the ability to resize, dock, and close.
      - They should be moveable by the user.
        - Let's give as much control of this wokrspace over as we can to the user.
- None of the tabs link to anything, so I think it's basically broken, but thsi was good for us. It gave us mroe design ideas. Mistakes are ok if we learn from them.

### This happens about every third load:

![alt text](image-18.png)

Is there something we can do to optimize loading the symbol pack so we avoid this?

Things to note:

- It seems to always happen on a register file.
- It does not happen on the same one every time.

### The schematics are still not respecting the theme:

![alt text](image-19.png)

### The elements selector looks bad at minimum size:

![alt text](image-20.png)

- I would like it to instantiate at minimum size, so let's figure out a way to make these subs electors look nice.
  - Maybe having less text and using more of a structural menu rather than just text?
- The keep open and dock right buttons are too big.
  - They should be icons.
  - Maybe a lock and an arrow.

#### Features - SYS1 (Systems tools, high) and TOYS-UX (toys, none)

### Toys \[urgency=none\]

All of the toys need updates to bring them up to standards with the new UX changes. This is not urgent at all, but should be on the to-do list.

### Systems Tools \[urgency=high\]

These are going to be student-facing, so I want them to be polished. Make no mistakes.

#### Engineering Requirements

This is one of the tools that should lean more heavily on the markdown editor style intuitive elegance design language.

- Center the content.
- Remove borders on fields and drop downs
- Space things out
- I want it to appear floating in the page with floating controls like /infohub
  - Could this tool eventually be infohub under the hood?
    - Make a note to have a planning session about that.

#### Interface Definition

I'd like this to have a similar starting point and design as the engineering requirement tool. Refer to it for structure and design language.


#### Workbench: BUG43 (Proposed): Workbench load colour, preview theme, symbol highlight padding; RAIL1 (Proposed): top rail regroup and FSM controls into main rail

![alt text](image.png)

![alt text](image-10.png)

![alt text](image-11.png)

- Group all icons by category
  - Open, New, Save, Etc. should all be by each other on the right side. Their should be an open and open project icon. I don't want textual buttons in this rail aside from the Figure title, status, frame selector, and export button.
  - The frame selector might be best on the left by the figure title.
  - Center the tools in the middle.
  - Apply this general scheme to all tools and workbenches.
- Remove the 0x button. This is available as a tab now.

![alt text](image-12.png)

#### Engineering Requirements: ER8 (Proposed): results pane open, checker explained from the standard, collapsible sections, declutter

- The checker should have everything as problem found until the ER is constructed to check each property.
  - We need these properties to be explained within the tool somewhere.
    - Use the standard as your source.
- Make it so checker, flags, and to fix are minimizable section of the results pane.
  - Checker should be open by default.
- Adopt the new design language from UX1.
- This should be fun and intuitive. Right now it is messy and confusing. Dispatch a UX Designer agent if you need help.

#### Interface Definition: IF5 (Proposed): second run with UX designer

#### Phone Strip: Note only (hold, revisit later)

#### FSM: RAIL1 (Proposed) plus UXREV2 (Proposed): sitewide old-style dropdown review

- Move controls to the main top rail.
- Conform to the design decisions made globally for the workbench and tools.

![alt text](image-13.png)

- Should we dispatch a ux review again to see what was missed in the redesign?

![alt text](image-14.png)


#### Block Diagram: BUG44 (Proposed): double instantiation of output

- It almost looks like schematic editor was instantiated inside of itself.

![alt text](image-16.png)

#### Theme Selection: UX1i (Proposed): theme picker as an icon in the right navbar

- What if we made this an icon and put it in the right main nav bar by the github and light/dark icons?

![alt text](image-17.png)

### Triaged 2026-12-16 (all merged; see handoff)

#### BUG36 (Merged 2026-12-16): FSM labels and new-arc default input

#### BUG37 (Merged 2026-12-16): FSM Editor auto-rearranges to avoid crossings

#### BUG35 (Merged 2026-12-16): Workbench tabs no longer cross-populate

#### BUG32 (Merged 2026-12-16, unproven): site light/dark slider only flips the canvas and top nav (BUG29 did not fix it)

#### Startup task, done 2026-12-16 (inbox process fixed in steward card, steward and updateplan skills, /thesteward)

#### BUG29 (Merged 2026-12-16): shell light/dark root cause incl. Timing Light Canvas; retire follower.js

#### BUG30 (Merged 2026-12-16): State Machine tab left rail

#### BUG31 (Merged 2026-12-16): Simulator Run does nothing; README with instructions

#### TM7 (Merged 2026-12-16): Timing Diagram fit, look controls, steps naming

- There appears to be a minimum size requirement for individual signals that is causing the diagram to overflow. We should be able to scale the entire diagram.
  - Make the minimum size so small that almost no one would ever even try, like 240xsomething
-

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

- We do need all the essentials to be intuitive.

#### FL2 (Merged 2026-12-16): Function Lab Truth Table + Cases in one tab

#### SV1 (Proposed, hold): refactor option in SystemVerilog tab

#### Already merged as BUG24 to BUG26 (Blake's earlier text)

### Queued 2026-12-14 (review 2; dispatch on Blake's go)

### Approved 2026-12-14 (BUG4-8, PLAN1; combined function tool is named Function Lab)

#### Blake's text

![alt text](image-2.png)

- It currently shows the steps using grid minimization.
- It must show Algebraic steps.
  - Apply this to all of these tools.
- Unify these tools.
- Especially copy/export controls that aren't just the TEx/MD copy and export buttons.
- If this is already a SHELL batch that hasn't run, then disregard.
  - Otherwise, make it a batch.

![alt text](image-4.png)

```

```

- Otherwise, use the provided variable.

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
