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

1. I moved the two tasks left in features to the triage section. You need to clean those up and make sure you are doing that every time you process this document. 
2. 

## Bugs

1. The tabs for Schematic Editor, Timing Diagram, Simulator, ETc. on the main workbench navbar look a littel fuzzy. 
   1. LEt's make the favicons just a hair bigger
   2. LEt's make it so the selected style doesn't have that fuzzy glow effect. SOmething more subtle would be nice. 
   3. In fact, it might be time to schedule a designer to come in. I'm not sure that I love this font. It fits the vibe, but it is very thin and almost pixelated looking in places. Something more modern with similar geometry might be nice. 
   4. Actually, when I zoom in quite a bit, the fuzziness goes away. I wonder if we are running all of this a little small and tearing pixels. Look into it. 
2. I'm still seeing a lot of strange behavior from the left pane in the workbench. I would like it so only one item can be selected at a time. Selecting another item should unhilight the icon and remove the selection from the pane. 
3. 

## Features

1.  I love the progress toward bringing that same shell on to the block diagram and FSM. They are not really functional, but I imagine that is expected at this point. 
    - I want to apply that same shell across the entire suite of tools. 
      - Every single tool should be able to be docked in a workbench (digital, analog, or system)
      - Every single tool should have an embeddable version with interfaces to other tools disconnected.
2. The block diagram tool shouldn't have a tab in the digital workbench. Maybe it's time to plan out these three different workbenches and make placeholders for them. 
   1. Within the workbench there should be a way to switch between circuits and systems. Circuits should have a subselector for digital or analog.
3. We still need all the edit options from teh legacy interface made available in the workbench timing diagram editor. Make sure that is in queue.
4.  I want the source code entry in the timing diagram editor to look like the systemverilog source code entry. Make code entry a sitewide class. Unify this. 
5.  I want an update on how far we are away from waveforms in the simulator. 

## Other

1.  

## Triage

Move items here when they are in progress. When completed, delete them from this file (the old text stays in git history).

Make the State Machine tool have it's own standalone tool page. It will need to have some sort of WYSIWYG editor. Since we are going to implement a WYSIWYG block diagram tool soon, it would be good to be thinking of the core of this as reusable. In fact, could the same core that the schematic editor uses be used for these? The FSM tool will need.
    - Build it on the schematic editor core.
    - Circles which have a pane on the left for filling in info, much like the table/port options in schematic editor.
      - State
      - Encoding
      - Value
      - Etc.
    - Arcs which automatically curve and can be attached to the circles.
      - They should dynamically move their attached positions based on the arrangement of the circles.
      - They should have an options pane as well to input their labels
    - Compatibility with both Moore and Mealy type diagrams.
    - Full compatibility with the rest of the suite
      - A complete FSM should be able to populate all the other tools the same way that they populate each other.
      - It should have SVG, PNG, and LaTeX outputs
    - It should generate the state encoding, state transition, and output tables below with all the usual export options.
    - It should have a way to export all of its artifacts together.
    - Take a moment and brainstorm some ideas for how to make this tool perfect. Ask me some questions to decide on any additional features.

2.  Block/Interface Definition Tool
    - This is a tool for students in Junior Design to use to design their system.
    - It should have options for
      - System-level block diagram with system-level interfaces
        - This is one block for the whole system with only interfaces that go to and from outside the system
      - Top-Level Architecture diagram with system and block-level interfaces
        - This is a tool that "opens up" or "zooms into" the system-level block.
          - It shows
            - all blocks in the system, labeled
            - all interfaces in the system labeled
      - Block-Level diagram
        - This is a single block in the system and only its interfaces.
      - Interface editor
        - You should be able to select a block and enter it's interfaces.
          - Interfaces are named with convention "from_to_type", where from is the block its coming from, "to" is the block its going to, and "type" is the type of interface.
            - Types are found in a document I can provide you later.
            - There should be an option to abbreviate or show full form of the interface labels
        - Once all block and interfaces are connected and populated, you should be able to "send to block diagram" like we can with a circuit in schematic editor.
3.  Engineering Requirement Tool
    - This is a tool for generating engineering requirements that meet IEEE's four properties of effective engineering requirements: Abstract, Traceable, Verifiable, Unambiguous (I think. Double check this.)
    - You should be able to select a type of engineering requirement and then fill in fields of your choosing. MAke this interactive and fun.
      - ER types are in a document I can provide to you elsewhere.
4.  Documentation Generator
    - This should be a tool that allows an outline to be built and then provides fields to enter or upload markdown.
    - It then compiles that markdown into a latex document.
    - I want a very rough draft of this for now. We will need to work together to refine this. I can show you some example documents.
5.  Embeddable tools
    - All tools need to be embeddable in an outside page. I'd like to post these on Canvas for students to use.
    - Perhaps we need to split workbench up into domains?
      - Digital workbench is instantiated with only digital logic tools.
        - Each of the sub-tools only show applicable portions instead of "circuit has no..." messages.
        - Perhaps there should be some sort of mode selector to allow for
          - Single module:
            - Combinational
            - Sequential
          - Multi-module:
            - This is probably something to save for later, but it would be nice to have a fully featured DL suite which allowed for larger projects.
              - Clearly there is a ceiling to this... Let's figure out what that is. Save that research for a later batch.
      - Analog workbench (Doesn't need developed until we are implementing SPICE simulations)
      - System Workbench is instantiated with all the system tools (ER, Block, Doc, Etc.)

<<<<<<< HEAD
- Startup task 8 (trim "do not" lists in the dispatch skill) is still open. Steward will finish it on the next dispatch pass.
- Later (Blake, 2026-12-09): add TikZ output to the whole site in one batch, once all the tools exist. Until then diagram LaTeX/Markdown stay image references.
- Owed to Blake: a concise report on why the Block Diagram's separate small model beats reusing the schematic model (BD1).
- The Block/Interface Definition tool will populate Block Diagram fields (`fillFields`); child-diagram link is a field only (flat in v1).
- PX1 decisions are in `docs/handoff-archive.md`.
- Startup 2026-12-10 (Steward): main at b91919a, no agents running. New and untriaged: Features 1 to 5 (FSM tool, Block/Interface Definition, Engineering Requirement tool, Documentation Generator, embeddable tools and domain workbenches). Bugs and Startup Tasks empty. Waiting on Blake to pick order.
=======
## Other

1.  

## Triage

Move items here when they are in progress. When completed, delete them from this file (the old text stays in git history).

>>>>>>> 0a63e70a99be5e6f0ea66371b0004ff8ec12c661
- Decision (Blake, 2026-12-10): extract a shared editor core from the schematic `app.js`, then rebuild the block editor on it (retire the separate `block-diagram` tool once it matches). FSM, Block/Interface Definition and later editor tools wait for that plan. Batch ID: EC1 (plan only first).
- Startup 2026-12-10 (Steward, resumed): no new notes. Features 1, 2, 5 built on `ec1`/`emb1`, both merged into session branch `claude/modest-pascal-p1c5x3` (bdad7eb, pushed); not on `main`. Features 3, 4 wait on Blake's documents. Render and browser checks owed on a Quarto machine.
- Startup 2026-12-10 (Steward, after /clear): branch claude/modest-pascal-p1c5x3 at 40b30e7, origin/main same. No agents running (16 worktrees idle). New: Startup Task 1 (apply docs/cards/PILOT_NOTES.md). Waiting on Blake: Startup 1 scope; Features 3 and 4 documents.
- Decision (Blake, 2026-12-10): Startup 1 = CARDS7: skills/report check in cards-check.js, advisory --diff line in steward routine, agent files point at cards for model, PreToolUse never-touch hook in .claude/settings.json, Scribe closes PILOT_NOTES.
- Startup 2026-12-10 (Steward, /thesteward built): main at cd2646e; no new inbox items. Startup 1 = CARDS7 (decided, not yet dispatched). Features 1, 2, 5 built; 3 and 4 wait on Blake documents. 24 worktrees idle, no agents running. Waiting on Blake: CARDS7 dispatch go-ahead; Features 3 and 4 documents.
- Startup 2026-12-10 (Steward, /thesteward): main at 3cd1d5b, 20 ahead of origin (unpushed). No agents running. CARDS7 done. ER and interface-type documents were delivered (docs/inbox/) and built as ER1-4, IF2, IF3. Only open Blake input: Documentation Generator example documents. Waiting on Blake: those examples; push of main.
- Decision (Blake, 2026-12-10): Feature 4 Documentation Generator, batch DG1 (Proposed). Template: docs/inbox/sys_doc_template.md plus design_doc_outlines.md. Per-class outlines are data Blake supplies; build system doc and block doc templates both (block doc inferred from system doc). Guidance prompts shown as hints, omitted from LaTeX, warn on unfilled. Autofill from Block Diagram, Interface and ER tools. Persistence: browser autosave plus project zip (no server). Output: one .tex plus figures zip.
<<<<<<< HEAD
=======
- Startup 2026-12-11 (Steward, /thesteward): main at 585fee8, in sync with origin. No agents running known (session list not checked; 6 idle worktrees plus ex1a/ex1b). No new inbox items (Startup 1 done as CARDS7). Waiting on Blake: per-class doc outlines, DG1 render check, slidePart fix go-ahead.
- Startup 2026-12-11 (Steward, /thesteward #2): main at 61bae3f, in sync with origin. Agents running: none found. New inbox items: none (Startup 1 done as CARDS7; Bugs and Other empty). Waiting on Blake: per-class doc outlines, SP2 slidePart/M2.7 export decision, figures.test.js fixture fix go-ahead, SCH2 review.
- Decision (Blake, 2026-12-11): Feature 1 FSM extended into FSM2 (plan first, Proposed): see docs/batches/FSM2.md. Not dispatched.
- Decision (Blake, 2026-12-11): Block/Interface restyle = SHELL1 (plan first, Proposed): docs/batches/SHELL1.md. Not dispatched.
- Decision (Blake, 2026-12-11): ER tool streamlined = ER6 (plan first, Proposed): docs/batches/ER6.md. Not dispatched.
- Decision (Blake, 2026-12-11): Doc Generator uses the current outline as default for all documents; stop waiting on per-class outlines. Later DG2: edit and add outlines.
- Decision (Blake, 2026-12-11): Feature 5 workbench domains settled in docs/batches/EMB1.md; Canvas test after SHELL1.
- Startup 2026-12-11 (Steward, /thesteward #3): main d4bf327, in sync with origin. Agents running: none. New inbox items: none (Startup 1 done as CARDS7). Waiting on Blake: ER6 D1 (IEEE 1233 vs 29148 names), dispatch order for SHELL1.1, ER6.1+, FSM2.1+, DG2.
- Later (Blake, 2026-12-11): split the .fe-* chrome out of schematic-editor/editor.css into tools/shared/editor-shell.css when the next big sweeping job on the schematic editor runs. Tracked in docs/batches/SHELL1.md.
- Startup 2026-12-11 (Steward, /thesteward #4): main a307980, 24 ahead of origin (unpushed). Agents running: none. New inbox items: none (Startup 1 done as CARDS7; Bugs, Other empty). Waiting on Blake: ER6 strings, render check, SHELL1.4/FSM2.6-2.7/ER6.6-6.7 dispatch order, DG2.3 after DG1 review, push of main.
- Decision (Blake, 2026-12-11): ER6, SHELL1 and FSM2 strings approved. FX8 (analyze spelling) merged; main pushed at c1656a3.
- Startup 2026-12-11 (Steward, /thesteward #5): main 091b4a0, in sync with origin. Agents running: none. New inbox items: none (script's 6 are old Features 1-5 and done Startup 1; Bugs, Other empty). Waiting on Blake: ER6 render check and strings, DG2.3 after DG1 review, SHELL1/FSM2/ER6 next-dispatch order.
>>>>>>> 0a63e70a99be5e6f0ea66371b0004ff8ec12c661
