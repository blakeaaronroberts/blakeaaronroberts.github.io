# strings

Pointer folder. Since 2026-12-13 each module keeps its on-screen text in its
own folder, `tools/<module>/strings.md`; this folder holds only `.state/`
(a `.gitkeep`) left from the earlier central layout.

## How strings flow

```mermaid
flowchart LR
  JS["tools/MODULE/src/strings.js<br/>(runtime source)"] <-->|"scripts/strings.js"| MD["tools/MODULE/strings.md<br/>(Blake edits here)"]
  CFG["tools/MODULE/strings.json<br/>exports, allow"] --> TOOL["scripts/strings.js"]
  TOOL --> STATE["strings.state.json"]
  CI["CI: scripts/test/strings.test.js"] -->|"documents agree with code"| JS
```

## Rules for Blake's edits

- Edit only the text under each `### ` key heading.
- Do not add, delete or rename keys.
- Keep `{name}` slots. `\s` is a space at the start or end of a string.

## Commands

```
quarto run scripts/strings.js            # print changed keys, old and new
quarto run scripts/strings.js --write    # after adding or changing strings in code
quarto run scripts/strings.js --accept   # after edits are applied and tests pass
```

Full reference: [scripts/README.strings.md](../scripts/README.strings.md).
The tools' `strings.md` files are excluded from the rendered site
(`!tools/**/strings.md` in `_quarto.yml`).
