# PLAN1: Planning only: requirements, interfaces, block diagram, documentation design flow.

Status: approved 2026-12-14. Role: Plan agent.

## Request (Blake, 2026-12-14)
- I think there is some misunderstanding of how the block diagram, interface definition, engineering requirements, and documentation generator link together. 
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
- Documentation Generator
  - This is looking pretty good so far, but I want to keep an eye on the student import of markdown and export of latex, let's make sure to keep this felxible and modular.
