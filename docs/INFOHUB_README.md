# infohub

A standalone demo package, "Information Hub", served unchanged. Deliberately
absent from the site's navigation. This page sits in `docs/` because
everything inside `infohub/` is served byte for byte: a README there would be
published with the demo. The current package is DEMO5 (batch INFOHUB5,
2026-12-20). `.gitattributes` keeps the files byte-exact on checkout.

| File | What it is |
|---|---|
| `index.html` | The page. Its meta tags set `robots` to `noindex,nofollow`, `referrer` to `no-referrer`, and a Content-Security-Policy with `default-src 'none'` and `connect-src 'none'` (no network access) |
| `assets/*.js`, `assets/*.css` | The prebuilt bundle and styles (hashed file names). Generated; do not edit |
| `THIRD-PARTY-NOTICES.txt` | Notices for the software bundled in the package |

## Position and data flow

```mermaid
flowchart LR
  SRC["infohub/ (committed package)"] -->|"project.resources infohub/**"| Q["quarto render"]
  Q -->|"post-render"| CP["scripts/copy-infohub.js"]
  CP -->|"byte-for-byte copy,<br/>fails on any difference"| OUT["_site/infohub/"]
```

Quarto would rewrite the `url()` references in the package's CSS (it once
produced paths that broke the maths fonts), so `scripts/copy-infohub.js` copies
the package over `_site/infohub/` after the render and checks every byte.

## Run and update

Open `/infohub/` on the rendered site, or `infohub/index.html` directly. To
update, replace the package files as a whole, keep the notices file, and run a
render; the copy step reports `infohub: N files copied unchanged`.
