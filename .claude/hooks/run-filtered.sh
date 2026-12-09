#!/bin/bash
# Runs the command, keeps the full output in a temp file, prints only the failure lines and the
# last lines, then the log path. The exit status is the command's own. Not for audits or scanners.
log=$(mktemp "${TMPDIR:-/tmp}/test-output.XXXXXX")
"$@" >"$log" 2>&1
s=$?
grep -n -i -E 'fail|error|not ok|✗|exception|abort|assert' "$log" | head -60
echo "--- last 8 lines ---"
tail -8 "$log"
echo "--- exit $s; full log: $log ---"
exit $s
