// Run the simulator tests with Quarto's bundled Deno:  quarto run tools/simulator/test/run.js
const dir = new URL(".", import.meta.url);
const path = decodeURIComponent(dir.pathname).replace(/^\/([A-Za-z]:)/, "$1");
const repo = decodeURIComponent(new URL("../../../", dir).pathname).replace(/^\/([A-Za-z]:)/, "$1");   // the pinned simulator, its examples and tools/ (read only)
const r = await new Deno.Command(Deno.execPath(), {
  args: ["test", "--no-config", "--no-lock", "--no-remote", `--allow-read=${path},${repo}`, path],
  stdout: "inherit", stderr: "inherit",
}).output();
Deno.exit(r.code);
