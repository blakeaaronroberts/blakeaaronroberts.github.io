# NB2: project name in the shared shell title

Status: built on branch `nb2`; review stop. Browser run not done (no screenshots per Blake's rule).

What changed: the title at top left is a button (click, Enter, Space or F2) that becomes a text box; Enter or leaving saves, Escape cancels, blank cancels. The lowercase_underscore stem is generated (`projectSlug`, tools/shared/src/projectname.js) and shown and announced while typing. In the Schematic Editor (so Figure Editor and Workbench) it sets `doc.title` and `doc.id` (the export stem; unchanged inside a module). The project ZIP manifest stores the typed name. The Figure pane (Figure id, Title) is removed. Logic tools get the same edit through `mountShell` (`project.name()`, `project.stem()`, `project.onChange`), kept in browser storage under `project-name`.

Needs the Steward: tools/timing, tools/simulator, tools/slides have their own title; wire `editableName` from tools/shared/src/shell.js there.

## New strings (unapproved)
- "Project name" (label and aria-label)
- "Project name: <name>. Edit" (aria-label)
- "Project name. Click to rename; file names follow it." (tooltip)
- "Files: <stem>_..." (live hint while typing)
- "Type a name" (hint when blank)
- "Name is now <name>. Files are named <stem>_...." and "Name is now <name>." (status line)
- "Project name" (prompt on opening a project)
