#!/bin/bash
# PreToolUse hook (Bash). Rewrites a plain "quarto run <path>/test/run.js [args]" command
# to run through run-filtered.sh. Anything else is left alone. See that script for what it does.
in=$(cat)
cmd=$(printf '%s' "$in" | sed -n 's/.*"command"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')
if printf '%s' "$cmd" | grep -Eq '^quarto run [A-Za-z0-9_./-]+/test/run\.js( [A-Za-z0-9_./=:-]+)*$'; then
  printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"allow","updatedInput":{"command":"bash .claude/hooks/run-filtered.sh %s"}}}\n' "$cmd"
fi
exit 0
