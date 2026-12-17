# _csl

The citation style for the whole site.

| File | What it is |
|---|---|
| `ieee.csl` | IEEE Reference Guide, version 11.29.2023, from the citation-style-language/styles collection. Numeric citations `[1]` and a numbered reference list |

## Interface

Named once, in `_quarto.yml`:

```yaml
format:
  html:
    csl: _csl/ieee.csl
```

Every page with `bibliography: references.bib` in its front matter (the
explorations and projects, for example `explorations/kmaps/references.bib`)
renders its citations and reference list in this style. Together with the
`crossref:` block of `_quarto.yml` this gives IEEE labelling: "Fig. 1",
"TABLE I", equations numbered `(1)`.

## Extend

To change style, replace the file and keep the path, or change `csl:` in
`_quarto.yml`. Do not edit the CSL by hand; take a new version from the
upstream collection.
