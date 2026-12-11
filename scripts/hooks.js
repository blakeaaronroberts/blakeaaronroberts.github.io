// Claude Code hooks (see scripts/README.hooks.md). Every hook fails open: any error means allow, exit 0.
//   quarto run scripts/hooks.js pre-bash|pre-read|pre-agent|subagent-stop     (hook JSON on stdin)
const deny = (reason) => ({ deny: reason });
const norm = (p) => String(p ?? "").replace(/\\/g, "/");

// PreToolUse Bash: push to main needs a clean privacy scan; quarto render needs no running preview.
export async function preBash(cmd, { scan = runScan, preview = previewRunning } = {}) {
  try {
    cmd = String(cmd ?? "");
    if (/\bgit\s+push\b/.test(cmd) && /\bmain\b/.test(cmd)) {
      const r = await scan();
      if (!r.clean) return deny("Privacy scan not clean; fix before pushing to main.\n" + r.out);
    }
    if (/\bquarto\s+render\b/.test(cmd) && await preview()) return deny("A quarto preview is running; stop it first (render terminates it).");
  } catch { /* fail open */ }
  return { allow: true };
}

// PreToolUse Read: never the efficiency log; handoff files only in slices.
export function preRead(input) {
  try {
    const f = norm(input?.file_path);
    if (/(^|\/)docs\/efficiency\/log\.jsonl$/.test(f)) return deny("Never read log.jsonl; use `quarto run scripts/efficiency.js summary|tail`.");
    if (/(^|\/)docs\/(STEWARD_HANDOFF|handoff-archive)\.md$/.test(f) && input.offset == null && input.limit == null)
      return deny("Do not read the whole file: run `quarto run scripts/steward-brief.js` or pass offset and limit.");
  } catch { /* fail open */ }
  return { allow: true };
}

// PreToolUse Agent: the brief must carry the two standing rules. (A fifth-concurrent-agent check is not possible: hooks see no agent registry.)
export function preAgent(input) {
  try {
    const p = String(input?.prompt ?? "");
    const miss = ["Never spawn subagents", "No screenshots"].filter((s) => !p.includes(s));
    if (miss.length) return deny(`Brief lacks: ${miss.map((s) => `"${s}"`).join(", ")}. Add and relaunch.`);
  } catch { /* fail open */ }
  return { allow: true };
}

const dec = (b) => new TextDecoder().decode(b);
async function runScan() {
  const dir = new URL("./", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
  const r = await new Deno.Command("quarto", { args: ["run", dir + "privacy-scan.js"], stdout: "piped", stderr: "piped" }).output();
  return { clean: r.code === 0, out: (dec(r.stdout) + dec(r.stderr)).trim().slice(0, 2000) };
}
async function previewRunning() {
  const win = Deno.build.os === "windows";
  const r = win
    ? await new Deno.Command("powershell", { args: ["-NoProfile", "-Command", "@(Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'quarto.*preview' -and $_.ProcessId -ne $PID }).Count"], stdout: "piped" }).output()
    : await new Deno.Command("sh", { args: ["-c", "pgrep -f 'quarto.*preview' | wc -l"], stdout: "piped" }).output();
  return Number(dec(r.stdout).trim()) > 0;
}

// SubagentStop: log line + efficiency row with unknowns as n/a. Returns the log line.
export async function subagentStop(input, { root = Deno.cwd(), exec = true } = {}) {
  try {
    const id = String(input?.agent_id ?? "n/a").replace(/[^\w-]/g, ""), role = String(input?.agent_type ?? "n/a").replace(/[^\w-]/g, "") || "n/a";
    const line = `${new Date().toISOString().slice(0, 10)} | ${role} | n/a | n/a | n/a | stopped (agent ${id})\n`;
    await Deno.writeTextFile(`${root}/docs/dispatch-log.md`, line, { append: true });
    if (exec && id !== "n/a") {
      const args = ["run", `${root}/scripts/efficiency.js`, "add", "--agent", id, "--id", id, "--role", role, "--model", "n/a", "--d", "n/a", "--done", "n/a", "--briefed", "n/a", "--outcome", "n/a"];
      await new Deno.Command("quarto", { args, cwd: root, stdout: "null", stderr: "null" }).output();
    }
    return line;
  } catch { return null; }
}

if (import.meta.main) {
  try {
    const input = JSON.parse(await new Response(Deno.stdin.readable).text());
    const mode = Deno.args[0], ti = input.tool_input ?? {};
    const res = mode === "pre-bash" ? await preBash(ti.command) : mode === "pre-read" ? preRead(ti) : mode === "pre-agent" ? preAgent(ti)
      : mode === "subagent-stop" ? (await subagentStop(input, { root: input.cwd ?? Deno.cwd() }), {}) : {};
    if (res.deny) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: res.deny } }));
  } catch { /* fail open */ }
  Deno.exit(0);
}
