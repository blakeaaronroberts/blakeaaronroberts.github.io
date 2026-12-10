# For Blake: rendering and testing when you restart the Steward

None of the work below has been rendered or browser-tested. This container has no Quarto, and it
cannot reach `dl.deno.land` or jsDelivr. Unit suites (deno) pass; everything in section 2 is still owed.

## 0. Where the work is (read first)

- Branches `ec1` (editor core, Block Diagram, FSM editor, Interface editor, tool registration, schematic
  partial) and `emb1` (embeddable workbenches) exist only as **local branches in worktrees of this
  container** (`/home/user/site-ec1`, `/home/user/site-emb1`). They are not pushed anywhere.
  The environment only allows pushes to `claude/modest-pascal-p1c5x3`, which holds docs only.
- If the container is reclaimed, that work is lost. To keep it, tell the Steward to merge `ec1` and
  `emb1` into `claude/modest-pascal-p1c5x3` and push (it has not, because that was not asked).
  Nothing goes to `main` without your say-so.

## 1. Get it onto a machine with Quarto

1. Install Quarto and Deno, and clone the repo.
2. `git fetch`, then `git checkout claude/modest-pascal-p1c5x3` (once the merge above is done).
3. Stop any running `quarto preview` before switching branches or rendering. A render kills a preview.

## 2. Checks owed

Run from the repo root, in this order:

1. `quarto render` (whole site). Fix anything broken. Expect new pages: `tools/fsm-editor`,
   `tools/interface-definition`, and the Workbench `?domain=&mode=` views.
2. `quarto run scripts/sri.js --check`
3. Unit suites: `deno run -A tools/<t>/test/run.js` for `shared` (expect 304), `schematic-editor` (541),
   `block-diagram` (36), `fsm-editor` (37), `interface-definition` (19), `figure-editor` (106),
   plus simulator, slides and logic/analyze.
4. Browser scenarios: `tools/figure-editor/test/browser/check.js` (67 scenarios, includes `wbdomain`).
   Also `tools/block-diagram/test/smoke.mjs` with the CDN reachable, so the typeset checks run.
5. By eye (the Steward may not take screenshots without your approval): light and dark mode on the new
   pages; `?theme=` in embeds; the Tools menu entries for FSM Editor and Interface Definition.
6. EMB1.11: paste a "Get embed code" iframe into a real Canvas page and confirm it loads.

## 3. Decisions waiting on you

- Approve or change the new UI strings: see `docs/batches/EC1.md`, `docs/batches/EMB1.md`, and the FSM1
  and IF1 hand-backs (about 40 strings).
- Interface tool: external blocks marked by tag "external"; "Abbreviated" shows the type only. OK?
- Add the simulator to the shared `TOOLS` list (changes the Tools menu)?
- Does Quarto's `toggleColorMode` exist, so `?theme=` works?
- After a clean run: merge `ec1` and `emb1` to `main`? Then the schematic pointer, export and status-line
  migration, which needs the 67 scenarios to be safe.

Full state: `docs/STEWARD_HANDOFF.md` (Resume line) and `docs/GAMEPLAN.md`.
