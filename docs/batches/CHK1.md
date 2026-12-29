# CHK1: pre-commit privacy scan and link check

Blake, 2026-12-29: yes to pre-commit hooks (block a bad commit on his machine) and to Lychee (broken links).

Steps:
1. A tracked pre-commit hook that runs the privacy scan over what is being committed and blocks on a finding. Start with the scan only. Test first.
2. A script that runs Lychee on the rendered `_site`, with a config.
3. Give the one command that turns the hook on; do not run it. Do not download Lychee; report the source, version and size for Blake's approval.
