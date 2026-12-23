// Run the interface-definition tests with Quarto's bundled Deno:  quarto run tools/interface-definition/test/run.js
const dir = new URL(".", import.meta.url);
const path = decodeURIComponent(dir.pathname).replace(/^\/([A-Za-z]:)/, "$1");
const src = decodeURIComponent(new URL("../src/", dir).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const bd = decodeURIComponent(new URL("../../block-diagram/src/", dir).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const shared = decodeURIComponent(new URL("../../shared/src/", dir).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const schem = decodeURIComponent(new URL("../../schematic-editor/src/", dir).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const tool = decodeURIComponent(new URL("../", dir).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const sharedTest = decodeURIComponent(new URL("../../shared/test/", dir).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const r = await new Deno.Command(Deno.execPath(), {
  args: ["test", "--no-config", "--no-lock", "--no-remote", `--allow-read=${path},${src},${bd},${shared},${schem},${sharedTest},${tool}`, path],
  stdout: "inherit", stderr: "inherit",
}).output();
Deno.exit(r.code);
