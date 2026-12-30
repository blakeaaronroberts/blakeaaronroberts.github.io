# .github

CI for the site. Two files.

| File | Job |
|---|---|
| `workflows/publish.yml` | Test, build and deploy to GitHub Pages on every push to `main`, and on manual dispatch |
| `dependabot.yml` | Proposes monthly updates to the GitHub Actions the workflow pins |

## Position

The workflow is the only gate between `main` and the public site. It runs the
same commands a developer runs locally (`quarto run ...`), with Quarto 1.11.9
(its bundled Deno runs the tests). Every action is pinned to a commit hash with
the tag in a comment; permissions are `{}` at the top and granted per job.

## Pipeline

```mermaid
flowchart LR
  PUSH["push to main<br/>(not only docs/SCRIBE_*.md<br/>or docs/STEWARD_HANDOFF.md)<br/>or workflow_dispatch"] --> TEST
  subgraph TEST["job test (contents: read)"]
    T1["fast checks<br/>colours, fonts, strings,<br/>version stamp, contrast"] --> T2["21 tool suites"] --> T3["16 script tests"]
  end
  TEST -->|needs| BUILD
  subgraph BUILD["job build (contents: read)"]
    B1["quarto render<br/>(post-render: copy-infohub,<br/>version-stamp, sri, build-embeds)"] --> B2["version stamp, site files,<br/>sri.js --check"] --> B3["privacy-scan.js<br/>files + _site"] --> B4["configure-pages,<br/>upload _site"]
  end
  BUILD -->|needs| DEPLOY["job deploy<br/>(pages: write, id-token: write)<br/>actions/deploy-pages"]
```

`concurrency: pages` allows one deploy at a time and never cancels one in
progress.

## Suites the test job runs

Fast checks run first, so a failure shows early: `colour-lint.test.js`,
`colour-lint.js`, `themes/build-tokens.js` (then `git diff --exit-code
themes/tokens.css`), `no-google-fonts.test.js`, `version-stamp.test.js`,
`strings.test.js`, `contrast.test.js` and `contrast.js`.

Then the tool suites, all as `quarto run <path>/test/run.js`:

| Step | Path |
|---|---|
| Schematic editor | `tools/schematic-editor` |
| Timing | `tools/timing` |
| Block diagram | `tools/block-diagram` |
| FSM editor | `tools/fsm-editor` |
| Interface definition | `tools/interface-definition` |
| Figure editor | `tools/figure-editor` |
| Shared (shell, MathJax pin, boundary, tool interface) | `tools/shared` |
| Number systems | `tools/logic/number-systems` |
| Truth table | `tools/logic/truth-table` |
| Circuit analyzer | `tools/logic/analyze` |
| K-map | `tools/logic/kmap` |
| Boolean solver | `tools/logic/solver` |
| Requirements exports | `tools/requirements` |
| Simulator | `tools/simulator` |
| Slides | `tools/slides` |
| Documentation Generator | `tools/doc-generator` |
| Function Lab | `tools/logic/function-lab` |
| Logic requirements (v1 model) | `tools/logic/requirements` |
| Adder delay | `tools/logic/adder-delay` |
| Adder flagship | `tools/logic/adder-flagship` |
| Setup and hold | `tools/logic/setup-hold` |

Last, the scripts' own tests (`scripts/test/<name>.test.js`): `beta-reporter`,
`cards`, `eff1`, `efficiency`, `guide-embed`, `hooks`, `palette-order`,
`picker`, `privacy-scan`, `link-check`, `role-paths-hook`, `sri`,
`steward-rules`, `selfhost`, `kmap-figures`.

The privacy scan itself runs once, in the build job, over the tracked files and
the rendered site.

### Not in CI

The workflow never calls these, so a failure there does not block a deploy:

- `tools/md-to-latex/test/run.js`
- `tools/specimen/test/specimen.test.js` and `tools/workbench/test/run.js`
- `toys/test/run.js` and the toys' browser checks
- `scripts/test/navbar-tools-owner.test.js`
- `scripts/browser/` (Playwright, installed Chrome) and every `test/browser/`
  check (headless Chrome)
- `scripts/link-check.js` (needs Lychee)

## Run it locally

Run each step of the three jobs by hand before pushing (the commands are the
`run:` lines of `publish.yml`). The build job's steps need a render first:

```powershell
quarto render
quarto run scripts/sri.js --check
quarto run scripts/privacy-scan.js
```

## Extend

To gate a new suite, add a step to the `test` job next to the existing ones,
then update the table above. To add an action, pin it to a commit hash.
`dependabot.yml` then proposes updates to it.
