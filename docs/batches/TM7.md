---
title: TM7
---

# TM7

Decision (Blake 2026-12-16): rename Frames to Cycles sitewide. Split: TM7a = fit to window, rename, Look/Size section merge and defaults, step numbering. TM7b = arrow placement and labels, Node Levels with cycles tab, Source viewer look.

Blake's text:

- Timing Diagram
  - The displayed diagram should always fit to the window.
    - Right now it is bigger than my view pane.
    - This should happen dynamically, as the timing diagram is edited.
      - There appears to be a minimum size requirement for individual signals that is causing the diagram to overflow. We should be able to scale the entire diagram.
        - Make the minimum size so small that almost no one would ever even try, like 240xsomething
      -
  - If the Node Levels section is going to be available in the timing diagram window, then it needs to have the frames tab integrated, so we know what frame we're editing.
  - Now that I think about it, "Frames" should really be "Steps" or "Cycles"
    - Help me decide and change sitewide.
  - The "Timing" section in the left pane should really be called something to show that it has to dow ith the appearance of the diagram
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

  - Arrow labels should have a clear background. I would also love to be able to click and drag them to a different location if there is waveDROM code that can support that.
  - The Source tab should be inheriting the code viewer look from teh rest of the site.
