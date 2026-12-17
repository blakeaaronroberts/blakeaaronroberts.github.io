# Systems Workbench rev. 1 Updates

## Aesthetic

This somewhat applies to the entire site, but I would like to get rid of all the borders and depth on everything. This should be an elegant and intuitive interface. Right now we are verging on Windows 1998.

- dispatch a UX designer to:
  - plan a site overhaul with these constraints
    - It is based on modern design principles, not just trends
      - I know what the AI slop looks like that everyone is putting out.
      - I don't want to look like that, but I want to have the same design language.
        - Elegance
        - Intuition
        - Professionality
    - It is "theme" able.
      1.  Eventually i want every visitor to the site to be able to select their own theme.
    - It relies mostly on changes to existing architecture.
      - Minor change sto architecture might be ok if the return is high, but mostly we want to reskin where we can.

## Engineering Requirements

This is conceptually there, but organizationally lacking.

- Organize these controls into a more intuitive arrangement.

  - You may dispatch a ux reviewer agent for this if you wish.

- Make sure that all the fields like the last one in measure are drop downs with like every unit ever in them.

  - any unit that applies to ECE anyway.

  - Infer the rest of the fields that need this treatment.

    - I want this activity as on-rails as possible.

- The checker needs organizational work as well, probably the same ux designer reviewer bot

- Same with flags.

- I'm not sure approval needs to be here, but save the idea.

- The results tab in the left rail does nothing.

- the undo/redo and open controls in the top rail should move up one level to the rail below tabs.

  - That rail below the tabs should have persistent undo/redo and open.

    - These should be integrated into the whole site.
    - Remove the "set timing step from teh current schematic" button from everything.

## Interface Definitions

I have basically the same things to say about this as the ER tool. Just do another revision. you know what's going on here.

These tools are going into the hands of 19-20 year old tech savvy engineering students. To top it off, they are being used to teach them extremely boring material. Make this cool. Please.

## Block Diagram

This is getting there, but still needs that elegance. The symbol pane is weird. The shapes don't load in the workbench but do in the tool. There's work here. You can infer what it is. We're looking for this to feel as pollished as schematic editor, just pared back in functionality.

## Doc Generator 

We actually need to have a planning session about this, because i need to figure out how all these tools are actually going to work into the students workflow and how I'm going to host them, get data from them, ensure that everything is secure and all that. This is kind of the culmination of that.