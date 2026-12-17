# themes/blueprint

The site's own look, "blueprint": warm paper, hairline rules, Inter text and
IBM Plex Mono labels. Site pages only; figure roles come from
`../okabe-ito/figures.scss` and are never set here. Selected in `_quarto.yml`.

| File | What it holds |
|---|---|
| `light.scss` | Light mode (`$body-bg: #f6f4ee`) |
| `dark.scss` | Dark mode (`$body-bg: #1c1b19`) |
| `fonts.html` | `@font-face` rules for self-hosted Inter 4.0 (variable) and IBM Plex Mono 1.1.0 (Latin-1, weights 400 and 500), from `/assets/fonts/`. No network fonts |

## Roles each mode sets

`$role-font-text`, `$role-font-mono`, `$role-body-weight` (450),
`$role-background` (equal to `$body-bg`), `$role-ink`, `$role-muted`,
`$role-rule`, `$role-surface`, `$role-accent`, `$role-accent-hover`.

```scss
$role-font-text: "Inter", system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif !default;
$role-font-mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !default;
$role-body-weight: 450 !default;
```

The files start with `/*-- scss:defaults --*/` so Quarto applies them before
Bootstrap's variables.

## Interface

Consumed by `custom.scss`, which turns the roles into the `--role-*` CSS
properties and the shared rules. Font files and licences are in
`assets/fonts/` (SIL OFL 1.1; hashes in `scripts/third-party.json`).

## Extend

Change a role's value here. Do not name a colour in any other file. To add a
role, add it to both modes, then use it in `custom.scss`.
