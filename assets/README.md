# assets

Static files that pages and tools reference by address. `project.resources` in
`_quarto.yml` (`"assets/**"`) copies the whole folder into `_site/assets/`
unchanged.

```mermaid
flowchart LR
  subgraph assets
    FT["js/figtools.js"]
    TOY["js/ toy code<br/>life-*, harmonic-*, still-point*,<br/>aftercurrent*, playbench, toy-*"]
    EMB["js/embed-resize.js"]
    CSS["css/ toy styles"]
    FONT["fonts/ licences<br/>(font files: see below)"]
    WD["wavedrom/lecture.js"]
    VEN["vendor/<br/>WaveDrom, DigitalJS"]
    FAV["favicon.svg"]
  end
  PROJ["projects/*/index.qmd<br/>(OJS cells)"] -->|import| FT
  TOYP["toys/*.qmd"] --> TOY
  TOYP --> CSS
  TOOLSH["_includes/tool.lua"] --> EMB
  WAVE["_includes/wavedrom.html"] --> WD
  WAVE --> VEN
  DJS["_includes/digitaljs.html"] --> VEN
  BETA["_includes/beta-reporter.html"] --> REP["js/beta-reporter.js"]
  QYML["_quarto.yml favicon"] --> FAV
  FONTS["themes/blueprint/fonts.html"] --> FONT
  CUSTOM["custom.scss --fig-* properties"] --> FT
```

| Subfolder | README | Holds |
|---|---|---|
| `js/` | [js/README.md](js/README.md) | Shared plotting and numerics (`figtools.js`), the toys' modules, the embed resizer, the bug reporter |
| `css/` | [css/README.md](css/README.md) | Stylesheets of the four full-screen toys |
| `fonts/` | [fonts/README.md](fonts/README.md) | Self-hosted font files and their licences |
| `vendor/` | [vendor/README.md](vendor/README.md) | WaveDrom 3.7.0 and DigitalJS 0.14.2, byte-exact with their licences |
| `wavedrom/` | [wavedrom/README.md](wavedrom/README.md) | The restyled WaveDrom skin |
| `favicon.svg` | | The site icon (an AND gate; light and dark rules inside the file); named in `_quarto.yml` |

Rule: colours and fonts are never set in `assets/`; styles use `--fig-*` and
`--role-*` properties published from `themes/`.
