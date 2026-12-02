# Recipes

A recipe is a fixed procedure for work that comes up again and again, so the agent
reads a small file and a fixed prompt instead of exploring. Created through the
dispatch skill, with Blake's approval. Each recipe: inputs, steps, minimal context
files, checks, stop point, report format.

Approved by Blake 2026-12-02 (files in this folder): model-release-repin, merge-reviewed-branch, tool-feature-build, handoff-hygiene. Candidates already seen:

| Candidate | Seen | What repeats |
|---|---|---|
| Model release and site re-pin | CM1, CM2, (CM3 next), SIM1.3, SIM1.5 | circuit-model branch merged and tagged by the Steward after Blake approves, then the site re-pins with `copy-model.js`, fixes call sites and checks the examples |
| Merge a reviewed branch | M1, SIM1.x, SE, P1 | merge to `main`, privacy scan, three suites, push, remove worktree, update the handoff row |
| Pane or tool feature build with tests first | SIM1.1, SIM1.2, SIM1.4 | same card set, same checks, same screenshots |
| Handoff and branch hygiene | weekly | archive, reconcile statuses, delete merged branches and worktrees |
