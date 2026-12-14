# BUG6: Truth Table standalone/workbench parity, controls into the shell, K-map export bar, Number Systems rail. After BUG5.

Status: approved 2026-12-14. Role: builder-logic.

## Request (Blake, 2026-12-14)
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
![alt text](../image-4.png)

    - These must be moved anyway, but be aware that this bug is there if you're going to reuse code. 
  - Number Systems
    - The new left rail controls are not clear.  
![alt text](../image-6.png)

     - If this is in an upcoming batch, leave it for then. 
          - Otherwise, schedule it.
