# scripts

Deno scripts, run with Quarto's bundled Deno from the repository root:
`quarto run scripts/<name>.js [args]`. No dependencies. Two families: the
**site pipeline** (runs in CI and after render) and the **agent workflow**
(bookkeeping for the suite's agents).

```mermaid
flowchart TD
  subgraph pipeline["site pipeline"]
    PS["privacy-scan.js<br/>+ privacy-allow.json"]
    SRI["sri.js<br/>+ third-party.json"]
    CE["copy-infohub.js"]
    BE["build-embeds.js<br/>+ embeds-lib.js"]
    ST["strings.js"]
  end
  subgraph workflow["agent workflow"]
    HK["hooks.js, role-paths-hook.js,<br/>steward-brief.js"]
    CARDS["cards-check.js, cards-matrix.js,<br/>cards-exempt.json"]
    EFF["efficiency.js, efficiency-rows.js,<br/>agent-usage.js"]
    BK["archive-triage.js,<br/>bookkeeping-commit.js,<br/>overlap-check.js"]
  end
  CI[".github/workflows/publish.yml"] --> PS
  CI --> SRI
  CI --> ST
  Q["_quarto.yml post-render"] --> CE
  Q --> SRI
  Q --> BE
```

## Site pipeline

| Script | When | Inputs | Output |
|---|---|---|---|
| `privacy-scan.js` | CI (twice), before every push to `main` | git-tracked files, `_site/` if present, `privacy-allow.json` | Exit 1 on a tracked `*_CV_*.pdf`, a phone number, a GPA, or an email not on the allow list. Prints file and kind only, never the match |
| `link-check.js`, `lychee.toml` | by hand, after a render | `_site/`, Lychee installed separately; `--offline` for local links only | Lychee's report; exit 2 on broken links |
| `sri.js` | post-render; `--check` in CI; `--hash <url or file>` to get a hash | `_site/` pages, `third-party.json` | Adds `integrity` and `crossorigin` to external scripts and to this site's pinned ones (MathJax); `--check` fails if one has no pinned hash or no tag is pinned |
| `third-party.json` | data | | Pinned CDN script URLs with SHA-384, `vendored` files with sources, `blocked` URLs |
| `copy-infohub.js` | post-render | `infohub/` | Copies it byte for byte to `_site/infohub/` and fails if any byte differs |
| `build-embeds.js`, `embeds-lib.js` | post-render | `embeds/*/embed.json` | `_site/embeds/<id>/`; see [embeds/README.md](../embeds/README.md) |
| `strings.js` | by builders; CI runs `test/strings.test.js` | each `tools/**/strings.json`, its `strings.js`, `strings.md` | Keeps `strings.md` (Blake's editable copy) and `strings.js` in step. See [README.strings.md](README.strings.md) |

Usage lines (copied from the scripts):

```
quarto run scripts/privacy-scan.js [--staged]
quarto run scripts/link-check.js [--offline]
quarto run scripts/sri.js              # add integrity to _site pages
quarto run scripts/sri.js --check      # fail if an external <script src> lacks a pinned hash
quarto run scripts/sri.js --hash <url or file> # print the SHA-384 value
quarto run scripts/strings.js [--write | --accept | --migrate]
```

## Agent workflow

| Script | Job | Detail |
|---|---|---|
| `hooks.js`, `role-paths-hook.js`, `steward-brief.js` | Claude Code hooks (fail open) | [README.hooks.md](README.hooks.md) |
| `steward-rules-check.js`, `steward-rules.md` | Blake's standing Steward rules and the check that they are not removed or reworded unapproved | [README.hooks.md](README.hooks.md) |
| `cards-check.js`, `cards-matrix.js`, `cards-exempt.json` | Card tree checks and the generated `docs/cards/MATRIX.md` | [README.cards.md](README.cards.md) |
| `efficiency.js`, `efficiency-rows.js`, `agent-usage.js` | Efficiency log and subagent token use | `docs/efficiency/README.md` |
| `archive-triage.js`, `bookkeeping-commit.js`, `overlap-check.js` | Handoff and branch bookkeeping | [README.workflow.md](README.workflow.md) |

## Tests

`scripts/test/`: `cards.test.js`, `eff1.test.js`, `efficiency.test.js`,
`hooks.test.js`, `role-paths-hook.test.js`, `strings.test.js`. Run one with
`quarto run scripts/test/<name>.js`. **Only `strings.test.js` is run by CI.**

## Extend

A script that CI or `_quarto.yml` depends on must keep a no-dependency, fail
loudly shape: exit 1 with one line per problem. Add its step to
`publish.yml` and its row to the table above.
