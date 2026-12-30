# REVFIX: fixes from REVIEW-0730 (Blake approved 2026-12-30)

Scope: md-to-latex converter, svgmath hidden frame, truth-table and schematic label changes, privacy-scan exemption. Report only. No code edited, no screenshots, no subagents.

1. MEDIUM. tools/doc-generator/src/markdown.js:205-214 (citeTex). Input `See [@a}\input{y}].` gives `\cite[\}\textbackslash{}input\{y\}]{a}`. Wrong result: the page option starts with `\}`, so pdflatex fails on that line. No injection (text escaped), but a valid-looking citation breaks the build.

2. LOW. tools/doc-generator/src/markdown.js:114 (UNSAFE_WORD). Input `$\detokenize{x}\unexpanded{y}$` and `$\meaning\x \fontname\x \romannumeral1$` pass the math check and reach LaTeX unchanged. Not in the deny list. No file read or write found; the list is incomplete, not exploited.

3. LOW. tools/md-to-latex/src/convert.js:70. Front matter `date: last-modified` or `date: now` now prints `\today`, not the text the author wrote. Wrong result: the date is silently today's date.

4. LOW. tools/shared/src/logic/svgmath.js:8-16 and 30. hiddenFrame never rejects. If the iframe never loads, `made ??=` caches a pending promise forever, so every later label waits with no error. Failed promises are cached too.

5. LOW (latent). tools/shared/src/logic/svgmath.js:24 (frameWindow setter). MathJax config is copied by JSON round trip, so any function value is dropped. Current MATHJAX_CONFIG has no functions. Breaks silently if one is added.

6. INFO. scripts/privacy-scan.js:30-38, 61. Exemption is for the phone rule only, by exact path (the 15 font files plus their `_site/` copies). Cannot exempt the email or CV rules. Path-only: a changed file at the same path stays exempt. selfhost.test.js pins content, so the risk is low.

Not found: no LaTeX injection through figure file names, link URLs, titles, or the probed math commands (\write, \input, \csname, \def, \catcode, \immediate, \openin, \@ tricks are all refused).
