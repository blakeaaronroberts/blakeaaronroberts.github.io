# Efficiency log

Data lives in `log.jsonl` (append-only). **Do not read it.** It grows without limit.
The Steward appends with the script; only the process reviewer reads, and only through the script.

```
quarto run scripts/efficiency.js add --id FN3 --role builder-site --model sonnet --tokens 90000 --tools 40 --effort medium --min 25 --msgs 2 --d 3 --done 3 --briefed 3 --rework 0 --outcome merged --flags "" --note "short phrase"
quarto run scripts/efficiency.js summary [--since 2026-12-01] [--role builder-site] [--flag V]
quarto run scripts/efficiency.js flags [--since ...]
quarto run scripts/efficiency.js tail --n 10
```

The SubagentStop hook appends a row when an agent finishes, unless it has neither usage nor a role (then no row), and the Steward appends a scored row with
`add --agent <agentId>`. `summary` and `flags` count each agent once (latest usage, with the score). `add --agent` merges with that hook row, whatever its role. Always pass
`--agent`, or the agent is counted twice.

## Fields
Usage: with `--agent <agentId>` the script fills `tokens` (output + new input, cache excluded), `tools` (turns) and `cached` (cache re-reads, the context-leak signal) from the transcript. Check live usage any time: `quarto run scripts/agent-usage.js <agentId>`. Otherwise `tokens` (total), `tools`, `min` (wall clock), `msgs` (follow-ups after the brief). Use `n/a` when unknown.
`effort` low|medium|high|n/a (optional); `summary` prints mean tokens per effort.
`d` difficulty 1-5: 1 doc or one-line edit; 2 small isolated change with tests; 3 one feature in one tool;
4 new module or cross-tool change (shared code, storage, shell); 5 new tool, architecture, or work needing a browser run.
`done` / `briefed`: tasks delivered and verified vs tasks in the brief. `rework`: fix rounds after its first "done".

## Computed by the script
Delivered = d x done. Cost = tokens / 100k. Yield = Delivered / Cost (higher is better; compare within a role;
under 1.0 deserves a look). Completion = done / briefed.

## Flags (letters in `flags`)
R rework 2+ rounds. M msgs over 15. W wrong model for d (Opus on d<=3, Haiku on d>=4).
V merged without a browser run on a page-startup change (merged outcomes only; ignored on review). L report longer than the brief's Format limit.
X worktree in the wrong place or left behind.
T agent ran over 40 turns (added automatically by `add` and `flags`).

## Questions for the reviewer
1. Lowest yield by role and model; is d being set wrongly?
2. Which flags repeat (3+ is a rule to add or fix)?
3. Is msgs rising (context leaking through follow-ups)? Which briefs?
4. Does rework cluster on a tool, role or brief shape?
5. Is tokens per minute rising for long-lived agents (clear sooner)?
