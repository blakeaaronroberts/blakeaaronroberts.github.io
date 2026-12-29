# PROT1: protect the Steward's protocols

Blake, 2026-12-29: method A (a protected-rules check at commit) and method C (the Steward shows a weekly diff; no build needed).

Steps:
1. One dated file of Blake's standing Steward rules, collected from `docs/cards/roles/steward.md`, the steward skills and CLAUDE.md. No new rules; Blake reviews the file.
2. A check, run by the CHK1 pre-commit hook, that rejects removal or rewording of a listed rule unless Blake approved it. Test first.
3. Say how Blake records an approval.
