# `scripts/` (Slides)

`build-marp.js` is the only writer of `tools/slides/src/third_party/marp/`. It bundles `@marp-team/marp-core` (pinned exactly) into one ES module that the Slides page loads from this origin. Nothing is fetched at run time.

```
quarto run tools/slides/scripts/build-marp.js [--relock]
```

| Item | Meaning |
|---|---|
| `VERSION`, `INTEGRITY` | The pin: marp-core `4.4.0` and its npm integrity (sha512) |
| `deno.lock` | Pins the integrity of every package. Without `--relock` the install must match it |
| `--relock` | Replaces `deno.lock` (use for a new version) |
| `LEFT_OUT` | `katex` and `mathjax-full` are replaced by empty modules: the page typesets with the site's pinned MathJax 4, so the bundle is used with `math: false` only |

No Node: Quarto's Deno installs the packages into a temporary folder from the lock file, and Quarto's esbuild bundles them.

## Output (`../src/third_party/marp/`)

| File | Holds |
|---|---|
| `marp.js` | The bundle (minified; exports `{ Marp }`) |
| `NOTICES.md` | Name, version, licence and licence text of every package in the bundle (addresses removed) |
| `MANIFEST.json` | The pin, and the size and SHA-256 of both files. The tests verify it |

The bundle is recorded under `vendored` in `scripts/third-party.json` (repo root). Never edit the output by hand; rebuild.

## Checks

`tools/slides/test/bundle.test.js` verifies the manifest hashes and sizes. Run `quarto run tools/slides/test/run.js` after a rebuild.
