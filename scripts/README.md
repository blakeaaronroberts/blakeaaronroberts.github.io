# scripts

Deno scripts, run with Quarto's bundled Deno from the repository root:
`quarto run scripts/<name>.js [args]`. No dependencies. Two families: the
**site pipeline** (runs in CI and after render) and the **agent workflow**
(bookkeeping for the suite's agents). The Playwright checks in
[browser/](browser/README.md) are separate: they use Node and their own
`package.json`.

```mermaid
flowchart TD
  subgraph pipeline["site pipeline"]
    PS["privacy-scan.js<br/>+ privacy-allow.json"]
    SRI["sri.js<br/>+ third-party.json"]
    CE["copy-infohub.js"]
    BE["build-embeds.js<br/>+ embeds-lib.js"]
    VS["version-stamp.js"]
    ST["strings.js"]
    LINT["colour-lint.js + colour-allow.json<br/>contrast.js"]
  end
  subgraph workflow["agent workflow"]
    HK["hooks.js, role-paths-hook.js,<br/>steward-brief.js"]
    CARDS["cards-check.js, cards-matrix.js,<br/>cards-exempt.json"]
    EFF["efficiency.js, efficiency-rows.js,<br/>agent-usage.js"]
    BK["archive-triage.js,<br/>bookkeeping-commit.js,<br/>overlap-check.js"]
    RULES["steward-rules-check.js<br/>+ steward-rules.md"]
  end
  GH["githooks/pre-commit"] --> PS
  GH --> RULES
  CI --> LINT
  Q --> VS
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
| `privacy-scan.js` | CI (build job), the pre-commit hook (`--staged`), before every push to `main` | git-tracked files, `_site/` if present, `privacy-allow.json` | Exit 1 on a tracked `*_CV_*.pdf`, a phone number, a GPA, or an email not on the allow list. Prints file and kind only, never the match |
| `colour-lint.js`, `colour-allow.json` | CI | tracked source files outside `themes/` | Exit 1 when a file holds more colour literals than its allowance. The allowance is a ratchet: `--write` lowers it |
| `contrast.js` | CI | `themes/*/{light,dark}.scss`, `themes/palettes.js` | Exit 1 when text is under 4.5:1 or a control surface under 3:1 |
| `version-stamp.js`, `version-stamp-lib.js` | post-render | `_site/**/*.html`, git | Replaces `__SITE_VERSION__` with `<short hash> · MM-DD`, linked to the commit; `dev` when git is unavailable |
| `link-check.js`, `lychee.toml` | by hand, after a render | `_site/`, Lychee installed separately; `--offline` for local links only | Lychee's report; exit 2 on broken links |
| `sri.js`, `sri-lib.js` | post-render; `--check` in CI; `--hash <url or file>` to get a hash | `_site/` pages, `third-party.json` | Adds `integrity` and `crossorigin` to external scripts and to this site's pinned ones (MathJax); `--check` fails if one has no pinned hash or no tag is pinned. Both modes fail on an external stylesheet or `@import` that is not declared |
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

`scripts/test/` holds one plain script per subject. Run one with
`quarto run scripts/test/<name>.test.js`; it prints `ok:` and `FAIL:` lines and
exits 1 on a failure. CI runs all of them except `navbar-tools-owner.test.js`.

| Tests | Cover |
|---|---|
| `beta-reporter`, `picker`, `palette-order`, `navbar-tools-owner` | The navbar's bug reporter, palette picker, icon order, and the one stylesheet that lays the row out |
| `colour-lint`, `contrast`, `no-google-fonts` | Colours and fonts come only from `themes/` and this site |
| `privacy-scan`, `sri`, `selfhost`, `site-files`, `version-stamp`, `link-check` | The pipeline scripts, the vendored libraries' bytes, and what reaches `_site/` (`site-files` and `version-stamp` take `--site` after a render) |
| `strings`, `guide-embed`, `kmap-figures` | `strings.md` agrees with code; guide pop-up mode; the K-map page's figure rules |
| `cards`, `eff1`, `efficiency`, `hooks`, `role-paths-hook`, `steward-rules` | The agent workflow scripts and the commit hook |

## Extend

A script that CI or `_quarto.yml` depends on must keep a no-dependency, fail
loudly shape: exit 1 with one line per problem. Add its step to
`publish.yml` and its row to the table above.
