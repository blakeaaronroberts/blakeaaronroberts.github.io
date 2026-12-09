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

1.  From now on, I am going to run you in project mode. This will allow us to use threads for individual agents and tasks, and minimize context usage. Make a note of that if it is relevant to you. If you are agnostic to it, disregard.
2.  Review our model/skill matrix and make sure that they meet these general guidelines:

+------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------+------------+--------------------------------------------------------------------------+
| Builder Task                                                                                                                                                                                                                             | Model      | Effort                                                                   |
+==========================================================================================================================================================================================================================================+============+==========================================================================+
| Summaries, reformatting, documentation, field extraction, short rewrites, high-volume, speed sensitive, medium difficulty logical reasoning, simple coding tasks, context compaction, database queries, etc.                             | **Haiku**  | **Low:** Default                                                         |
|                                                                                                                                                                                                                                          |            |                                                                          |
|                                                                                                                                                                                                                                          |            | **Medium:** Routine tasks and rewrites                                   |
|                                                                                                                                                                                                                                          |            |                                                                          |
|                                                                                                                                                                                                                                          |            | **High:** Generating new content                                         |
+------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------+------------+--------------------------------------------------------------------------+
| Writing, editing, research, analysis, coding, most ops workflows.                                                                                                                                                                        | **Sonnet** | **Low:** Default                                                         |
|                                                                                                                                                                                                                                          |            |                                                                          |
|                                                                                                                                                                                                                                          |            | **Medium:** Analysis, research                                           |
|                                                                                                                                                                                                                                          |            |                                                                          |
|                                                                                                                                                                                                                                          |            | **High:** Only when lower efforts are not achieving results efficiently. |
+------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------+------------+--------------------------------------------------------------------------+
| Multi-step architecture, deep analysis over large messy inputs, tasks with many simultaneous constraints. The problem must be well-defined, but complex to dispatch Opus. Explicit approval from Blake must be granted to dispatch Opus. | **Opus**   | **Low:** Default                                                         |
|                                                                                                                                                                                                                                          |            |                                                                          |
|                                                                                                                                                                                                                                          |            | **Medium:** Only when low effort is not achieving results efficiently.   |
+------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------+------------+--------------------------------------------------------------------------+

: Model Selection

2.  Set a message cap for builder agents.
    - Run each agent around a single goal: draft this sequence, review this spec, research this candidate. When that goal is done, stop. Open a new agent when the work changes.
    - Syncandclear routine:
      - Around message 10–15 → send: *“Give me a concise recap with decisions and open items.”*

      - Around message 15–20 → send: *“Summarize this entire conversation into a tight context block for a new chat.”* Then syncandclear the agent and paste that block into a new thread as your first message.
3.  Disable connectors when you're not using them.
    - Enabled connectors add overhead. Disable any you are not going to use that turn.
4.  Make sure output length is defined for every builder role.
    - The lengths should be only as long as that agent needs for its role.
    - Skills may have an output length override if they require more.
5.  Insert this, or something similar, into the output definitions for each role: "Respond like a caveman. No intro. No praise. No filler. Short sentences. Only essential words. Skip articles when possible. Give an answer, not an explanation unless asked."
6.  Structure prompts cleanly.
    - Make sure every prompt to a builder contains:
      - **Goal:** One sentence. *“Write a follow-up to a candidate who went dark after the onsite.”*
      - **Inputs:** Only what’s relevant — not the full thread.
      - **Constraints:** Length, tone, must-include / must-avoid.
      - **Format:** Email, bullets, table, code.
7.  Stop using images for visual tasks.
    - If something needs eyes on it, ask me to look at it.
    - Do not take screenshots without prior approval.
    - Do not allow agents to take screenshots without approval from me.
    - No not allow any image generation to occur without prior approval.
    - If approval is given to take a screenshot or analyze an image, a new agent should be dispatched as Haiku high effort to do the analysis of the image.
8.  Look over all of our system prompts and project instructions.
    - Keep instructions focused and specific. Remove examples that illustrate the same point. Cut the "do not" lists — Claude follows positive instructions better than negative ones anyway. A tight 500-token system prompt that covers the essentials.
9.  Disallow long conversations with agents
    - Start fresh conversations for new topics rather than continuing old ones.
    - Trim or summarize old messages rather than sending the entire history every time.
10. Run /clear between tasks
11. Make sure all CLAUDE.md files are under 200 lines
12. Use as few MCP servers as possible and strongly prefer CLI tools
13. Add a line in CLAUDE.md that says : "When you are using compact, focus on test output and code changes.
14. Use path-scoped rules for instructions that apply only to certain files; they load on demand alongside matching files.
15. Implement preprocess hooks.
    - A **PreToolUse** hook can filter command output before it ever reaches the context. The docs' example: instead of Claude reading a 10,000-line log to find errors, a hook greps for `ERROR` and returns only matching lines - tens of thousands of tokens become a few hundred.
      - **Preserve the exit status.** A pipeline's exit code is its last command's, so `cmd | grep | head` would report success whenever `grep` and `head` succeed - even when the tests themselves failed. That is how Claude ends up believing broken tests are green. The script above saves the original exit code (`s=$?`) and exits with it, so a failing run still looks like a failure. (Verified locally: failing tests exit 1, a crash with no matching output still exits 134.)
      - **Keep the full output reachable.** `grep -A 5` and `head -100` can cut a stack trace's root cause, and merging stderr into the filter (`2>&1`) drops any error text that does not match the pattern - compiler errors in an unusual format, OOM crashes, "Aborted". The script writes the complete output to a temp file and prints its path, so Claude can read the full log when the filtered view is not enough.
      - **Only simple commands get filtered.** The pattern's argument part rejects `|`, `;`, `&`, `$`, backticks and other shell metacharacters, so anything complex (pipelines, command substitution) runs exactly as written instead of being mangled by the rewrite.
      - **Filtering is lossy by design.** Treat the filtered view as a first look. For security-sensitive output (dependency audits, secret scanners), do not filter at all - a hidden warning is worse than a big context.
    - Similarly, see if there is anywhere in our workflow that long context could be replaced with a short script. If you can't use a tool, we can make our own. Just ask me before you go this route.
16. Be specific in prompts. "fix the login bug" sends Claude exploring; "login fails after session timeout - check the auth flow in src/auth/, especially token refresh, and write a failing test first" goes straight to the files that matter. Specific prompts mean fewer exploratory file reads.
17. Dispatch agents into their own worktrees.
18. Our number one goal in all of this is to trim irrelevant context.
19. 

## Bugs

1.  The light and dark modes are not working correctly in the timing diagram. Let's inspect the whole site.
2.  There are issues with the controls in the left sidebar. They get stuck sometimes navigating back and forth.
3.  Updating the steps in the diagram editor doesn't update the steps in the edit view. This is causing issues where the signals can't be edited past the value set in edit view. These should be a shared variable.

## Features

1.  Make the State Machine tool have it's own standalone tool page. It will need to have some sort of WYSIWYG editor. Since we are going to implement a WYSIWYG block diagram tool soon, it would be good to be thinking of the core of this as reusable. In fact, could the same core that the schematic editor uses be used for these? The FSM tool will need.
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
2.  Timing Diagram
    - I would like the EDIT and DIAGRAM tabs to be fully merged and unified in both he tools page and the workbench.
      - The DIAGRAM view is the final editor.
        - It must have all the features of the original edit view.
        - Expand on the controls given already with all the controls in the original EDIT view.
    - The truth table tab should be removed.
      - This should be fully integrated with the function tool.
      - Any controls here that are missing in function should be placed in function.
    - Can we move the diagram and source tabs up one level to the same bar as the frame and export controls? Make sure they fit aesthetically when you move them. They might need icons.
3.  Block Diagram tool
    - I would like to start work on a block diagramming tool. It should be extremely basic for now.
      - Build it on the schematic editor core.
      - WYSIWYG editor based on schematic editor.
      - Blocks
        - Basic shapes
          - Square
          - Circle
          - Triangle
          - Etc.
        - Label fields populated in sidebar or by separate block/interface definition tool (not started yet, just make sure this is modular for something to populate these later)
          - Give all the same label options as schematic editor gives for elements.
        - Resizable
          - Option for scaling just one or all blocks together.
      - Edges
        - Directed with options for one arrow on either side or arrows on both sides.
        - Labels fields populated in sidebar or by separate block/interface definition tool (not started yet, just make sure this is modular for something to populate these later)
4.  Block/Interface Definition Tool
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
5.  Engineering Requirement Tool
    - This is a tool for generating engineering requirements that meet IEEE's four properties of effective engineering requirements: Abstract, Traceable, Verifiable, Unambiguous (I think. Double check this.)
    - You should be able to select a type of engineering requirement and then fill in fields of your choosing. MAke this interactive and fun.
      - ER types are in a document I can provide to you elsewhere.
6.  Documentation Generator
    - This should be a tool that allows an outline to be built and then provides fields to enter or upload markdown.
    - It then compiles that markdown into a latex document.
    - I want a very rough draft of this for now. We will need to work together to refine this. I can show you some example documents.
7.  Embeddable tools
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

## Other

1.  Make it so the default tick size in the timing diagram editor is 24.
2.  I want a tab icon for the site. Let's design this together.
3.  The icons in the left sidebar are not super clear, specifically the node level and timing diagram icons are very similar.
    - Let's have a designer take another pass at this.
    - Maybe even see if there's more we can do with the whole UI.

## Triage

Move items here when there are currently in progress. If they are completed, they may be deleted from this file.

Bug batch BUG1 merged and live 2026-12-09 (timing steps, theme refresh, sidebar). TM3 running.

NB2: project name in the shell title (edit it; generates the lowercase_underscore file name; drops the Figure pane; every tool). Approved 2026-12-09, not dispatched. Waits for the startup tasks.

PX1: project import and export window. PX1.1 to PX1.5 merged 2026-12-04; PX1.6 docs by the Scribe. Decided 2026-12-09: author name remembered only if ticked (PX1.4); "Keep current, open as new" dropped (PX1.3). Other PX1 decisions are in `docs/handoff-archive.md`.

Decided 2026-12-09 (NB1): project ZIP and Timing view file name take the `_schematic` / `_slide` style suffixes; "tag" means the free label.

## Startup status (Steward, 2026-12-09)

Done: 1 (project mode noted in the Steward card), 2 (models and efforts set: Haiku for Scribe and local-runner; Sonnet for builders, reviewers, UX; Opus only with your yes; table in the dispatch skill), 3 and 12 (noted in the Steward card), 4 and 5 (output length and the caveman line in every role file), 6 and 16 (Goal, Inputs, Constraints, Format and specifics in the dispatch skill), 7 (no screenshots without approval; `CLAUDE.md` cadence and checks card changed), 9 and 10 (one goal per agent, message cap, `/clear`, in dispatch and syncandclear), 11 (`CLAUDE.md` is 106 lines), 13 (compact line added), 17 (worktree per agent), 18 (the rule behind all of it).
Also done (your yes, 2026-12-09): 14 (`.claude/rules/themes.md` and `content.md` load only for matching files; `CLAUDE.md` now 82 lines), 15 (PreToolUse hook `.claude/hooks/` filters `quarto run <path>/test/run.js` output to failure lines plus the last 8, keeps the exit status, saves the full log and prints its path; every other command is untouched).
Not done: 8 (trim system prompts: agent files are already short; the dispatch skill still has a few "do not" lists).

Later (Blake, 2026-12-09): add TikZ output to the whole site in one batch, once all the tools exist. Until then diagram LaTeX/Markdown stay image references.

Block Diagram (decided 2026-12-09): blocks are schematic-editor elements; square, circle, triangle, rounded box, diamond; drag handles resize one block, Shift scales all; free ports on any side; right-angle edges with arrow on either end or both; edge label on the edge, movable; block labels name, tag, description; flat in v1 (child-diagram link field only); exports SVG, PNG, LaTeX, Markdown; own page plus Workbench tab.
